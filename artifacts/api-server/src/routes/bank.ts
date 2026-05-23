import { Router, type IRouter } from "express";
import {
  PRIMARY_MODEL,
  describeError,
  extractJson,
  getOpenAI,
} from "../lib/openai";
import { logger } from "../lib/logger";
import {
  addProblems,
  getMeta,
  getProblem,
  listProblems,
  type BankFilter,
  type BankProblem,
  type Exam,
} from "../lib/bank";
import {
  getAlias,
  getOrCreateShortCode,
  removeAlias,
  setAlias,
} from "../lib/short-links";
import { suggestAliasesForProblem } from "../lib/alias-suggestions";
import { getTimeseries, getViews, recordView } from "../lib/bank-views";
import { getShortLinkViews } from "../lib/short-link-views";

function fingerprintFromReq(req: { ip?: string; headers: Record<string, unknown> }): string {
  const ua = String(req.headers["user-agent"] ?? "");
  const fwd = String(req.headers["x-forwarded-for"] ?? "");
  const ip = req.ip ?? fwd.split(",")[0]?.trim() ?? "";
  return `${ip}|${ua}`;
}

const router: IRouter = Router();

router.get("/bank/meta", (_req, res) => {
  res.json(getMeta());
});

router.get("/bank/problems", (req, res) => {
  const q = req.query;
  const filter: BankFilter = {};
  if (q["exam"] === "中考" || q["exam"] === "高考") filter.exam = q["exam"];
  if (q["year"]) {
    const y = Number.parseInt(String(q["year"]), 10);
    if (Number.isFinite(y)) filter.year = y;
  }
  if (typeof q["region"] === "string" && q["region"]) filter.region = q["region"];
  if (typeof q["knowledge"] === "string" && q["knowledge"])
    filter.knowledge = q["knowledge"];
  if (typeof q["archetype"] === "string" && q["archetype"])
    filter.archetype = q["archetype"];
  if (q["reviewStatus"] === "approved" || q["reviewStatus"] === "pending" || q["reviewStatus"] === "all")
    filter.reviewStatus = q["reviewStatus"];
  if (q["type"] === "选择" || q["type"] === "填空" || q["type"] === "解答")
    filter.type = q["type"];
  if (typeof q["q"] === "string" && q["q"]) filter.q = q["q"];
  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(String(q["limit"] ?? "20"), 10) || 20),
  );
  const offset = Math.max(
    0,
    Number.parseInt(String(q["offset"] ?? "0"), 10) || 0,
  );
  // 当 sort=views 时按访问数倒序;为避免穿越分页,先取全量过滤结果再排序、再切片。
  const sortByViews = q["sort"] === "views";
  // 把"已设别名"也带回列表,方便前端在题库卡片上挂一个醒目的别名小标签;
  // 老师扫一眼就知道哪些题已经有了易记短链。
  const decorate = (p: BankProblem) => {
    const alias = getAlias(p.id);
    return {
      ...p,
      views: getViews(p.id),
      alias: alias ?? null,
      aliasViews: alias ? getShortLinkViews(alias) : null,
    };
  };
  if (sortByViews) {
    const all = listProblems(filter, Number.MAX_SAFE_INTEGER, 0);
    const itemsWithViews = all.items.map(decorate);
    itemsWithViews.sort(
      (a, b) => (b.views ?? 0) - (a.views ?? 0) || a.id.localeCompare(b.id),
    );
    res.json({
      total: all.total,
      items: itemsWithViews.slice(offset, offset + limit),
    });
    return;
  }
  const raw = listProblems(filter, limit, offset);
  res.json({
    total: raw.total,
    items: raw.items.map(decorate),
  });
});

router.post("/bank/short-link", (req, res) => {
  const body = (req.body ?? {}) as { id?: unknown };
  const id = typeof body.id === "string" ? body.id.trim() : "";
  if (!id) {
    res.status(400).json({ error: "bad_request", message: "id 必填" });
    return;
  }
  // user-* 是客户端本地题库的 id（拍照入库等），不在服务端持久化，
  // 给它发短链会让接收者点开后看不到题。直接拒绝并提示前端。
  if (id.startsWith("user-")) {
    res.status(400).json({
      error: "local_only_id",
      message: "本地题（user- 前缀）暂不支持生成分享短链",
    });
    return;
  }
  if (!getProblem(id)) {
    res.status(404).json({ error: "not_found", message: "题目不存在" });
    return;
  }
  const code = getOrCreateShortCode(id);
  const alias = getAlias(id);
  res.json({
    code,
    path: `/s/${code}`,
    alias: alias ?? null,
    aliasPath: alias ? `/s/${alias}` : null,
    aliasViews: alias ? getShortLinkViews(alias) : null,
    codeViews: getShortLinkViews(code),
  });
});

