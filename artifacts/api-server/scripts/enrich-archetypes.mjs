#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import OpenAI from 'openai';

const BANK = path.resolve('data/bank-generated.json');
const MODEL = process.env.PRIMARY_MODEL || 'gpt-5.4';
const CONCURRENCY = 3;

const ARCHETYPES = [
  { name: '将军饮马', target: 12, tip: '直线 l 同侧两点 A,B；在 l 上找 P 使 PA+PB 最小（对称转化），含变式：周长最小、PA-PB 最大、两定点夹角等' },
  { name: '胡不归', target: 6, tip: 'PA + k·PB 形式（0<k<1）；通过作 sinθ=k 的辅助直线把 k·PB 转为垂线段，再用三点共线' },
  { name: '阿氏圆', target: 6, tip: 'PA + k·PB（PB 为定圆上动点，k 为相似比）；通过相似找替代点 A′，使 k·PB = PA′' },
  { name: '费马点', target: 5, tip: '到三角形三顶点距离之和最小；旋转 60° 把三段折线拉直成一段' },
  { name: '隐圆', target: 8, tip: '动点轨迹是圆（定弦定角/定长/中点弦/直径所对圆周角=90°），找到隐圆后求最值' },
  { name: '手拉手', target: 6, tip: '共顶点等腰三角形（含等边、等腰直角），导出旋转全等/相似，证线段相等或求角' },
  { name: '一线三等角', target: 8, tip: '一条直线上三个相等的角（K 字模型/三垂直），导出两侧三角形相似' },
  { name: '十字架模型', target: 5, tip: '正方形/矩形内两条互相垂直的线段，导出全等并求长度比' },
  { name: '半角模型', target: 6, tip: '正方形或等腰直角三角形顶角的一半绕顶点旋转，截取相等线段后旋转拼接证全等' },
  { name: '倍长中线', target: 4, tip: '中线倍长造平行四边形/全等，把分散条件集中' },
  { name: '截长补短', target: 4, tip: '证一段=另两段之和（差），通过截取或延长造全等' },
  { name: '母子相似', target: 5, tip: '直角三角形斜边上的高分出两个相似三角形（射影定理 h²=mn 等）' },
  { name: '三垂直模型', target: 5, tip: '一条线上三个直角，导出两个直角三角形全等，常用于坐标系内造正方形' },
  { name: '新定义题', target: 8, tip: '题目自定义新概念（如"友好点""调和数列""完美三角形"），考查理解+迁移应用' },
  { name: '方案设计题', target: 5, tip: '生活情境中给出多个方案，比较费用/方案最优；含分类讨论与不等式' },
];

const SYSTEM = `你是中国初中数学教研专家，专门设计中考压轴题。
请按指定的"经典模型"出一道高质量原创题（非抄袭真题），适合八年级末或九年级使用。
要求：
1. 题面清晰、条件齐备、问号明确，可分小问 (1)(2)(3)。
2. 必须是该模型的典型应用，能体现模型的核心思想。
3. 答案严谨、化简到最简。
4. 解答步骤 4-6 步，每步给出标题与详细推理（含必要等式/作辅助线说明）。
5. 难度对应中考压轴位置（diff 取 0.85~0.95，数值越大越难）。
返回严格 JSON：
{
  "prompt": "题面 LaTeX 用 $ $ 包裹",
  "answer": "最终答案，简洁",
  "explanation": "1-2 句点睛之笔",
  "solution": {
    "method": "方法名",
    "chain": "解题思路链 60-120 字",
    "steps": [{"id":1,"title":"...","detail":"..."}, ...]
  },
  "teacherNote": "教研提示：模型核心 + 易错点",
  "knowledge": ["知识点1","知识点2","..."],
  "difficulty": 0.88,
  "region": "城市名",
  "year": 2024
}`;

function uid() { return 'bank-arch-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6); }

const oa = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  timeout: 90000,
});

async function genOne(arch, idx) {
  const region = ['广州','深圳','北京','上海','杭州','南京','成都','武汉','西安','长沙'][idx % 10];
  const user = `请按"${arch.name}"模型出第 ${idx + 1} 题。
模型说明：${arch.tip}
要求与之前生成的同模型题在条件、数值、考查角度上有明显区别。
出题区域(仿真)：${region}。`;
  const resp = await oa.chat.completions.create({
    model: MODEL,
    max_completion_tokens: 4096,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: SYSTEM },
      { role: 'user', content: user },
    ],
  });
  const raw = resp.choices[0].message.content;
  const obj = JSON.parse(raw);
  return {
    id: uid(),
    exam: '中考',
    year: obj.year || 2024,
    region: obj.region || region,
    source: `${obj.year || 2024} ${obj.region || region} 中考 仿真 · ${arch.name}`,
    prompt: obj.prompt,
    difficulty: typeof obj.difficulty === 'number' ? obj.difficulty : 0.88,
    type: '解答',
    knowledge: Array.isArray(obj.knowledge) && obj.knowledge.length ? obj.knowledge : [arch.name],
    answer: obj.answer,
    explanation: obj.explanation,
    teacherNote: obj.teacherNote,
    archetype: arch.name,
    solution: obj.solution,
    _generatedAt: new Date().toISOString(),
  };
}

async function pool(items, worker) {
  const results = [];
  let i = 0;
  const lanes = Array.from({ length: CONCURRENCY }, async () => {
    while (i < items.length) {
      const my = i++;
      try {
        const r = await worker(items[my], my);
        results.push(r);
      } catch (e) {
        console.error('  fail', items[my].arch.name, items[my].idx, '-', e.message);
      }
    }
  });
  await Promise.all(lanes);
  return results;
}

async function main() {
  const bank = JSON.parse(fs.readFileSync(BANK, 'utf-8'));
  const existing = {};
  for (const p of bank) {
    if (p.archetype) existing[p.archetype] = (existing[p.archetype] || 0) + 1;
  }
  const tasks = [];
  for (const arch of ARCHETYPES) {
    const have = existing[arch.name] || 0;
    const need = Math.max(0, arch.target - have);
    for (let i = 0; i < need; i++) tasks.push({ arch, idx: have + i });
  }
  console.log('待生成', tasks.length, '题；已存在', existing);
  if (!tasks.length) { console.log('已满'); return; }

  let flushQ = [];
  const flush = () => {
    if (!flushQ.length) return;
    bank.push(...flushQ);
    fs.writeFileSync(BANK, JSON.stringify(bank, null, 2));
    console.log('  flushed', flushQ.length, '题，库总量', bank.length);
    flushQ = [];
  };

  let done = 0;
  await pool(tasks, async (t) => {
    const p = await genOne(t.arch, t.idx);
    done++;
    flushQ.push(p);
    console.log(`[${done}/${tasks.length}] ${t.arch.name} → ${p.region} diff=${p.difficulty}`);
    if (flushQ.length >= 3) flush();
    return p;
  });
  flush();
  console.log('DONE', done);
}

process.on('unhandledRejection', (e) => { console.error('unhandled', e); process.exit(1); });
main().catch((e) => { console.error('fatal', e); process.exit(1); });
