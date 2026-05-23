import { Router, type IRouter } from "express";
import {
  PRIMARY_MODEL,
  describeError,
  extractJson,
  getOpenAIWithKey,
  userKeyFromHeader,
} from "../lib/openai";
import { logger } from "../lib/logger";
import { listProblems } from "../lib/bank";

const router: IRouter = Router();

type PhotoSolution = {
  prompt: string;
  method: string;
  chain: string[];
  steps: { id: string; title: string; detail: string }[];
  variants: string[];
};

type Problem = {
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
  archetype?: string;
};

const PHOTO_SYSTEM = `你是一位资深高中数学老师。学生会上传一张题目照片,你需要先识别题目文字与公式 (OCR),再给出严谨、循序渐进的解题过程。
请只输出 JSON,不要 Markdown 代码块,严格匹配以下结构:
{
  "prompt": "识别出的题目原文,使用 LaTeX 表示数学公式 (例如 \\\\frac{1}{2}, x^2)",
  "method": "解题主要方法 (例如 "换元法"、"数形结合")",
  "chain": ["关键思路1", "关键思路2", "关键思路3"],
  "steps": [
    { "id": "s1", "title": "第一步标题", "detail": "详细推理,可包含 LaTeX 公式" }
  ],
  "variants": ["变式1", "变式2"]
}
要求:steps 至少 3 步、最多 6 步;chain 给出 2-4 条思路要点;variants 给出 1-3 道相似变式题。所有公式用 LaTeX,中文叙述使用简体中文。`;

const FIGURE_INSTRUCTION = `- figureSvg (可选):若题目涉及几何图形(三角形、圆、四边形、坐标系等),必须生成合法 SVG 字符串(viewBox="0 0 240 180")。只用 line/circle/polygon/polyline/rect/text/path 元素;线条 stroke="#444" stroke-width="1.5",辅助线 stroke="#aaa" stroke-dasharray="3 3",关键点用 r="2.5" fill="#444" 的 circle,文字 font-size="12" fill="#333",背景用 fill="#f0f0ff" 的 rect。不涉及几何图形的题不输出该字段。`;

const KNOWN_ARCHETYPES = [
  "将军饮马","费马点","阿氏圆","隐圆","一线三等角",
  "新定义题","胡不归","手拉手","半角模型","十字架模型",
  "母子相似","三垂直模型","方案设计题","倍长中线","截长补短",
].join(" / ");

const PROBLEM_SCHEMA = `{
  "id": "p1",
  "prompt": "题目内容,公式使用 LaTeX",
  "difficulty": 0.65,
  "type": "选择" 或 "填空" 或 "解答",
  "knowledge": ["考点1", "考点2"],
  "options": ["A. ...", "B. ...", "C. ...", "D. ..."],
  "answer": "标准答案",
  "explanation": "详细解析,包含关键步骤",
  "teacherNote": "老师视角的命题意图与易错提醒 (1-2 句)",
  "archetype": "将军饮马",
  "figureSvg": "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 180'>...</svg>"
}`;

/** 拍照入库时附带的"解题思路"结构,与 /ai/photo 的 PhotoSolution 对齐 */
const SOLUTION_INSTRUCTION = `- solution (强烈推荐):为每道题给出"解题思路"对象,结构如下,方便学生入库后回看时立刻看懂怎么做:
  {
    "method": "解题主要方法 (例如 \\"换元法\\"、\\"数形结合\\"、\\"反射法\\")",
    "chain": ["关键思路1", "关键思路2", "关键思路3"],
    "steps": [
      { "id": "s1", "title": "第一步标题", "detail": "详细推理,可包含 LaTeX 公式" }
    ]
  }
  其中 chain 给 2-4 条要点,steps 给 3-6 步;公式用 LaTeX,中文用简体中文。看不懂的题可以省略 solution。`;

/**
 * 拍照入库：从一张图（可能是单题或一整页试卷）里提取 0~N 道题。
 * 几何动点题尝试输出 animation 配置。
 */