// 与 POST /bank/short-link 保持一致的"本地题不可生成短链"语义,而不是含糊的 404。
function rejectIfLocalOrMissing(
  id: string,
  res: import("express").Response,
): boolean {
  if (!id) {
    res.status(400).json({ error: "bad_request", message: "id 必填" });
    return true;
  }
  if (id.startsWith("user-")) {
    res.status(400).json({
      error: "local_only_id",
      message: "本地题(user- 前缀)暂不支持生成分享短链",
    });
    return true;
  }
  if (!getProblem(id)) {
    res.status(404).json({ error: "not_found", message: "题目不存在" });
    return true;
  }
  return false;
}

router.get("/bank/short-link/:id", (req, res) => {
  const id = req.params.id;
  if (rejectIfLocalOrMissing(id, res)) return;
  const code = getOrCreateShortCode(id);
  const alias = getAlias(id);
  res.json({
    code,
    path: `/s/${code}`,
    alias: alias ?? null,
    aliasPath: alias ? `/s/${alias}` : null,
    aliasViews: alias ? getShortLinkViews(alias) : null,
    codeViews: getShortLinkViews(code),
  });
});

const ALIAS_ERROR_MESSAGES: Record<string, string> = {
  too_short: "别名至少 3 个字符",
  too_long: "别名最多 30 个字符",
  invalid_format:
    "别名只能包含小写英数和短横线,且不能以短横线开头/结尾或连续短横线",
  conflict: "该别名已被占用,请换一个",
};

// 给老师推荐 2-3 个易记别名候选。仅返回服务端已校验"可用"的别名,
// 老师点一下就能填到输入框,免去自己想短语 + 反复试名字被占的麻烦。
router.get("/bank/short-link/:id/alias-suggestions", (req, res) => {
  const id = req.params.id;
  if (rejectIfLocalOrMissing(id, res)) return;
  // rejectIfLocalOrMissing 已经保证题目一定存在,这里 getProblem 不会返回 undefined。
  const problem = getProblem(id)!;
  const suggestions = suggestAliasesForProblem(problem, 3);
  res.json({ id, suggestions });
});

router.put("/bank/short-link/:id/alias", (req, res) => {
  const id = req.params.id;
  if (rejectIfLocalOrMissing(id, res)) return;
  const body = (req.body ?? {}) as { alias?: unknown };
  if (typeof body.alias !== "string" || !body.alias.trim()) {
    res.status(400).json({ error: "bad_request", message: "alias 必填" });
    return;
  }
  const result = setAlias(id, body.alias);
  if (!result.ok) {
    const status = result.reason === "conflict" ? 409 : 400;
    res.status(status).json({
      error: result.reason,
      message: ALIAS_ERROR_MESSAGES[result.reason] ?? "别名无效",
    });
    return;
  }
  const code = getOrCreateShortCode(id);
  res.json({
    code,
    path: `/s/${code}`,
    alias: result.alias,
    aliasPath: `/s/${result.alias}`,
    aliasViews: getShortLinkViews(result.alias),
    codeViews: getShortLinkViews(code),
  });
});

router.delete("/bank/short-link/:id/alias", (req, res) => {
  const id = req.params.id;
  if (rejectIfLocalOrMissing(id, res)) return;
  removeAlias(id);
  const code = getOrCreateShortCode(id);
  res.json({
    code,
    path: `/s/${code}`,
    alias: null,
    aliasPath: null,
    aliasViews: null,
    codeViews: getShortLinkViews(code),
  });
});

router.get("/bank/problems/:id", (req, res) => {
  const p = getProblem(req.params.id);
  if (!p) {
    res.status(404).json({ error: "not_found", message: "题目不存在" });
    return;
  }
  res.json({ ...p, views: getViews(p.id) });
});

router.get("/bank/problems/:id/views", (req, res) => {
  res.json({ id: req.params.id, views: getViews(req.params.id) });
});

// 返回最近 N 天每日访问数,用于题目详情页画 sparkline。
// 默认 14 天,最多 60 天;不存任何用户标识,只是按日期聚合后的纯计数。
router.get("/bank/problems/:id/views/timeseries", (req, res) => {
  const id = req.params.id;
  const daysRaw = Number.parseInt(String(req.query["days"] ?? "14"), 10);
  const days = Number.isFinite(daysRaw) ? daysRaw : 14;
  const series = getTimeseries(id, days);
  const total = getViews(id);
  res.json({ id, days: series.length, series, views: total });
});

