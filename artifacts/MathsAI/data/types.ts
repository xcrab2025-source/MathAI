export type TextbookEdition = {
  id: string;
  publisher: string;
  volume: string;
  grade: string;
  cover: string;
  chapters: Chapter[];
};

export type Chapter = {
  id: string;
  title: string;
  sections: Section[];
};

export type Section = {
  id: string;
  title: string;
  lessons: Lesson[];
};

export type Lesson = {
  id: string;
  title: string;
  keyPoints: string[];
  example: string;
  practiceCount: number;
};

export type GraphNode = {
  id: string;
  label: string;
  color: string;
  description?: string;
  related?: string[];
  problems?: string[];
};

/**
 * 几何动画相关类型统一由 @workspace/api-zod 的 Zod schema 派生，
 * 此处导入后再重新导出，保持 @/data/types 作为模块统一入口。
 */
import type {
  FigureHint,
  FigureComputation,
  FigureRender,
  FigureAnimation,
} from "@workspace/api-zod";
export type { FigureHint, FigureComputation, FigureRender, FigureAnimation };

/** 与 /ai/photo 返回结构对齐的"解题思路"。拍照入库时随题保存。 */
export type ProblemSolution = {
  method: string;
  chain: string[];
  /**
   * 每一步分步推理。`t` 可选 —— 当题目带 animation 时，AI 可以
   * 给某些步骤标注对应的动点参数 t，用户点这一步会把图形动画
   * 滑到那个 t 上，做到"步骤↔图形"联动。
   */
  steps: { id: string; title: string; detail: string; t?: number }[];
};

export type Problem = {
  id: string;
  prompt: string;
  difficulty: number;
  type: "选择" | "填空" | "解答";
  knowledge: string[];
  options?: string[];
  answer: string;
  explanation: string;
  teacherNote: string;
  figureSvg?: string;
  /** 可选：动态几何配置；存在时使用 InteractiveFigure 代替静态 SVG */
  animation?: FigureAnimation;
  /** 可选：拍照入库时 AI 顺带给出的解题思路（方法 / 思路链 / 分步） */
  solution?: ProblemSolution;
  /** 可选：经典题型模型名称（与 scenes/index.ts TEMPLATES 对齐），用于自动套动画模板 */
  archetype?: string;
};

export type TopicReport = {
  id: string;
  title: string;
  subtitle: string;
  intro: string;
  propertyTable: { combo: string; result: string; scenario: string }[];
  thinkingChain: string[];
  insight: string[];
  basic: Problem[];
  advanced: Problem[];
};

export type BankProblem = Problem & {
  exam: "中考" | "高考";
  year: number;
  region: string;
  source?: string;
  /** 经典模型/题型分类，例如"将军饮马""阿氏圆""新定义题" */
  archetype?: string;
  /** AI 生成、未经人工核对；列表默认隐藏 */
  needsReview?: boolean;
  reviewReason?: string;
  /** 累计访问数;由 /bank/problems 列表接口附带返回 */
  views?: number;
  /** 老师为这道题设置的易记别名;未设置时为 null */
  alias?: string | null;
  /** 该别名累计被打开次数;未设别名时为 null */
  aliasViews?: number | null;
};

export type BankFilter = {
  exam?: "中考" | "高考";
  year?: number;
  region?: string;
  knowledge?: string;
  type?: Problem["type"];
  archetype?: string;
  reviewStatus?: "approved" | "pending" | "all";
  q?: string;
};

export type DiagnosisDay = {
  date: string;
  totalAnswered: number;
  correct: number;
  wrong: number;
  avgCorrectDifficulty: number;
  avgWrongDifficulty: number;
  weakPoints: { name: string; mastery: number }[];
};