const EXTRACT_SYSTEM = `你是一位资深数学老师，擅长从试卷/教材图片里识别出每一道独立的题目。

请只输出 JSON 对象（不要 Markdown 代码块），结构：
{ "problems": [ ... ] }

每道题严格匹配以下结构:
${PROBLEM_SCHEMA}

要求:
- 仔细识别图片中所有独立的题目（用题号、空行、序号判断分割），逐题输出。一张图可以是 1 道题也可以是多道题。
- 选择题必须有 4 个 options；填空/解答题不要 options 字段。
- 难度按内容估计 0~1。
- 中文叙述用简体中文，公式用 LaTeX。
- 如果某道题是【几何动点题】（题面提到"点 P 在线段...上运动"、"点 P 沿...移动"、"绕某点旋转得到 P'" 等关键字），且能从题面读出关键点的坐标或边长关系，则在该题加 animation 字段，结构如下：
  {
    "viewBox": { "w": 数字, "h": 数字 },
    "param": { "name": "t", "min": 0, "max": 1, "default": 0.5, "label": "动点 P 在 ... 上的位置 t" },
    "points": { "A": [x,y], "B": [x,y], ... },   // 题目坐标系，y 向上，1 单位 ≈ 1 边长
    "computed": {
      "P": { "kind": "paramOnSegment", "from": "起点名", "to": "终点名" },
      "Pprime": { "kind": "rotate", "src": "P", "center": "A", "angleDeg": 90 }
    },
    "render": [
      { "kind": "polygon", "points": ["A","B","C","D"], "fill": "rgba(180,200,255,0.18)" },
      { "kind": "segment", "from": "A", "to": "P", "stroke": "#d97706" },
      { "kind": "point", "at": "P", "color": "#d97706" },
      { "kind": "label", "at": "P", "text": "P", "dx": 4, "dy": -4 }
    ]
  }
- 【将军饮马题型】专门规则：当题面出现"P 在直线 / 线段 l 上运动，求 AP+PB（或 PD+PE 等同形式）的最小值"等关键字，且 A、B 两定点在 l 同侧时，必须额外用 reflect + intersect 构造最优点：
  - 在 computed 里加上："Aprime": { "kind": "reflect", "src": "A", "over": ["L1", "L2"] }，其中 L1、L2 是直线 l 上两个已命名的端点；
  - 再加 "Pstar": { "kind": "intersect", "line1": ["Aprime", "B"], "line2": ["L1", "L2"] }，作为最短折线打到 l 上的最佳落点；
  - render 里同时画出：① P 拖动时的折线 A-P 和 P-B（实线、橙色）；② 反射点 A' 与连线 A-A'（灰色虚线）；③ 参考线 A'-B（紫色虚线）；④ 在最优点 Pstar 处画一个小空心绿圈做"目标"提示；
  - hints 至少两条：一条 t≈0.3 时说明"折线 AP+PB 随 P 移动而变化"，一条 whenT 设为 Pstar 在 l 上对应的参数（即 Pstar 相对 paramOnSegment(L1,L2) 的位置 t）时弹出"A、P、B 关于 l 对称展开后三点共线 —— 此时 AP+PB 取得最小值 = A'B"。
- 如果识别不出几何动点关系，**省略** animation 字段，**绝对不要瞎编坐标**。
${SOLUTION_INSTRUCTION}
- archetype (可选)：若该题明显属于以下经典题型之一，请在 archetype 字段填入对应名称（**必须精确匹配**，不要改写）；若不确定或题目不属于这些类型，则省略该字段。可用名单：${KNOWN_ARCHETYPES}。
- ${FIGURE_INSTRUCTION}`;

