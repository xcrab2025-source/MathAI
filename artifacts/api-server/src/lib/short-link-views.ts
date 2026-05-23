import * as fs from "node:fs";
import * as path from "node:path";

import { logger } from "./logger";

/**
 * 按"短码字符串"维度统计 /s/:code 的打开次数。
 *
 * 与 bank-views 的区别:
 *   - bank-views 是按题目 id 聚合,反映"这道题被打开多少次",来源不限(短链 / App 内详情页等)。
 *   - 这里只统计 /s/:code 这一个入口,且 key 是 code 字符串本身,这样老师改别名后,
 *     可以分别看到"随机短码 abc123" 和 "别名 jiangjun-yinma" 各被扫了多少次。
 *
 * 隐私:只持久化 { code -> count },不存任何用户标识。
 */

const PERSIST_PATH = path.resolve(
  process.cwd(),
  "data",
  "short-link-views.json",
);

const counts: Map<string, number> = new Map();

function load(): void {
  try {
    if (!fs.existsSync(PERSIST_PATH)) return;
    const raw = fs.readFileSync(PERSIST_PATH, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return;
    for (const [code, n] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof n === "number" && Number.isFinite(n) && n >= 0) {
        counts.set(code, Math.floor(n));
      }
    }
    logger.info(
      { count: counts.size, path: PERSIST_PATH },
      "loaded short-link views",
    );
  } catch (err) {
    logger.warn({ err }, "failed to load short-link views");
  }
}

function writeNow(): void {
  try {
    fs.mkdirSync(path.dirname(PERSIST_PATH), { recursive: true });
    const obj: Record<string, number> = {};
    for (const [code, n] of counts.entries()) obj[code] = n;
    const tmp = `${PERSIST_PATH}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(obj), "utf8");
    fs.renameSync(tmp, PERSIST_PATH);
  } catch (err) {
    logger.warn({ err }, "failed to persist short-link views");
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

/** 记录一次 /s/:code 打开;不去重(老师统计扫码总次数,重复扫也算)。 */
export function recordShortLinkView(code: string): number {
  const next = (counts.get(code) ?? 0) + 1;
  counts.set(code, next);
  persist();
  return next;
}

export function getShortLinkViews(code: string | null | undefined): number {
  if (!code) return 0;
  return counts.get(code) ?? 0;
}
