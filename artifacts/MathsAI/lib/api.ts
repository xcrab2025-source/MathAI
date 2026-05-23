import { FigureAnimationSchema } from "@workspace/api-zod";
import type { BankFilter, BankProblem, Problem } from "@/data/types";

function resolveBaseUrl(): string {
  const domain =
    process.env["EXPO_PUBLIC_DOMAIN"] ?? process.env["REPLIT_DEV_DOMAIN"];
  if (!domain) {
    throw new Error(
      "EXPO_PUBLIC_DOMAIN is not set; cannot reach AI tutor backend",
    );
  }
  const stripped = domain.replace(/^https?:\/\//, "").replace(/\/$/, "");
  return `https://${stripped}/api`;
}

export type PhotoSolution = {
  prompt: string;
  method: string;
  chain: string[];
  steps: { id: string; title: string; detail: string }[];
  variants: string[];
};

export class AiError extends Error {
  rateLimited: boolean;
  status: number;
  constructor(message: string, status: number, rateLimited: boolean) {
    super(message);
    this.status = status;
    this.rateLimited = rateLimited;
  }
}

/** 用户自带 OpenAI key（如果在个人页打开了"使用自带 key"），由 store 在变更时推送过来。 */
let userOpenaiKey: string | null = null;
export function setUserOpenaiKey(key: string | null): void {
  userOpenaiKey = key && key.trim().length > 0 ? key.trim() : null;
}

function buildHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const h: Record<string, string> = { ...extra };
  if (userOpenaiKey) h["X-User-OpenAI-Key"] = userOpenaiKey;
  return h;
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${resolveBaseUrl()}${path}`, {
      method: "POST",
      headers: buildHeaders({ "content-type": "application/json" }),
      body: JSON.stringify(body),
    });
  } catch (err) {
    throw new AiError(
      err instanceof Error ? err.message : "网络连接失败,请检查后重试",
      0,
      false,
    );
  }
  const text = await res.text();
  let parsed: unknown = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = null;
  }
  if (!res.ok) {
    const errBody = (parsed ?? {}) as {
      message?: string;
      rateLimited?: boolean;
    };
    throw new AiError(
      errBody.message ?? `请求失败 (${res.status})`,
      res.status,
      Boolean(errBody.rateLimited) || res.status === 429,
    );
  }
  return parsed as T;
}

export async function solvePhoto(
  imageBase64: string,
  mimeType = "image/jpeg",
): Promise<PhotoSolution> {
  return postJson<PhotoSolution>("/ai/photo", { imageBase64, mimeType });
}

/**
 * 拍照入库：从一张图里提取 0~N 道题。几何动点题可能带 animation 字段。
 * 注：返回的 id 仅是占位符（extract-...），调用方应该重新分配带 user- 前缀的本地 id。
 */
export async function extractProblemsFromPhoto(
  imageBase64: string,
  mimeType = "image/jpeg",
): Promise<Problem[]> {
  const data = await postJson<{ problems: unknown }>("/ai/extract-problems", {
    imageBase64,
    mimeType,
  });
  return sanitizeProblems(data.problems);
}

function sanitizeProblems(raw: unknown): Problem[] {
  if (!Array.isArray(raw)) return [];
  const out: Problem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const p = item as Record<string, unknown>;
    const id = typeof p["id"] === "string" ? (p["id"] as string) : "";
    const prompt = typeof p["prompt"] === "string" ? (p["prompt"] as string) : "";
    if (!id || !prompt) continue;
    const type =
      p["type"] === "填空" || p["type"] === "解答" ? p["type"] : "选择";
    out.push({
      id,
      prompt,
      difficulty:
        typeof p["difficulty"] === "number"
          ? Math.max(0, Math.min(1, p["difficulty"] as number))
          : 0.6,
      type: type as Problem["type"],
      knowledge: Array.isArray(p["knowledge"])
        ? (p["knowledge"] as unknown[]).filter(
            (k): k is string => typeof k === "string",
          )
        : [],
      options:
        type === "选择" && Array.isArray(p["options"])
          ? (p["options"] as unknown[]).filter(
              (o): o is string => typeof o === "string",
            )
          : undefined,
      answer: typeof p["answer"] === "string" ? (p["answer"] as string) : "",
      explanation:
        typeof p["explanation"] === "string"
          ? (p["explanation"] as string)
          : "",
      teacherNote:
        typeof p["teacherNote"] === "string"
          ? (p["teacherNote"] as string)
          : "",
      figureSvg:
        typeof p["figureSvg"] === "string" &&
        p["figureSvg"].trim().startsWith("<svg")
          ? (p["figureSvg"] as string)
          : undefined,
      archetype:
        typeof p["archetype"] === "string" && p["archetype"].trim().length > 0
          ? (p["archetype"] as string).trim()
          : undefined,
      animation: (() => {
        const raw = p["animation"];
        if (!raw || typeof raw !== "object") return undefined;
        const parsed = FigureAnimationSchema.safeParse(raw);
        return parsed.success ? parsed.data : undefined;
      })(),
      solution: sanitizeSolution(p["solution"]),
    });
  }
  return out;
}

export function sanitizeSolution(raw: unknown): Problem["solution"] {
  if (!raw || typeof raw !== "object") return undefined;
  const r = raw as Record<string, unknown>;
  const method = typeof r["method"] === "string" ? r["method"] : "";
  const chain = Array.isArray(r["chain"])
    ? (r["chain"] as unknown[]).filter(
        (c): c is string => typeof c === "string" && c.length > 0,
      )
    : [];
  const stepsRaw = Array.isArray(r["steps"]) ? (r["steps"] as unknown[]) : [];
  const steps = stepsRaw
    .map((s, idx) => {
      const so = (s ?? {}) as Record<string, unknown>;
      return {
        id: typeof so["id"] === "string" && so["id"] ? so["id"] : `s${idx + 1}`,
        title: typeof so["title"] === "string" ? so["title"] : `第 ${idx + 1} 步`,
        detail: typeof so["detail"] === "string" ? so["detail"] : "",
      };
    })
    .filter((s) => s.detail.length > 0 || s.title.length > 0);
  if (chain.length === 0 && steps.length === 0 && method.length === 0) {
    return undefined;
  }
  return { method, chain, steps };
}

/**
 * 给一道题（题面 + 可选图）让 AI 生成 FigureAnimation + 带 t 标记的解题步骤；
 * 返回的两项都可能是 null（题不可参数化时）。
 */
export async function extractAnimationForProblem(input: {
  prompt: string;
  figureSvg?: string;
}): Promise<{ animation: unknown; solution: unknown }> {
  return postJson<{ animation: unknown; solution: unknown }>(
    "/ai/extract-animation",
    input,
  );
}

export async function generatePaper(prompt: string): Promise<Problem[]> {
  const data = await postJson<{ problems: unknown }>("/ai/paper", { prompt });
  return sanitizeProblems(data.problems);
}

export async function recommendProblems(prompt: string): Promise<Problem[]> {
  const data = await postJson<{ problems: unknown }>("/ai/recommend", {
    prompt,
  });
  return sanitizeProblems(data.problems);
}

async function getJson<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T> {
  const search = new URLSearchParams();
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v === undefined || v === "" || v === null) continue;
      search.set(k, String(v));
    }
  }
  const qs = search.toString();
  const url = `${resolveBaseUrl()}${path}${qs ? `?${qs}` : ""}`;
  let res: Response;
  try {
    res = await fetch(url, { headers: buildHeaders() });
  } catch (err) {
    throw new AiError(
      err instanceof Error ? err.message : "网络连接失败",
      0,
      false,
    );
  }
  const text = await res.text();
  let parsed: unknown = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = null;
  }
  if (!res.ok) {
    const errBody = (parsed ?? {}) as { message?: string; rateLimited?: boolean };
    throw new AiError(
      errBody.message ?? `请求失败 (${res.status})`,
      res.status,
      Boolean(errBody.rateLimited) || res.status === 429,
    );
  }
  return parsed as T;
}

export type BankMeta = {
  exams: ("中考" | "高考")[];
  years: number[];
  regions: string[];
  knowledge: string[];
  types: ("选择" | "填空" | "解答")[];
  archetypes: { name: string; count: number }[];
  total: number;
};

export async function fetchBankMeta(): Promise<BankMeta> {
  return getJson<BankMeta>("/bank/meta");
}

export async function fetchBankProblems(
  filter: BankFilter & {
    limit?: number;
    offset?: number;
    sort?: "views";
  } = {},
): Promise<{ total: number; items: BankProblem[] }> {
  return getJson("/bank/problems", filter as Record<string, string | number | undefined>);
}

export async function fetchBankProblem(
  id: string,
): Promise<BankProblem & { views?: number }> {
  return getJson<BankProblem & { views?: number }>(
    `/bank/problems/${encodeURIComponent(id)}`,
  );
}

export async function recordBankView(
  id: string,
): Promise<{ id: string; views: number }> {
  return postJson<{ id: string; views: number }>(
    `/bank/problems/${encodeURIComponent(id)}/view`,
    {},
  );
}

export type BankViewsTimeseries = {
  id: string;
  days: number;
  views: number;
  series: { date: string; count: number }[];
};

export async function fetchBankViewsTimeseries(
  id: string,
  days = 14,
): Promise<BankViewsTimeseries> {
  return getJson<BankViewsTimeseries>(
    `/bank/problems/${encodeURIComponent(id)}/views/timeseries`,
    { days },
  );
}

export type BankViewsTimeseriesBatch = {
  days: number;
  items: Record<
    string,
    { views: number; series: { date: string; count: number }[] }
  >;
};

/**
 * 一次性拉多道题的最近 N 天访问趋势,用于题库列表给每张卡片画迷你 sparkline。
 * 没有访问的题不会出现在 items 里;调用方据此决定是否渲染。
 */
export async function fetchBankViewsTimeseriesBatch(
  ids: string[],
  days = 7,
): Promise<BankViewsTimeseriesBatch> {
  return postJson<BankViewsTimeseriesBatch>(
    "/bank/problems/views/timeseries",
    { ids, days },
  );
}

export type BankShortLinkInfo = {
  code: string;
  path: string;
  alias: string | null;
  aliasPath: string | null;
  /** 该别名 /s/<alias> 累计被打开次数;未设别名时为 null */
  aliasViews: number | null;
  /** 该随机短码 /s/<code> 累计被打开次数 */
  codeViews: number;
};

export async function fetchBankShortLink(id: string): Promise<BankShortLinkInfo> {
  return postJson<BankShortLinkInfo>("/bank/short-link", { id });
}

async function sendJson<T>(
  method: "PUT" | "DELETE",
  path: string,
  body?: unknown,
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${resolveBaseUrl()}${path}`, {
      method,
      headers: buildHeaders(
        body !== undefined ? { "content-type": "application/json" } : {},
      ),
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    throw new AiError(
      err instanceof Error ? err.message : "网络连接失败",
      0,
      false,
    );
  }
  const text = await res.text();
  let parsed: unknown = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = null;
  }
  if (!res.ok) {
    const errBody = (parsed ?? {}) as { message?: string; rateLimited?: boolean };
    throw new AiError(
      errBody.message ?? `请求失败 (${res.status})`,
      res.status,
      Boolean(errBody.rateLimited) || res.status === 429,
    );
  }
  return parsed as T;
}