router.post("/ai/extract-problems", async (req, res) => {
  const body = req.body as { imageBase64?: string; mimeType?: string };
  const imageBase64 = body.imageBase64;
  const mimeType = body.mimeType ?? "image/jpeg";
  if (!imageBase64 || typeof imageBase64 !== "string") {
    res
      .status(400)
      .json({ error: "bad_request", message: "缺少 imageBase64 字段" });
    return;
  }
  try {
    const completion = await getOpenAIWithKey(
      userKeyFromHeader(req.headers),
    ).chat.completions.create({
      model: PRIMARY_MODEL,
      max_completion_tokens: 8192,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: EXTRACT_SYSTEM },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "请识别图片中所有数学题目，按题号顺序逐题输出标准 JSON。",
            },
            {
              type: "image_url",
              image_url: { url: `data:${mimeType};base64,${imageBase64}` },
            },
          ],
        },
      ],
    });
    const raw = completion.choices[0]?.message?.content ?? "";
    const parsed = extractJson<{ problems?: unknown } | unknown[]>(raw);
    const list = Array.isArray(parsed)
      ? (parsed as unknown[])
      : Array.isArray((parsed as { problems?: unknown }).problems)
        ? ((parsed as { problems: unknown[] }).problems)
        : [];
    const problems = list.map((p, i) => {
      const o = (p ?? {}) as Record<string, unknown>;
      const type =
        o["type"] === "填空" || o["type"] === "解答" ? o["type"] : "选择";
      const out: Problem & { animation?: Record<string, unknown> } = {
        id: typeof o["id"] === "string" && o["id"]
          ? (o["id"] as string)
          : `extract-${Date.now()}-${i}`,
        prompt: typeof o["prompt"] === "string" ? (o["prompt"] as string) : "",
        difficulty:
          typeof o["difficulty"] === "number"
            ? Math.max(0, Math.min(1, o["difficulty"] as number))
            : 0.6,
        type: type as Problem["type"],
        knowledge: Array.isArray(o["knowledge"])
          ? (o["knowledge"] as unknown[]).filter(
              (k): k is string => typeof k === "string",
            )
          : [],
        options:
          type === "选择" && Array.isArray(o["options"])
            ? (o["options"] as unknown[]).filter(
                (x): x is string => typeof x === "string",
              )
            : undefined,
        answer: typeof o["answer"] === "string" ? (o["answer"] as string) : "",
        explanation:
          typeof o["explanation"] === "string"
            ? (o["explanation"] as string)
            : "",
        teacherNote:
          typeof o["teacherNote"] === "string"
            ? (o["teacherNote"] as string)
            : "",
        figureSvg:
          typeof o["figureSvg"] === "string" &&
          o["figureSvg"].trim().startsWith("<svg")
            ? (o["figureSvg"] as string)
            : undefined,
      };
      if (o["animation"] && typeof o["animation"] === "object") {
        out.animation = o["animation"] as Record<string, unknown>;
      }
      if (typeof o["archetype"] === "string" && o["archetype"].trim().length > 0) {
        out.archetype = o["archetype"].trim();
      }
      // 解题思路：方便用户入库后回看“怎么想到的、第一步做什么”
      if (o["solution"] && typeof o["solution"] === "object") {
        const sol = o["solution"] as Record<string, unknown>;
        const chain = Array.isArray(sol["chain"])
          ? (sol["chain"] as unknown[]).filter(
              (c): c is string => typeof c === "string" && c.length > 0,
            )
          : [];
        const stepsRaw = Array.isArray(sol["steps"])
          ? (sol["steps"] as unknown[])
          : [];
        const steps = stepsRaw
          .map((s, idx) => {
            const so = (s ?? {}) as Record<string, unknown>;
            return {
              id:
                typeof so["id"] === "string" && so["id"]
                  ? (so["id"] as string)
                  : `s${idx + 1}`,
              title:
                typeof so["title"] === "string"
                  ? (so["title"] as string)
                  : `第 ${idx + 1} 步`,
              detail:
                typeof so["detail"] === "string" ? (so["detail"] as string) : "",
            };
          })
          .filter((s) => s.detail.length > 0 || s.title.length > 0);
        const method =
          typeof sol["method"] === "string" ? (sol["method"] as string) : "";
        if (chain.length > 0 || steps.length > 0 || method.length > 0) {
          (out as Problem & {
            animation?: Record<string, unknown>;
            solution?: { method: string; chain: string[]; steps: { id: string; title: string; detail: string }[] };
          }).solution = { method, chain, steps };
        }
      }
      return out;
    }).filter((p) => p.prompt.length > 0);
    res.json({ problems });
  } catch (err) {
    logger.error({ err }, "extract problems failed");
    const { status, body: errBody } = describeError(err);
    res.status(status).json(errBody);
  }
});

