import * as fs from "node:fs";
import * as path from "node:path";

import { logger } from "./logger";

const PERSIST_PATH = path.resolve(
  process.cwd(),
  "data",
  "bank-shortlinks.json",
);

const ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";
const CODE_LEN = 6;
const CODE_LEN_MAX = 8;

const ALIAS_MIN = 3;
const ALIAS_MAX = 30;
// 小写英数 + 短横线，不允许首尾或连续短横线，避免 `-foo` / `foo--bar` 这种
// 念起来很别扭的别名混进来。
const ALIAS_FORMAT_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// codeToId 是统一的“可解析码 -> 题目 id”查找表，随机码和别名都进这里，
// /s/:code 解析时不需要区分两者。
const codeToId: Map<string, string> = new Map();
// idToCode 只放“随机码”，便于稳定地为同一道题复用同一个随机码。
const idToCode: Map<string, string> = new Map();
// idToAlias 单独追踪“老师设置的别名”，这样可以单独编辑/删除，
// 也能在不影响随机码的前提下回显当前别名。
const idToAlias: Map<string, string> = new Map();

function load(): void {
  try {
    if (!fs.existsSync(PERSIST_PATH)) return;
    const raw = fs.readFileSync(PERSIST_PATH, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return;
    const obj = parsed as Record<string, unknown>;
    if (obj["version"] === 2) {
      const codes = (obj["codes"] ?? {}) as Record<string, unknown>;
      for (const [code, id] of Object.entries(codes)) {
        if (typeof id !== "string" || !id) continue;
        codeToId.set(code, id);
        idToCode.set(id, code);
      }
      const aliases = (obj["aliases"] ?? {}) as Record<string, unknown>;
      for (const [alias, id] of Object.entries(aliases)) {
        if (typeof id !== "string" || !id) continue;
        codeToId.set(alias, id);
        idToAlias.set(id, alias);
      }
    } else {
      // 兼容旧版 v1：整个文件就是 { code: id }，全部当作随机码导入。
      for (const [code, id] of Object.entries(obj)) {
        if (typeof id !== "string" || !id) continue;
        codeToId.set(code, id);
        idToCode.set(id, code);
      }
    }
    logger.info(
      { codes: idToCode.size, aliases: idToAlias.size, path: PERSIST_PATH },
      "loaded short links",
    );
  } catch (err) {
    logger.warn({ err }, "failed to load short links");
  }
}

function writeNow(): void {
  try {
    fs.mkdirSync(path.dirname(PERSIST_PATH), { recursive: true });
    const codes: Record<string, string> = {};
    for (const [id, code] of idToCode.entries()) codes[code] = id;
    const aliases: Record<string, string> = {};
    for (const [id, alias] of idToAlias.entries()) aliases[alias] = id;
    const obj = { version: 2, codes, aliases };
    const tmp = `${PERSIST_PATH}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(obj), "utf8");
    fs.renameSync(tmp, PERSIST_PATH);
  } catch (err) {
    logger.warn({ err }, "failed to persist short links");
  }
}

let persistTimer: NodeJS.Timeout | null = null;
const DEBOUNCE_MS = 500;
function persist(): void {
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    persistTimer = null;
    writeNow();
  }, DEBOUNCE_MS);
}
process.on("beforeExit", () => {
  if (persistTimer) {
    clearTimeout(persistTimer);
    persistTimer = null;
    writeNow();
  }
});

load();

function randomCode(len: number): string {
  let s = "";
  for (let i = 0; i < len; i++) {
    s += ALPHABET.charAt(Math.floor(Math.random() * ALPHABET.length));
  }
  return s;
}

export function getOrCreateShortCode(id: string): string {
  const existing = idToCode.get(id);
  if (existing) return existing;
  // Try a handful of attempts at length 6, then 7, then 8. Cap at
  // CODE_LEN_MAX so codes always stay within the 6-8 char policy. The 31-char
  // alphabet at length 8 yields ~8.5e11 combinations — collisions past that
  // point indicate something is very wrong, and we'd rather throw than emit a
  // 9-char code.
  for (let len = CODE_LEN; len <= CODE_LEN_MAX; len++) {
    for (let attempt = 0; attempt < 8; attempt++) {
      const candidate = randomCode(len);
      if (!codeToId.has(candidate)) {
        codeToId.set(candidate, id);
        idToCode.set(id, candidate);
        persist();
        return candidate;
      }
    }
  }
  throw new Error("short-link: exhausted code-length budget; map is too dense");
}

export function resolveShortCode(code: string): string | undefined {
  return codeToId.get(code);
}

export function getAlias(id: string): string | undefined {
  return idToAlias.get(id);
}

export type AliasError =
  | "too_short"
  | "too_long"
  | "invalid_format"
  | "conflict";

export function normalizeAlias(input: string): string {
  return input.trim().toLowerCase();
}

export function validateAliasFormat(alias: string): AliasError | null {
  if (alias.length < ALIAS_MIN) return "too_short";
  if (alias.length > ALIAS_MAX) return "too_long";
  if (!ALIAS_FORMAT_RE.test(alias)) return "invalid_format";
  return null;
}

export type SetAliasResult =
  | { ok: true; alias: string }
  | { ok: false; reason: AliasError };

export function setAlias(id: string, rawAlias: string): SetAliasResult {
  const alias = normalizeAlias(rawAlias);
  const fmt = validateAliasFormat(alias);
  if (fmt) return { ok: false, reason: fmt };
  // 冲突检测：alias 不允许命中任何已分配的随机码（哪怕是这道题自己的随机码,
  // 否则后续 removeAlias 会把随机码映射也一起删掉,造成 /s/<randomCode> 永久坏链）。
  const owner = codeToId.get(alias);
  if (owner) {
    const isRandomCodeEntry = idToCode.get(owner) === alias;
    if (isRandomCodeEntry) return { ok: false, reason: "conflict" };
    // 走到这里 owner 一定持有别名;只有"本来就是这道题的别名"才视为幂等更新。
    if (owner !== id) return { ok: false, reason: "conflict" };
  }
  const prev = idToAlias.get(id);
  if (prev && prev !== alias) {
    // 防御：理论上 prev 一定是别名，但仍只在 codeToId 还指向它时再删,
    // 避免误伤同字符串的随机码（虽然 setAlias 上面已禁止此种状态出现）。
    if (codeToId.get(prev) === id && idToCode.get(id) !== prev) {
      codeToId.delete(prev);
    }
  }
  codeToId.set(alias, id);
  idToAlias.set(id, alias);
  persist();
  return { ok: true, alias };
}

/**
 * 判断某个候选别名是否可用。"可用"指：
 * 1) 通过基础格式校验；
 * 2) 没有被任何随机短码或他人的别名占用。
 *
 * 用于 alias suggestion：服务端在返回候选前先剔除已经冲突的，
 * 让老师点哪个都能直接保存成功。
 */
export function isAliasAvailable(alias: string, ownerId?: string): boolean {
  const fmt = validateAliasFormat(alias);
  if (fmt) return false;
  const owner = codeToId.get(alias);
  if (!owner) return true;
  // 命中随机码 → 永远视为冲突（即使 owner === ownerId 也不应覆盖随机码映射）。
  if (idToCode.get(owner) === alias) return false;
  // 命中别名映射：仅当指向自己时才算"可用"（视作幂等）。
  return owner === ownerId;
}

export function removeAlias(id: string): boolean {
  const prev = idToAlias.get(id);
  if (!prev) return false;
  idToAlias.delete(id);
  // 仅在 prev 不是该题随机码、且 codeToId 仍把它指向本题时才清理映射,
  // 这样即使历史数据里出现 alias == randomCode 的脏状态,也不会误删随机码。
  if (idToCode.get(id) !== prev && codeToId.get(prev) === id) {
    codeToId.delete(prev);
  }
  persist();
  return true;
}
