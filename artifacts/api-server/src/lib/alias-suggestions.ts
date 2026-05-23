import type { BankProblem } from "./bank";
import { isAliasAvailable, normalizeAlias } from "./short-links";

// 把常见地区/学段/题型/考点翻成纯英数 alias 片段。
// 没命中的中文一律放弃,而不是退化成拼音猜测——
// 候选别名宁可少几条,也不要给老师推 `xx-bujieshi-2024` 这种谁都看不懂的字符串。
const REGION_MAP: Record<string, string> = {
  广州: "guangzhou",
  深圳: "shenzhen",
  北京: "beijing",
  上海: "shanghai",
  杭州: "hangzhou",
  南京: "nanjing",
  天津: "tianjin",
  重庆: "chongqing",
  成都: "chengdu",
  武汉: "wuhan",
  西安: "xian",
  江苏: "jiangsu",
  浙江: "zhejiang",
  广东: "guangdong",
  山东: "shandong",
  福建: "fujian",
  湖南: "hunan",
  湖北: "hubei",
  四川: "sichuan",
  河北: "hebei",
  河南: "henan",
  安徽: "anhui",
  辽宁: "liaoning",
  全国卷I: "quanguo-1",
  全国卷II: "quanguo-2",
  全国卷III: "quanguo-3",
  新高考I卷: "xingaokao-1",
  新高考II卷: "xingaokao-2",
};

const EXAM_MAP: Record<string, string> = {
  中考: "zhongkao",
  高考: "gaokao",
};

const TYPE_MAP: Record<string, string> = {
  选择: "xuanze",
  填空: "tiankong",
  解答: "jieda",
};

// 高频考点关键词;按"包含匹配"逐一尝试,命中第一个就用。
const KNOWLEDGE_PATTERNS: Array<[RegExp, string]> = [
  [/三角函数|三角/, "sanjiao"],
  [/导数/, "daoshu"],
  [/数列/, "shulie"],
  [/向量/, "xiangliang"],
  [/概率/, "gailu"],
  [/统计/, "tongji"],
  [/不等式/, "budengshi"],
  [/方程|函数方程/, "fangcheng"],
  [/立体|空间几何|三视图/, "liti"],
  [/解析几何|椭圆|双曲线|抛物线/, "jiexi"],
  [/圆/, "yuan"],
  [/复数/, "fushu"],
  [/集合/, "jihe-set"],
  [/几何/, "jihe"],
  [/函数/, "hanshu"],
  [/二次/, "erci"],
  [/反比例/, "fanbili"],
  [/相似/, "xiangsi"],
  [/全等/, "quandeng"],
  [/勾股/, "gougu"],
];

function regionToken(region: string): string | null {
  if (!region) return null;
  // 精确命中优先;否则尝试在键上做 includes 匹配,容错"广州市/广州番禺"等写法。
  if (REGION_MAP[region]) return REGION_MAP[region];
  for (const [k, v] of Object.entries(REGION_MAP)) {
    if (region.includes(k)) return v;
  }
  return null;
}

function knowledgeToken(knowledge: string[] | undefined): string | null {
  if (!knowledge) return null;
  for (const k of knowledge) {
    for (const [re, tok] of KNOWLEDGE_PATTERNS) {
      if (re.test(k)) return tok;
    }
  }
  return null;
}

/**
 * 基于题目元信息组合若干候选别名,返回经过去重 + 可用性校验的前 N 个。
 *
 * 设计取舍:模板都是"年份 + 地区 + (考点/学段/题型)"的常见组合,确保念出来仍像
 * 一个"自然短语"。所有片段必须能从映射表里查到,否则跳过——
 * 我们宁愿候选少一点,也不要回退到含糊的随机词。
 */
export function suggestAliasesForProblem(
  problem: Pick<
    BankProblem,
    "id" | "year" | "region" | "knowledge" | "exam" | "type"
  >,
  limit = 3,
): string[] {
  const year = String(problem.year || "").trim();
  const region = regionToken(problem.region);
  const exam = EXAM_MAP[problem.exam] ?? null;
  const type = TYPE_MAP[problem.type] ?? null;
  const know = knowledgeToken(problem.knowledge);

  // 候选模板;顺序就是优先级。
  const templates: Array<Array<string | null>> = [
    [year, region, exam],
    [year, region, know],
    [region, know, year],
    [year, know, type],
    [exam, year, region],
    [region, year, know],
    [year, region, type],
    [region, year],
    [year, exam, region],
  ];

  const seen = new Set<string>();
  const out: string[] = [];
  for (const parts of templates) {
    if (out.length >= limit) break;
    if (parts.some((p) => !p)) continue;
    const candidate = normalizeAlias(parts.join("-"));
    if (seen.has(candidate)) continue;
    seen.add(candidate);
    if (!isAliasAvailable(candidate, problem.id)) continue;
    out.push(candidate);
  }
  return out;
}
