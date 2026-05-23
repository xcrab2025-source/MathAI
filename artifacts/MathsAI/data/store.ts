import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";

import type { Problem } from "./types";

const KEY = "mathsai-store-v1";

export type PhotoSolutionRecord = {
  prompt: string;
  method: string;
  chain: string[];
  steps: { id: string; title: string; detail: string }[];
  variants: string[];
};

export type AppState = {
  selectedTextbookId: string;
  favorites: string[];
  answered: Record<string, { correct: boolean; choice?: string }>;
  photoHistory: {
    id: string;
    date: string;
    preview: string;
    solution?: PhotoSolutionRecord;
  }[];
  papers: {
    id: string;
    title: string;
    prompt: string;
    createdAt: string;
    problemIds: string[];
  }[];
  recommendations: {
    id: string;
    prompt: string;
    createdAt: string;
    problemIds: string[];
  }[];
  problemBank: Record<string, Problem>;
  /** 用户拍照导入的个人题库（按 id 索引），不上传服务端，纯本地。 */
  userBank: Record<string, UserBankProblem>;
  /** userBank 中的 id 列表，按入库时间倒序，用于在题库页"我的"区展示。 */
  userBankIds: string[];
  /** AI 设置：是否使用用户自带 OpenAI key 以及该 key 本身（仅本地存储，不上传） */
  aiSettings: {
    useCustomKey: boolean;
    customOpenaiKey: string;
  };
  /**
   * 题库题用 /ai/extract-animation 临时生成的几何动画 + 解题（本地覆盖层）。
   * key 是 BankProblem.id；服务端不存，刷新后仍可看到。
   */
  bankAnimationOverrides: Record<
    string,
    {
      animation?: import("./types").FigureAnimation | null;
      solution?: import("./types").ProblemSolution | null;
      generatedAt: string;
    }
  >;
};

/** 用户题库题目：在 Problem 基础上加 source（拍照/手动）和入库时间。 */
export type UserBankProblem = Problem & {
  source: "photo" | "manual";
  createdAt: string;
  /** 原始照片 uri（可选，方便回看图源） */
  photoUri?: string;
};

const DEFAULT_STATE: AppState = {
  selectedTextbookId: "rjb-bx1",
  favorites: [],
  answered: {},
  photoHistory: [],
  papers: [],
  recommendations: [],
  problemBank: {},
  userBank: {},
  userBankIds: [],
  aiSettings: { useCustomKey: false, customOpenaiKey: "" },
  bankAnimationOverrides: {},
};

let cache: AppState | null = null;
const listeners = new Set<(s: AppState) => void>();

async function load(): Promise<AppState> {
  if (cache) return cache;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    cache = raw
      ? { ...DEFAULT_STATE, ...(JSON.parse(raw) as Partial<AppState>) }
      : DEFAULT_STATE;
  } catch {
    cache = DEFAULT_STATE;
  }
  return cache;
}

/** lib/api.ts 不能直接 import 这里（循环依赖），通过这个回调把"自定义 key"推送过去 */
let onAiSettingsChange: ((s: AppState["aiSettings"]) => void) | null = null;
export function setAiSettingsListener(
  fn: (s: AppState["aiSettings"]) => void,
): void {
  onAiSettingsChange = fn;
  if (cache) fn(cache.aiSettings);
}

async function save(next: AppState): Promise<void> {
  const prevAi = cache?.aiSettings;
  cache = next;
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  for (const l of listeners) l(next);
  if (onAiSettingsChange && prevAi !== next.aiSettings) {
    onAiSettingsChange(next.aiSettings);
  }
}

export function useAppState(): {
  state: AppState;
  ready: boolean;
  update: (patch: Partial<AppState> | ((s: AppState) => AppState)) => void;
} {
  const [state, setState] = useState<AppState>(cache ?? DEFAULT_STATE);
  const [ready, setReady] = useState(cache !== null);

  useEffect(() => {
    let mounted = true;
    load().then((s) => {
      if (mounted) {
        setState(s);
        setReady(true);
      }
    });
    const l = (s: AppState): void => setState(s);
    listeners.add(l);
    return () => {
      mounted = false;
      listeners.delete(l);
    };
  }, []);

  const update = useCallback(
    (patch: Partial<AppState> | ((s: AppState) => AppState)): void => {
      const current = cache ?? DEFAULT_STATE;
      const next =
        typeof patch === "function" ? patch(current) : { ...current, ...patch };
      void save(next);
    },
    [],
  );

  return { state, ready, update };
}

export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}
