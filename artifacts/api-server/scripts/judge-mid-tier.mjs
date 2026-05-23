// 复审中段题（覆盖率 26-75%）：让 AI 判断 explanation 是否真的解出 prompt。
// 增量保存：每完成 5 道就 flush 到 bank-generated.json，防止崩溃丢进度。
import fs from "node:fs";
import path from "node:path";
import OpenAI from "openai";

process.on("unhandledRejection", (e) => {
  console.error("[unhandledRejection]", e);
});
process.on("uncaughtException", (e) => {
  console.error("[uncaughtException]", e);
});

const ROOT = process.cwd();
const BANK_PATH = path.join(ROOT, "data/bank-generated.json");
const REPORT_PATH = path.join(ROOT, "../../.local/bank-consistency-report.json");

const baseURL = process.env.AI_INTEGRATIONS_OPENAI_BASE_URL;
const apiKey = process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
if (!baseURL || !apiKey) {
  console.error("missing AI env vars");
  process.exit(1);
}
const openai = new OpenAI({ baseURL, apiKey, timeout: 60_000, maxRetries: 2 });
const MODEL = "gpt-5.4";
const CONCURRENCY = 2;
const FLUSH_EVERY = 1;

const SYSTEM = `你是一位严谨的高中数学老师，负责审核题库一致性。
学生会给你一道题（题面 prompt + 标注的 answer + 教师写的 explanation）。
请判断：explanation 中的推导，是否最终真的得到了 answer 所说的结果（即两者数学上一致）。
- "consistent": explanation 推导和 answer 完全一致
- "inconsistent": explanation 没得到 answer / 推到一半结论不一致
- "uncertain": 数学复杂度高，看不出来
只输出 JSON：
{ "verdict": "consistent"|"inconsistent"|"uncertain", "reason": "一句话理由" }`;

async function judgeOne(p) {
  const userMsg = `题面：\n${p.prompt}\n\nanswer：${p.answer}\n\nexplanation：${(p.explanation ?? "").slice(0, 4000)}`;
  const completion = await openai.chat.completions.create({
    model: MODEL,
    max_completion_tokens: 600,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM },
      { role: "user", content: userMsg },
    ],
  });
  const raw = completion.choices[0]?.message?.content ?? "{}";
  return JSON.parse(raw);
}

async function main() {
  const report = JSON.parse(fs.readFileSync(REPORT_PATH, "utf-8"));
  const targets = report.items.filter(
    (it) => it.coverage_pct >= 26 && it.coverage_pct <= 75,
  );
  console.log(`mid-tier targets: ${targets.length}`);

  const bank = JSON.parse(fs.readFileSync(BANK_PATH, "utf-8"));
  const byId = new Map(bank.map((p) => [p.id, p]));
  const counts = { consistent: 0, inconsistent: 0, uncertain: 0, error: 0 };
  let done = 0;
  let unflushed = 0;

  function flush() {
    fs.writeFileSync(BANK_PATH, JSON.stringify(bank, null, 2));
    unflushed = 0;
  }

  async function worker(slice) {
    for (const it of slice) {
      const p = byId.get(it.id);
      if (!p) {
        done++;
        continue;
      }
      // 跳过已经判过的
      if (p._aiJudge) {
        done++;
        counts[p._aiJudge.verdict] = (counts[p._aiJudge.verdict] ?? 0) + 1;
        continue;
      }
      try {
        const verdict = await judgeOne(p);
        const v = verdict.verdict ?? "uncertain";
        p._aiJudge = {
          verdict: v,
          reason: verdict.reason ?? "",
          coverage_pct: it.coverage_pct,
          judged_at: new Date().toISOString(),
        };
        counts[v] = (counts[v] ?? 0) + 1;
        console.log(`[${++done}/${targets.length}] ${it.id} → ${v}`);
      } catch (err) {
        counts.error++;
        console.error(`[fail ${++done}/${targets.length}] ${it.id}: ${err.message}`);
      }
      if (++unflushed >= FLUSH_EVERY) flush();
    }
  }

  const buckets = Array.from({ length: CONCURRENCY }, () => []);
  targets.forEach((t, i) => buckets[i % CONCURRENCY].push(t));
  await Promise.allSettled(buckets.map(worker));
  flush();
  console.log("\nDONE", counts);
}

main().catch((e) => {
  console.error("[main]", e);
  process.exit(1);
});