router.post("/ai/photo", async (req, res) => {
  const body = req.body as { imageBase64?: string; mimeType?: string };
  const imageBase64 = body.imageBase64;
  const mimeType = body.mimeType ?? "image/jpeg";
  if (!imageBase64 || typeof imageBase64 !== "string") {
    res
      .status(400)
      .json({ error: "bad_request", message: "缺少 imageBase64 字段" });
    return;
  }
  try {
    const completion = await getOpenAIWithKey(
      userKeyFromHeader(req.headers),
    ).chat.completions.create({
      model: PRIMARY_MODEL,
      max_completion_tokens: 8192,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: PHOTO_SYSTEM },
        {
          role: "user",
          content: [
            { type: "text", text: "请识别这张图片上的数学题并给出完整解答。" },
            {
              type: "image_url",
              image_url: {
                url: `data:${mimeType};base64,${imageBase64}`,
              },
            },
          ],
        },
      ],
    });
    const raw = completion.choices[0]?.message?.content ?? "";
    const parsed = extractJson<PhotoSolution>(raw);
    parsed.steps = (parsed.steps ?? []).map((s, i) => ({
      id: s.id || `s${i + 1}`,
      title: s.title ?? `第 ${i + 1} 步`,
      detail: s.detail ?? "",
    }));
    parsed.chain = parsed.chain ?? [];
    parsed.variants = parsed.variants ?? [];
    parsed.method = parsed.method ?? "";
    parsed.prompt = parsed.prompt ?? "";
    res.json(parsed);
  } catch (err) {
    logger.error({ err }, "photo solve failed");
    const { status, body: errBody } = describeError(err);
    res.status(status).json(errBody);
  }
});

const PAPER_SYSTEM = `你是一位数学老师,擅长根据用户需求快速命制一份测试卷。
请只输出 JSON 数组 (不要 Markdown 代码块),数组中每个元素严格匹配以下结构:
${PROBLEM_SCHEMA}
要求:
- difficulty 取 0~1 的小数,数字越大越难。
- 题型分布与题量遵循用户描述;若未指定题量,默认 5 题。
- 选择题必须给出 4 个选项 (options 字段);填空/解答题不要 options 字段。
- 中文叙述使用简体中文,公式只用 LaTeX。
- 题目应覆盖用户提到的考点,题目互不重复。
${FIGURE_INSTRUCTION}`;

const RECOMMEND_SYSTEM = `你是一位个性化做题推荐 AI,会根据学生的需求推荐针对性练习题。
请只输出 JSON 数组,每个元素严格匹配以下结构:
${PROBLEM_SCHEMA}
要求:
- 默认推荐 3 题,若用户指定题量则按要求。
- 难度匹配学生描述 (例如 "刚学完" → 0.4~0.6,"提升题" → 0.7~0.85)。
- 优先推荐能巩固薄弱点的好题,题型可以混合。
- 中文叙述使用简体中文,公式使用 LaTeX。
- 不要 Markdown 代码块,直接输出数组。
${FIGURE_INSTRUCTION}`;

async function generateProblems(
  userPrompt: string,
  systemPrompt: string,
  idPrefix: string,
  userKey?: string | null,
): Promise<Problem[]> {
  const completion = await getOpenAIWithKey(userKey).chat.completions.create({
    model: PRIMARY_MODEL,
    max_completion_tokens: 8192,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: systemPrompt },
      {
        role: "user",
        content: `用户需求:${userPrompt}\n\n请直接输出 JSON 对象 { "problems": [...] }。`,
      },
    ],
  });
  const raw = completion.choices[0]?.message?.content ?? "";
  const parsed = extractJson<{ problems?: Problem[] } | Problem[]>(raw);
  const list = Array.isArray(parsed)
    ? parsed
    : (parsed.problems ?? []);
  return list.map((p, i) => ({
    id: p.id || `${idPrefix}-${Date.now()}-${i}`,
    prompt: p.prompt ?? "",
    difficulty:
      typeof p.difficulty === "number"
        ? Math.max(0, Math.min(1, p.difficulty))
        : 0.6,
    type: p.type === "填空" || p.type === "解答" ? p.type : "选择",
    knowledge: Array.isArray(p.knowledge) ? p.knowledge : [],
    options:
      p.type === "选择" && Array.isArray(p.options) ? p.options : undefined,
    answer: p.answer ?? "",
    explanation: p.explanation ?? "",
    teacherNote: p.teacherNote ?? "",
    figureSvg: typeof p.figureSvg === "string" && p.figureSvg.trim().startsWith("<svg")
      ? p.figureSvg
      : undefined,
  }));
}

