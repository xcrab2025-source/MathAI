// 重写题库 55 道零覆盖题：让 AI 拿原题面 + 知识点 + 原 answer 给一份自洽解答。
// 增量保存：每完成 3 道 flush 一次。
import fs from "node:fs";
import path from "node:path";
import { parse as csvParse } from "csv-parse/sync";
import OpenAI from "openai";

process.on("unhandledRejection", (e) => console.error("[unhandledRejection]", e));
process.on("uncaughtException", (e) => console.error("[uncaughtException]", e));

const ROOT = process.cwd();
const BANK_PATH = path.join(ROOT, "data/bank-generated.json");
const CSV_PATH = path.join(ROOT, "../../.local/bank-consistency-zero.csv");

const baseURL = process.env.AI_INTEGRATIONS_OPENAI_BASE_URL;
const apiKey = process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
if (!baseURL || !apiKey) {
  console.error("missing AI env vars");
  process.exit(1);
}
const openai = new OpenAI({ baseURL, apiKey, timeout: 90_000, maxRetries: 2 });
const MODEL = "gpt-5.4";
const CONCURRENCY = 3;
const FLUSH_EVERY = 3;

const SYSTEM = `你是一位严谨的高中数学老师。学生题库里某道题的 answer 与 explanation 互相矛盾。
请基于题面 + 知识点重新给一份**自洽**解答：
- explanation 必须真正推导出最终的 answer；
- 若原 answer 数学上正确，请沿用并把推导补对；若原 answer 错了，请改成正确答案；
- 同时给出 ProblemSolution (method/chain/steps)；
- 公式 LaTeX、中文简体；steps 3-6 步、chain 2-4 条；
只输出 JSON：
{
  "answer": "...",
  "explanation": "...",
  "solution": { "method": "...", "chain": ["..."], "steps":[{"id":"s1","title":"...","detail":"..."}] },
  "confidence": 0.0~1.0
}`;

function loadIds() {
  const raw = fs.readFileSync(CSV_PATH, "utf-8");
  const rows = csvParse(raw, { columns: true, skip_empty_lines: true });
  return rows.map((r) => r["题号"]).filter(Boolean);
}

async function fixOne(p) {
  const userMsg = `题面：\n${p.prompt}\n\n知识点：${(p.knowledge ?? []).join("、")}\n\n原 answer（请尽量沿用）：${p.answer}`;
  const completion = await openai.chat.completions.create({
    model: MODEL,
    max_completion_tokens: 8192,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM },
      { role: "user", content: userMsg },
    ],
  });
  const raw = completion.choices[0]?.message?.content ?? "{}";
  const parsed = JSON.parse(raw);
  if (!parsed.answer || !parsed.explanation) {
    throw new Error("AI returned incomplete payload");
  }
  return parsed;
}

async function main() {
  const ids = loadIds();
  console.log(`zero-coverage ids: ${ids.length}`);
  const bank = JSON.parse(fs.readFileSync(BANK_PATH, "utf-8"));
  const byId = new Map(bank.map((p) => [p.id, p]));
  let done = 0;
  let fixed = 0;
  let pending = 0;
  let unflushed = 0;

  function flush() {
    fs.writeFileSync(BANK_PATH, JSON.stringify(bank, null, 2));
    unflushed = 0;
  }

  async function worker(slice) {
    for (const id of slice) {
      const p = byId.get(id);
      if (!p) {
        done++;
        continue;
      }
      // 跳过已经修过且置信度 ≥ 0.55 的
      if (p._rewrittenAt && !p._pendingReview) {
        done++;
        fixed++;
        continue;
      }
      try {
        const out = await fixOne(p);
        p.answer = out.answer;
        p.explanation = out.explanation;
        if (out.solution && Array.isArray(out.solution.steps)) {
          p.solution = out.solution;
        }
        p._rewrittenAt = new Date().toISOString();
        p._rewriteConfidence = out.confidence ?? null;
        if ((out.confidence ?? 0) < 0.55) {
          p._pendingReview = true;
          p._reviewReason = `AI 重写置信度 ${out.confidence}`;
          pending++;
        } else {
          delete p._pendingReview;
          delete p._reviewReason;
          fixed++;
        }
        console.log(`[ok ${++done}/${ids.length}] ${id} conf=${out.confidence}`);
      } catch (err) {
        p._pendingReview = true;
        p._reviewReason = `AI 重写失败：${err.message}`;
        pending++;
        console.error(`[fail ${++done}/${ids.length}] ${id}: ${err.message}`);
      }
      if (++unflushed >= FLUSH_EVERY) flush();
    }
  }

  const buckets = Array.from({ length: CONCURRENCY }, () => []);
  ids.forEach((id, i) => buckets[i % CONCURRENCY].push(id));
  await Promise.allSettled(buckets.map(worker));
  flush();
  console.log(`\nDONE fixed=${fixed} pending=${pending}`);
}

main().catch((e) => {
  console.error("[main]", e);
  process.exit(1);
});
