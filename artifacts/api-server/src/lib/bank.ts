import * as fs from "node:fs";
import * as path from "node:path";

import { FigureAnimationSchema, type FigureAnimation } from "@workspace/api-zod";

import { BANK_SEED } from "../data/bank-seed";
import { logger } from "./logger";

export type Exam = "中考" | "高考";

export type BankProblem = {
  id: string;
  exam: Exam;
  year: number;
  region: string;
  source?: string;
  prompt: string;
  difficulty: number;
  type: "选择" | "填空" | "解答";
  knowledge: string[];
  options?: string[];
  answer: string;
  explanation: string;
  teacherNote: string;
  figureSvg?: string;
  /** 可选：动态几何配置；由 FigureAnimationSchema 校验 */
  animation?: FigureAnimation;
  /** 可选：经典模型/题型分类，例如"将军饮马""阿氏圆""新定义题" */
  archetype?: string;
  /** AI 生成、未经人工核对；默认列表会过滤掉，前端可显式打开"AI 待审"开关查看 */
  needsReview?: boolean;
  reviewReason?: string;
};

export type BankFilter = {
  exam?: Exam;
  year?: number;
  region?: string;
  knowledge?: string;
  type?: BankProblem["type"];
  archetype?: string;
  /** 默认 false：仅返回已审核题；true：仅返回 AI 待审题；'all'：全部 */
  reviewStatus?: "approved" | "pending" | "all";
  q?: string;
};

const store: Map<string, BankProblem> = new Map();

/** 用 Zod 解析 animation 字段；无效数据记警告并返回 undefined 而非抛出 */
function parseAnimation(raw: unknown): FigureAnimation | undefined {
  if (raw === undefined || raw === null) return undefined;
  const result = FigureAnimationSchema.safeParse(raw);
  if (!result.success) {
    logger.warn({ issues: result.error.flatten() }, "animation schema invalid — dropping field");
    return undefined;
  }
  return result.data;
}

const PERSIST_PATH = path.resolve(
  process.cwd(),
  "data",
  "bank-generated.json",
);

/** 兜底：解题方案的字段类型可能因生成器版本不同而不一致，统一规整后再入库。
 *  - solution.chain：字符串 → 按分隔符拆成数组
 *  - solution.steps[].id：数字 → 字符串
 *  这样前端 chain.map / step.id 调用不会因为类型不一致直接抛错。 */