// 批量返回多道题的最近 N 天每日访问数,用于题库列表页一次性给所有题卡画 sparkline,
// 避免每张卡片各发一次请求。返回的对象 key 为题号;不存在/没有数据的题号会被略过。
router.post("/bank/problems/views/timeseries", (req, res) => {
  const body = (req.body ?? {}) as { ids?: unknown; days?: unknown };
  if (!Array.isArray(body.ids)) {
    res
      .status(400)
      .json({ error: "bad_request", message: "ids 必须是字符串数组" });
    return;
  }
  const daysRaw = Number.parseInt(String(body.days ?? "14"), 10);
  const days = Number.isFinite(daysRaw) ? daysRaw : 14;
  // 给上限,防止恶意请求拉爆服务端
  const ids = body.ids
    .filter((x): x is string => typeof x === "string" && x.length > 0)
    .slice(0, 200);
  const result: Record<
    string,
    { views: number; series: { date: string; count: number }[] }
  > = {};
  for (const id of ids) {
    const total = getViews(id);
    if (total <= 0) continue;
    const series = getTimeseries(id, days);
    // 只在所选窗口内确实有访问的题目才返回 series,这样列表上"近期没人看"的
    // 老题不会画出一条平直的零基线,避免误导老师。
    const recent = series.reduce((s, p) => s + p.count, 0);
    if (recent <= 0) continue;
    result[id] = { views: total, series };
  }
  res.json({ days, items: result });
});

// 由 mobile/web 端在题目详情页加载时调用：去重按天,只统计题号维度,不存任何用户标识。
router.post("/bank/problems/:id/view", (req, res) => {
  const id = req.params.id;
  if (!id || id.startsWith("user-") || !getProblem(id)) {
    res.status(404).json({ error: "not_found", message: "题目不存在" });
    return;
  }
  const views = recordView(id, fingerprintFromReq(req));
  res.json({ id, views });
});

const GENERATE_SYSTEM = `你是一位专精中国中高考真题命制的数学老师。请根据用户给定的 学段(中考/高考)、年份、地区(如 全国卷I、新高考I卷、广州、北京、上海、江苏、浙江、深圳、杭州 等)、考点,生成对应风格的"仿真题"(不是真题原文,但风格、难度、考点高度接近)。
请只输出 JSON 对象 { "problems": [...] },不要 Markdown 代码块。每道题严格匹配以下结构:
{
  "exam": "中考" 或 "高考",
  "year": 年份(数字),
  "region": "地区名",
  "source": "yyyy 地区 学段 仿真",
  "prompt": "题目正文,公式使用 LaTeX,例如 \\\\frac{1}{2}, x^2",
  "difficulty": 0~1 的小数,
  "type": "选择" 或 "填空" 或 "解答",
  "knowledge": ["考点1", "考点2"],
  "options": ["A. ...", ...],   // 仅选择题需要
  "answer": "标准答案",
  "explanation": "详细解析,关键步骤,公式用 LaTeX",
  "teacherNote": "命题意图与易错提醒(1-2 句)",
  "figureSvg": "<svg ...>...</svg>"   // 仅当题目需要图形时(如几何、函数图像、立体几何投影、统计图)
}
要求:
- 默认生成 5 道题,若用户指定题量则按要求(最多 10 题)。
- 若用户指定年份/地区/考点,必须严格匹配,不得偏离。
- 风格要贴合该地区该学段的命题习惯(高考侧重综合,中考侧重基础与应用)。
- 不得复制任何已知真题原文,需重新命制。
- 中文叙述用简体中文,公式只用 LaTeX。
- 几何题/函数图像题/立体几何/统计图 必须给出 figureSvg(SVG 标签内嵌图形)。SVG 要求:
  * 使用 viewBox="0 0 240 180"(宽 240、高 180)以便自适应。
  * 只用基本元素:<line> <circle> <polygon> <polyline> <path> <text> <rect> <g>。
  * 描边 stroke="#444" 或 "#7fb8e8",fill 默认 "none",填充用浅色如 "#e6f1ff"。
  * 顶点用 <text> 标注大写字母 A、B、C、O、P 等,字号 12,fill="#333"。
  * 不要包含 <script>、<style>、外链 href、动画、样式表。
  * 长度严格限制在 1500 字符以内,只输出一个 <svg> 元素。
  * 题目文字中不要再写"如图(略)",直接写"如图所示"或自然引用。
- 不需要图的题目(代数计算、纯文字描述题)不要给 figureSvg 字段。`;