router.post("/ai/paper", async (req, res) => {
  const body = req.body as { prompt?: string };
  const prompt = body.prompt?.trim();
  if (!prompt) {
    res.status(400).json({ error: "bad_request", message: "缺少 prompt 字段" });
    return;
  }
  try {
    const problems = await generateProblems(
      prompt,
      PAPER_SYSTEM,
      "paper",
      userKeyFromHeader(req.headers),
    );
    res.json({ problems });
  } catch (err) {
    logger.error({ err }, "paper generation failed");
    const { status, body: errBody } = describeError(err);
    res.status(status).json(errBody);
  }
});

/** 从 prompt 中解析用户想要的题目数量，默认 3 */
function parseCount(prompt: string): number {
  const m = prompt.match(/(\d+)\s*道/);
  if (m) return Math.min(10, Math.max(1, parseInt(m[1], 10)));
  return 3;
}

/** 随机打乱数组，返回前 n 个元素 */
function pickRandom<T>(arr: T[], n: number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n);
}

/**
 * 从 prompt 提取可能的题库搜索关键词：
 * 去掉常见的动词/数量词，保留名词性内容。
 * 返回若干候选词，按长度降序（越长越精确）。
 */
function extractKeywords(prompt: string): string[] {
  const stopWords = /推荐|出|做|练|帮我|给我|来|道|题|几道|一些|刷|复习|一下|请|吧|呢|的/g;
  const cleaned = prompt.replace(stopWords, " ").replace(/\s+/g, " ").trim();
  // 按标点/空格分词，过滤掉纯数字和长度<2的
  const tokens = cleaned.split(/[\s，。、；：？！,\.;:?!]+/)
    .map(t => t.trim())
    .filter(t => t.length >= 2 && !/^\d+$/.test(t));
  // 按长度降序：越长越具体
  tokens.sort((a, b) => b.length - a.length);
  return tokens;
}

router.post("/ai/recommend", async (req, res) => {
  const body = req.body as { prompt?: string };
  const prompt = body.prompt?.trim();
  if (!prompt) {
    res.status(400).json({ error: "bad_request", message: "缺少 prompt 字段" });
    return;
  }
  try {
    const want = parseCount(prompt);

    // 1. 先搜题库：依次用各关键词，取命中最多的结果
    const keywords = extractKeywords(prompt);
    logger.info({ keywords }, "recommend: extracted keywords");

    let bankHits = listProblems({ q: prompt }, 50, 0).items;
    // 如果全文搜索没结果，逐关键词搜索，合并去重
    if (bankHits.length === 0 && keywords.length > 0) {
      const seen = new Set<string>();
      for (const kw of keywords) {
        const hits = listProblems({ q: kw }, 50, 0).items;
        for (const h of hits) {
          if (!seen.has(h.id)) { seen.add(h.id); bankHits.push(h); }
        }
        if (bankHits.length >= want * 3) break; // 够用就停
      }
    }

    if (bankHits.length >= want) {
      // 题库完全满足 → 随机挑选，直接返回
      logger.info({ count: bankHits.length, want }, "recommend: serving from bank");
      res.json({ problems: pickRandom(bankHits, want), source: "bank" });
      return;
    }

    if (bankHits.length > 0) {
      // 题库部分命中 → 把已有题作为示例注入给 AI，让它出同款但不重复的题
      const examples = bankHits
        .slice(0, 3)
        .map((p) => `示例题目：${p.prompt.slice(0, 120)}`)
        .join("\n");
      const augmented = `${prompt}\n\n【题库已有以下同类题，请参考这些题目的知识点和难度，生成${want - bankHits.length}道不重复的新题】\n${examples}`;
      const aiProblemsRaw = await generateProblems(
        augmented,
        RECOMMEND_SYSTEM,
        "rec",
        userKeyFromHeader(req.headers),
      );
      // 先把 AI 题钳到 want 以内，再按余额从题库补，确保总数恰好为 want
      const aiProblems = aiProblemsRaw.slice(0, want);
      const remaining = Math.max(0, want - aiProblems.length);
      const fromBank = remaining > 0 ? pickRandom(bankHits, Math.min(bankHits.length, remaining)) : [];
      res.json({ problems: [...fromBank, ...aiProblems], source: "hybrid" });
      return;
    }

    // 2. 题库无结果 → 纯 AI 生成
    logger.info({ prompt }, "recommend: no bank hits, using AI");
    const problems = await generateProblems(
      prompt,
      RECOMMEND_SYSTEM,
      "rec",
      userKeyFromHeader(req.headers),
    );
    res.json({ problems, source: "ai" });
  } catch (err) {
    logger.error({ err }, "recommend failed");
    const { status, body: errBody } = describeError(err);
    res.status(status).json(errBody);
  }
});