export async function setBankShortLinkAlias(
  id: string,
  alias: string,
): Promise<BankShortLinkInfo> {
  return sendJson<BankShortLinkInfo>(
    "PUT",
    `/bank/short-link/${encodeURIComponent(id)}/alias`,
    { alias },
  );
}

export async function removeBankShortLinkAlias(
  id: string,
): Promise<BankShortLinkInfo> {
  return sendJson<BankShortLinkInfo>(
    "DELETE",
    `/bank/short-link/${encodeURIComponent(id)}/alias`,
  );
}

/**
 * 拉取易记别名候选(2-3 条)。服务端已剔除被占用的,前端拿来直接渲染即可。
 * 题目还没设别名时才有意义;有别名时调用方应该跳过这个请求。
 */
export async function fetchBankAliasSuggestions(
  id: string,
): Promise<{ id: string; suggestions: string[] }> {
  return getJson<{ id: string; suggestions: string[] }>(
    `/bank/short-link/${encodeURIComponent(id)}/alias-suggestions`,
  );
}

export async function generateBankProblems(input: {
  exam: "中考" | "高考";
  year?: number;
  region?: string;
  knowledge?: string;
  count?: number;
  prompt?: string;
}): Promise<{ added: BankProblem[]; total: number }> {
  return postJson("/bank/generate", input);
}