function sanitizeFigureSvg(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const s = raw.trim();
  if (!s.startsWith("<svg") || !s.endsWith("</svg>")) return undefined;
  if (s.length > 4000) return undefined;
  if (/<script|<style|javascript:|on\w+\s*=|xlink:href\s*=\s*["']https?:/i.test(s))
    return undefined;
  return s;
}

type GenerateOpts = {
  exam: Exam;
  year: number;
  region: string;
  knowledge?: string;
  count: number;
  prompt?: string;
};

async function generateBatch(opts: GenerateOpts): Promise<BankProblem[]> {
  const { exam, year, region, knowledge, count } = opts;
  const userPrompt = [
    `学段: ${exam}`,
    `年份: ${year}`,
    `地区: ${region}`,
    knowledge ? `考点: ${knowledge}` : null,
    `题量: ${count} 道`,
    opts.prompt ? `补充要求: ${opts.prompt}` : null,
  ]
    .filter(Boolean)
    .join("\n");
  const completion = await getOpenAI().chat.completions.create({
    model: PRIMARY_MODEL,
    max_completion_tokens: 16384,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: GENERATE_SYSTEM },
      { role: "user", content: userPrompt },
    ],
  });
  const raw = completion.choices[0]?.message?.content ?? "";
  const parsed = extractJson<{ problems?: unknown }>(raw);
  const list = Array.isArray(parsed.problems) ? parsed.problems : [];
  const stamp = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const problems: BankProblem[] = [];
  list.forEach((p, i) => {
    if (!p || typeof p !== "object") return;
    const x = p as Record<string, unknown>;
    const t =
      x["type"] === "填空" || x["type"] === "解答" ? x["type"] : "选择";
    const yr = typeof x["year"] === "number" ? (x["year"] as number) : year;
    const ex = x["exam"] === "中考" || x["exam"] === "高考" ? x["exam"] : exam;
    const rg =
      typeof x["region"] === "string" && x["region"]
        ? (x["region"] as string)
        : region;
    const promptText =
      typeof x["prompt"] === "string" ? (x["prompt"] as string) : "";
    if (!promptText) return;
    problems.push({
      id: `bank-gen-${stamp}-${i}`,
      exam: ex as Exam,
      year: yr,
      region: rg,
      source:
        typeof x["source"] === "string"
          ? (x["source"] as string)
          : `${yr} ${rg} ${ex} 仿真`,
      prompt: promptText,
      difficulty:
        typeof x["difficulty"] === "number"
          ? Math.max(0, Math.min(1, x["difficulty"] as number))
          : 0.6,
      type: t as BankProblem["type"],
      knowledge: (() => {
        const fromAi = Array.isArray(x["knowledge"])
          ? (x["knowledge"] as unknown[]).filter(
              (k): k is string => typeof k === "string",
            )
          : [];
        if (knowledge && !fromAi.some((k) => k === knowledge)) {
          return [knowledge, ...fromAi];
        }
        return fromAi.length > 0 ? fromAi : knowledge ? [knowledge] : [];
      })(),
      options:
        t === "选择" && Array.isArray(x["options"])
          ? (x["options"] as unknown[]).filter(
              (o): o is string => typeof o === "string",
            )
          : undefined,
      answer: typeof x["answer"] === "string" ? (x["answer"] as string) : "",
      explanation:
        typeof x["explanation"] === "string"
          ? (x["explanation"] as string)
          : "",
      teacherNote:
        typeof x["teacherNote"] === "string"
          ? (x["teacherNote"] as string)
          : "",
      figureSvg: sanitizeFigureSvg(x["figureSvg"]),
    });
  });
  return addProblems(problems);
}

const bulkState: {
  running: boolean;
  startedAt: number;
  finishedAt: number | null;
  total: number;
  done: number;
  added: number;
  failed: number;
  lastError: string | null;
} = {
  running: false,
  startedAt: 0,
  finishedAt: null,
  total: 0,
  done: 0,
  added: 0,
  failed: 0,
  lastError: null,
};

