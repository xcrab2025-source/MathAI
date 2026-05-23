import OpenAI from "openai";

let cached: OpenAI | null = null;

export function getOpenAI(): OpenAI {
  if (cached) return cached;
  const baseURL = process.env["AI_INTEGRATIONS_OPENAI_BASE_URL"];
  const apiKey = process.env["AI_INTEGRATIONS_OPENAI_API_KEY"];
  if (!baseURL || !apiKey) {
    const err = new Error(
      "AI 服务未配置: 缺少 AI_INTEGRATIONS_OPENAI_BASE_URL 或 AI_INTEGRATIONS_OPENAI_API_KEY",
    ) as Error & { status?: number };
    err.status = 503;
    throw err;
  }
  cached = new OpenAI({ baseURL, apiKey });
  return cached;
}

/**
 * 优先用用户自带的 OpenAI key，否则回退到平台内置 key。
 * 用户自带 key 时使用官方 OpenAI baseURL，避免被代理到平台路由。
 */
export function getOpenAIWithKey(userKey?: string | null): OpenAI {
  const trimmed = userKey?.trim();
  if (trimmed && trimmed.startsWith("sk-")) {
    return new OpenAI({ apiKey: trimmed });
  }
  return getOpenAI();
}

/** 从 Express 请求头里读用户自带 key（小写或大写都接受） */
export function userKeyFromHeader(
  headers: Record<string, string | string[] | undefined>,
): string | null {
  const raw =
    headers["x-user-openai-key"] ?? headers["X-User-OpenAI-Key"];
  const v = Array.isArray(raw) ? raw[0] : raw;
  return typeof v === "string" && v.length > 0 ? v : null;
}

export const PRIMARY_MODEL = "gpt-5.4";

export function isRateLimitError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { status?: number; code?: string };
  if (e.status === 429) return true;
  if (e.code === "rate_limit_exceeded") return true;
  return false;
}

export type AiErrorResponse = {
  error: string;
  message: string;
  rateLimited?: boolean;
};

export function describeError(err: unknown): {
  status: number;
  body: AiErrorResponse;
} {
  if (isRateLimitError(err)) {
    return {
      status: 429,
      body: {
        error: "rate_limited",
        message: "AI 服务繁忙,请稍后再试",
        rateLimited: true,
      },
    };
  }
  const e = err as { status?: number; message?: string };
  return {
    status: e?.status && e.status >= 400 && e.status < 600 ? e.status : 500,
    body: {
      error: "ai_error",
      message: e?.message ?? "AI 调用失败,请稍后重试",
    },
  };
}

export function extractJson<T>(raw: string): T {
  let s = raw.trim();
  if (s.startsWith("```")) {
    s = s.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "");
  }
  const first = s.indexOf("{");
  const firstArr = s.indexOf("[");
  let start = -1;
  if (first === -1) start = firstArr;
  else if (firstArr === -1) start = first;
  else start = Math.min(first, firstArr);
  if (start > 0) s = s.slice(start);
  return JSON.parse(s) as T;
}