/**
 * 当一道题没带 animation（老题/纯文字题）但用户希望可视化时，
 * 调用此接口让 AI 基于题面生成 FigureAnimation + 带 t 标记的解题分步。
 * 仅返回最小必要字段，前端落到本地 override 里展示。
 */
const EXTRACT_ANIM_SYSTEM = `你是一位精通解析几何与平面几何的高中数学老师。学生会给你一道题（中文 + LaTeX 公式），请判断它是不是【几何动点 / 可参数化】题，并尽量给出一份 FigureAnimation 配置，让学生能拖动滑块看图变化。

只输出 JSON 对象（不要 Markdown 代码块）：
{
  "animation": null 或 FigureAnimation,
  "solution": null 或 ProblemSolution
}

FigureAnimation 结构与字段约束（与拍照入库一致）：
${`{
  "viewBox": { "w": 数字, "h": 数字 },
  "param": { "name": "t", "min": 0, "max": 1, "default": 0.5, "label": "动点 P 在 ... 上的位置 t" },
  "points": { "A": [x,y], "B": [x,y], ... },
  "computed": {
    "P": { "kind": "paramOnSegment", "from": "A", "to": "B" }
  },
  "render": [
    { "kind": "polygon", "points": ["A","B","C"], "fill": "rgba(180,200,255,0.18)" },
    { "kind": "segment", "from": "A", "to": "P", "stroke": "#d97706" },
    { "kind": "point", "at": "P", "color": "#d97706" },
    { "kind": "label", "at": "P", "text": "P", "dx": 4, "dy": -4 }
  ],
  "hints": [ { "whenT": 0.5, "tolerance": 0.04, "message": "...", "highlight": ["P"] } ]
}`}

ProblemSolution 结构：
{
  "method": "解题主要方法",
  "chain": ["关键思路1", "关键思路2"],
  "steps": [ { "id": "s1", "title": "第一步", "detail": "推理...", "t": 0.3 } ]
}

要求：
- 如果题目根本不是动点 / 不能参数化，animation 字段输出 null（不要瞎编坐标）。
- 给出 animation 时，尽量在 steps 里给关键步骤补上 "t" 字段（与 param 同范围），让学生点步骤就能看到对应几何状态。
- 中文叙述用简体中文；公式用 LaTeX；不要 Markdown 代码块。`;

router.post("/ai/extract-animation", async (req, res) => {
  const body = req.body as { prompt?: string; figureSvg?: string };
  const prompt = body.prompt;
  if (!prompt || typeof prompt !== "string") {
    res.status(400).json({ error: "bad_request", message: "缺少 prompt 字段" });
    return;
  }
  try {
    const userText = body.figureSvg
      ? `题目：${prompt}\n\n[附：图片 SVG 描述]\n${body.figureSvg}`
      : `题目：${prompt}`;
    const completion = await getOpenAIWithKey(
      userKeyFromHeader(req.headers),
    ).chat.completions.create({
      model: PRIMARY_MODEL,
      max_completion_tokens: 8192,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: EXTRACT_ANIM_SYSTEM },
        { role: "user", content: userText },
      ],
    });
    const raw = completion.choices[0]?.message?.content ?? "{}";
    const parsed = extractJson(raw) as {
      animation?: unknown;
      solution?: unknown;
    };
    res.json({
      animation: parsed.animation ?? null,
      solution: parsed.solution ?? null,
    });
  } catch (err) {
    logger.error({ err }, "extract-animation failed");
    const { status, body: errBody } = describeError(err);
    res.status(status).json(errBody);
  }
});

export default router;