function normalizeSolution(raw: unknown): unknown {
  if (!raw || typeof raw !== "object") return raw;
  const r = raw as Record<string, unknown>;
  if (typeof r["chain"] === "string") {
    r["chain"] = (r["chain"] as string)
      .split(/[；;。\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (Array.isArray(r["steps"])) {
    for (const s of r["steps"] as Record<string, unknown>[]) {
      if (s && typeof s.id === "number") s.id = `s${s.id}`;
    }
  }
  return r;
}

function loadPersisted(): void {
  try {
    if (!fs.existsSync(PERSIST_PATH)) return;
    const raw = fs.readFileSync(PERSIST_PATH, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return;
    let n = 0;
    for (const p of parsed) {
      if (p && typeof p === "object" && typeof (p as BankProblem).id === "string") {
        const raw = p as BankProblem & { animation?: unknown; solution?: unknown };
        // 透传时把 solution 规整一下，避免老数据 chain/step.id 类型不一致让前端崩。
        if (raw.solution !== undefined) {
          (raw as Record<string, unknown>)["solution"] = normalizeSolution(
            raw.solution,
          );
        }
        const validated: BankProblem = {
          ...raw,
          animation: parseAnimation(raw.animation),
        };
        store.set(validated.id, validated);
        n += 1;
      }
    }
    logger.info({ count: n, path: PERSIST_PATH }, "loaded persisted bank problems");
  } catch (err) {
    logger.warn({ err }, "failed to load persisted bank");
  }
}

function writeNow(): void {
  try {
    fs.mkdirSync(path.dirname(PERSIST_PATH), { recursive: true });
    const seedIds = new Set(BANK_SEED.map((p) => p.id));
    const generated = Array.from(store.values()).filter(
      (p) => !seedIds.has(p.id),
    );
    // Atomic write: write to temp then rename to avoid torn files
    // if the process is killed mid-write.
    const tmp = `${PERSIST_PATH}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(generated), "utf8");
    fs.renameSync(tmp, PERSIST_PATH);
  } catch (err) {
    logger.warn({ err }, "failed to persist bank");
  }
}

// Debounce disk writes so that bulk generation (many addProblems calls
// in quick succession) only flushes once per quiet window instead of
// rewriting the entire file on every batch — that was O(N²) on disk.
let persistTimer: NodeJS.Timeout | null = null;
const PERSIST_DEBOUNCE_MS = 800;

function persist(): void {
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    persistTimer = null;
    writeNow();
  }, PERSIST_DEBOUNCE_MS);
}

// Ensure pending writes are flushed if the process exits cleanly.
process.on("beforeExit", () => {
  if (persistTimer) {
    clearTimeout(persistTimer);
    persistTimer = null;
    writeNow();
  }
});

function loadSeed(): void {
  if (store.size > 0) return;
  for (const p of BANK_SEED) store.set(p.id, p);
}
loadSeed();
loadPersisted();

export function listProblems(
  filter: BankFilter = {},
  limit = 20,
  offset = 0,
): { total: number; items: BankProblem[] } {
  const all = Array.from(store.values());
  const filtered = all.filter((p) => {
    if (filter.exam && p.exam !== filter.exam) return false;
    if (filter.year && p.year !== filter.year) return false;
    if (filter.region && p.region !== filter.region) return false;
    if (filter.type && p.type !== filter.type) return false;
    if (filter.knowledge && !p.knowledge.includes(filter.knowledge))
      return false;
    if (filter.archetype && p.archetype !== filter.archetype) return false;
    const reviewStatus = filter.reviewStatus ?? "approved";
    if (reviewStatus === "approved" && p.needsReview) return false;
    if (reviewStatus === "pending" && !p.needsReview) return false;
    if (filter.q) {
      const q = filter.q.toLowerCase();
      const hay = `${p.prompt} ${p.knowledge.join(" ")} ${p.region} ${p.year}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  filtered.sort((a, b) => (b.year - a.year) || a.id.localeCompare(b.id));
  return {
    total: filtered.length,
    items: filtered.slice(offset, offset + limit),
  };
}

export function getProblem(id: string): BankProblem | undefined {
  return store.get(id);
}

export function addProblems(items: BankProblem[]): BankProblem[] {
  const added: BankProblem[] = [];
  for (const it of items) {
    if (!it.id || store.has(it.id)) continue;
    store.set(it.id, it);
    added.push(it);
  }
  if (added.length > 0) persist();
  return added;
}

export function getMeta(): {
  exams: Exam[];
  years: number[];
  regions: string[];
  knowledge: string[];
  types: BankProblem["type"][];
  archetypes: { name: string; count: number }[];
  total: number;
} {
  const exams = new Set<Exam>();
  const years = new Set<number>();
  const regions = new Set<string>();
  const knowledge = new Set<string>();
  const types = new Set<BankProblem["type"]>();
  const archetypeCount = new Map<string, number>();
  for (const p of store.values()) {
    exams.add(p.exam);
    years.add(p.year);
    regions.add(p.region);
    types.add(p.type);
    for (const k of p.knowledge) knowledge.add(k);
    if (p.archetype) {
      archetypeCount.set(p.archetype, (archetypeCount.get(p.archetype) ?? 0) + 1);
    }
  }
  return {
    exams: Array.from(exams).sort(),
    years: Array.from(years).sort((a, b) => b - a),
    regions: Array.from(regions).sort(),
    knowledge: Array.from(knowledge).sort(),
    types: Array.from(types),
    archetypes: Array.from(archetypeCount.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
    total: store.size,
  };
}