async function runBulk(jobs: GenerateOpts[], concurrency: number): Promise<void> {
  bulkState.running = true;
  bulkState.startedAt = Date.now();
  bulkState.finishedAt = null;
  bulkState.total = jobs.length;
  bulkState.done = 0;
  bulkState.added = 0;
  bulkState.failed = 0;
  bulkState.lastError = null;
  const queue = [...jobs];
  const worker = async () => {
    while (queue.length > 0) {
      const job = queue.shift();
      if (!job) break;
      try {
        const added = await generateBatch(job);
        bulkState.added += added.length;
      } catch (err) {
        bulkState.failed += 1;
        bulkState.lastError = err instanceof Error ? err.message : String(err);
        logger.warn({ err, job }, "bulk generate batch failed");
      } finally {
        bulkState.done += 1;
      }
    }
  };
  await Promise.all(
    Array.from({ length: Math.max(1, concurrency) }, () => worker()),
  );
  bulkState.running = false;
  bulkState.finishedAt = Date.now();
  logger.info(
    {
      total: bulkState.total,
      added: bulkState.added,
      failed: bulkState.failed,
      seconds: ((bulkState.finishedAt - bulkState.startedAt) / 1000).toFixed(1),
    },
    "bulk generate finished",
  );
}

router.get("/bank/bulk-status", (_req, res) => {
  res.json({
    ...bulkState,
    bankTotal: getMeta().total,
  });
});

router.post("/bank/bulk-generate", (req, res) => {
  if (bulkState.running) {
    res.status(409).json({
      error: "already_running",
      message: "已有批量任务在执行,请稍后",
      status: bulkState,
    });
    return;
  }
  const body = req.body as {
    jobs?: unknown;
    concurrency?: number;
  };
  if (!Array.isArray(body.jobs) || body.jobs.length === 0) {
    res
      .status(400)
      .json({ error: "bad_request", message: "jobs 必须是非空数组" });
    return;
  }
  const jobs: GenerateOpts[] = [];
  for (const j of body.jobs) {
    if (!j || typeof j !== "object") continue;
    const x = j as Record<string, unknown>;
    const exam = x["exam"] === "中考" || x["exam"] === "高考" ? x["exam"] : null;
    if (!exam) continue;
    const year =
      typeof x["year"] === "number" && x["year"] >= 2010 && x["year"] <= 2030
        ? (x["year"] as number)
        : new Date().getFullYear();
    const region =
      typeof x["region"] === "string" && x["region"]
        ? (x["region"] as string)
        : exam === "高考"
          ? "全国卷I"
          : "广州";
    const knowledge =
      typeof x["knowledge"] === "string" && x["knowledge"]
        ? (x["knowledge"] as string)
        : undefined;
    const count = Math.max(
      1,
      Math.min(10, typeof x["count"] === "number" ? (x["count"] as number) : 5),
    );
    const prompt =
      typeof x["prompt"] === "string" ? (x["prompt"] as string) : undefined;
    jobs.push({ exam: exam as Exam, year, region, knowledge, count, prompt });
  }
  if (jobs.length === 0) {
    res
      .status(400)
      .json({ error: "bad_request", message: "没有合法的 job" });
    return;
  }
  const concurrency = Math.max(
    1,
    Math.min(8, typeof body.concurrency === "number" ? body.concurrency : 4),
  );
  // Fire-and-forget; client polls /bank/bulk-status
  void runBulk(jobs, concurrency);
  res.json({
    started: true,
    planned: jobs.length,
    concurrency,
  });
});

router.post("/bank/generate", async (req, res) => {
  const body = req.body as {
    exam?: Exam;
    year?: number;
    region?: string;
    knowledge?: string;
    count?: number;
    prompt?: string;
  };
  const exam = body.exam === "中考" || body.exam === "高考" ? body.exam : null;
  if (!exam) {
    res.status(400).json({
      error: "bad_request",
      message: "请指定 exam: 中考 或 高考",
    });
    return;
  }
  const year =
    typeof body.year === "number" && body.year >= 2010 && body.year <= 2030
      ? body.year
      : new Date().getFullYear();
  const region = body.region?.trim() || (exam === "高考" ? "全国卷I" : "广州");
  const knowledge = body.knowledge?.trim();
  const count = Math.max(1, Math.min(10, body.count ?? 5));

  try {
    const added = await generateBatch({
      exam,
      year,
      region,
      knowledge,
      count,
      prompt: body.prompt,
    });
    res.json({ added, total: getMeta().total });
    return;
  } catch (err) {
    logger.error({ err }, "bank generate failed");
    const { status, body: errBody } = describeError(err);
    res.status(status).json(errBody);
    return;
  }
});


export default router;
