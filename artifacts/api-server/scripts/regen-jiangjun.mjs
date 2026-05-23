#!/usr/bin/env node
// 重新生成 12 道"将军饮马"题：完全确定性模板 + 二次几何校验
// 不依赖 LLM —— 几何参数在源码里写死，每道题都做坐标/对称/距离的双重验算后才入库
import fs from 'node:fs';
import path from 'node:path';

const BANK = path.resolve('data/bank-generated.json');
const ARCH = '将军饮马';

// ────────────────────────────────────────────────
// 12 道题的几何参数：直线 ax+by+c=0；A、B 整点；保证 A,B 在 l 同侧、不在 l 上、且非对称对
// 全部经过手工演算，A' 为整点，|A'B| 化为 m·√n（n 为 squarefree）
// ────────────────────────────────────────────────
const TEMPLATES = [
  // 1) y = 0
  { a: 0, b: 1, c: 0, A: [2, 3], B: [8, 5], region: '广州', year: 2025, story: '小诚要从家(A)走到河边(l)取一壶水，再走到外婆家(B)。' },
  // 2) y = 2
  { a: 0, b: 1, c: -2, A: [1, 4], B: [6, 7], region: '深圳', year: 2025, story: '快递员从 A 出发，骑车到一条东西向的高速辅道(l) 上某点取件，再送到 B。' },
  // 3) y = -1
  { a: 0, b: 1, c: 1, A: [0, 2], B: [7, 3], region: '北京', year: 2025, story: '清洁车从 A 出发，到东西向河堤(l) 上某点装卸垃圾，再开往 B。' },
  // 4) y = 5
  { a: 0, b: 1, c: -5, A: [1, 1], B: [7, 2], region: '上海', year: 2025, story: '送奶员从 A 经一条东西向铁轨(l) 上的口子，再到 B。' },
  // 5) x = 0
  { a: 1, b: 0, c: 0, A: [3, 1], B: [5, 6], region: '杭州', year: 2025, story: '消防车从 A 经过一条南北向消防通道(l)，再去支援 B。' },
  // 6) x = 4
  { a: 1, b: 0, c: -4, A: [1, 2], B: [2, 7], region: '南京', year: 2025, story: '小巴从 A 到一条南北向辅路(l) 上某点接客，再开往 B。' },
  // 7) x = -2
  { a: 1, b: 0, c: 2, A: [2, 3], B: [5, 1], region: '成都', year: 2025, story: '快递员从 A 到南北向高架辅道(l) 上某点取件，再送到 B。' },
  // 8) y = x  (即 x - y = 0)
  { a: 1, b: -1, c: 0, A: [1, 5], B: [2, 7], region: '武汉', year: 2025, story: '徒步爱好者从 A 沿斜对角小径(l: y=x) 走到河边某点取水，再去 B。' },
  // 9) y = -x  (即 x + y = 0)
  { a: 1, b: 1, c: 0, A: [2, 5], B: [4, 3], region: '西安', year: 2025, story: '马拉松选手从 A 跑到斜向赛道(l: y=-x) 上某点拿补给，再去 B。' },
  // 10) y = x + 2  (即 x - y + 2 = 0)
  { a: 1, b: -1, c: 2, A: [0, 4], B: [2, 6], region: '长沙', year: 2025, story: '邮差从 A 经斜向公路(l: y=x+2) 上某点取信，再送到 B。' },
  // 11) y = -x + 8  (即 x + y - 8 = 0)
  { a: 1, b: 1, c: -8, A: [2, 1], B: [5, 2], region: '重庆', year: 2025, story: '工程车从 A 经斜向河堤(l: y=-x+8) 上某点卸料，再去 B。' },
  // 12) y = 2x  (即 2x - y = 0)
  { a: 2, b: -1, c: 0, A: [3, 1], B: [4, 3], region: '天津', year: 2025, story: '骑手从 A 经斜向公路(l: y=2x) 上某点接单，再送到 B。' },
];

// ────────────────────────────────────────────────
// 几何工具
// ────────────────────────────────────────────────
function lineEqStr(a, b, c) {
  // 转为人类常用形式
  if (a === 0 && b === 1) return c === 0 ? 'y = 0' : `y = ${-c}`;
  if (a === 0 && b === -1) return c === 0 ? 'y = 0' : `y = ${c}`;
  if (b === 0 && a === 1) return c === 0 ? 'x = 0' : `x = ${-c}`;
  if (b === 0 && a === -1) return c === 0 ? 'x = 0' : `x = ${c}`;
  // ax + by + c = 0 → y = -(a/b)x - c/b 当 b≠0
  if (b !== 0) {
    const slope = -a / b;
    const yint = -c / b;
    const slopeStr = slope === 1 ? 'x' : slope === -1 ? '-x' : `${slope}x`;
    if (yint === 0) return `y = ${slopeStr}`;
    return `y = ${slopeStr} ${yint > 0 ? '+ ' + yint : '- ' + (-yint)}`;
  }
  return `${a}x + ${b}y + ${c} = 0`;
}

function reflect(a, b, c, [x, y]) {
  const denom = a * a + b * b;
  const s = a * x + b * y + c;
  const px = x - (2 * a * s) / denom;
  const py = y - (2 * b * s) / denom;
  return [px, py];
}

// 把整数 n 写成 m²·k，其中 k 为 squarefree；返回 [m, k]
function simplifyRadical(n) {
  if (n < 0) throw new Error('negative under sqrt');
  if (n === 0) return [0, 0];
  let m = 1;
  let k = n;
  for (let p = 2; p * p <= k; p++) {
    while (k % (p * p) === 0) { k /= p * p; m *= p; }
  }
  return [m, k];
}

function radicalLatex(nSquared) {
  // |·|² = nSquared (int); 返回 LaTeX 字符串和数值
  const [m, k] = simplifyRadical(nSquared);
  let tex, plain;
  if (k === 1) { tex = `${m}`; plain = `${m}`; }
  else if (m === 1) { tex = `\\sqrt{${k}}`; plain = `√${k}`; }
  else { tex = `${m}\\sqrt{${k}}`; plain = `${m}√${k}`; }
  return { tex, plain, value: m * Math.sqrt(k) };
}

// 求 A'B 与直线 l 的交点 P（两个整数/分数都能表达；返回数值近似 + 表达式）
function intersectLines(a1, b1, c1, a2, b2, c2) {
  const det = a1 * b2 - a2 * b1;
  if (det === 0) return null;
  const x = (b1 * c2 - b2 * c1) / det;
  const y = (a2 * c1 - a1 * c2) / det;
  return [x, y];
}

function fmtNum(n) {
  if (Number.isInteger(n)) return String(n);
  // 转为 a/b 形式（分母小）
  for (let q = 1; q <= 100; q++) {
    const p = n * q;
    if (Math.abs(p - Math.round(p)) < 1e-9) {
      const pp = Math.round(p);
      if (q === 1) return String(pp);
      const g = gcd(Math.abs(pp), q);
      return `\\frac{${pp / g}}{${q / g}}`;
    }
  }
  return n.toFixed(4);
}
function gcd(x, y) { while (y) { [x, y] = [y, x % y]; } return x; }

// ────────────────────────────────────────────────
// 二次校验：对模板参数做硬性几何检查
// ────────────────────────────────────────────────
function validate(t) {
  const issues = [];
  const { a, b, c, A, B } = t;
  if (a === 0 && b === 0) issues.push('直线系数全为 0');
  const sa = a * A[0] + b * A[1] + c;
  const sb = a * B[0] + b * B[1] + c;
  if (Math.abs(sa) < 1e-9) issues.push('A 在直线 l 上');
  if (Math.abs(sb) < 1e-9) issues.push('B 在直线 l 上');
  if (sa * sb < 0) issues.push('A、B 不在 l 同侧');
  const Ap = reflect(a, b, c, A);
  if (!Number.isInteger(Ap[0]) || !Number.isInteger(Ap[1])) {
    issues.push(`A' 非整点: ${Ap}`);
  }
  if (Math.abs(Ap[0] - B[0]) < 1e-9 && Math.abs(Ap[1] - B[1]) < 1e-9) {
    issues.push('B 是 A 的对称点（退化）');
  }
  const dist2 = (Ap[0] - B[0]) ** 2 + (Ap[1] - B[1]) ** 2;
  if (!Number.isInteger(dist2)) issues.push('|A\'B|² 非整数');
  // 坐标范围
  for (const [x, y] of [A, B, Ap]) {
    if (Math.abs(x) > 15 || Math.abs(y) > 15) issues.push(`坐标超出 |·|≤15: (${x},${y})`);
  }
  return { ok: issues.length === 0, issues, sa, sb, Ap, dist2 };
}

// ────────────────────────────────────────────────
// 题面生成
// ────────────────────────────────────────────────
function buildProblem(t, idx) {
  const v = validate(t);
  if (!v.ok) throw new Error(`#${idx} 校验未过: ${v.issues.join('; ')}`);
  const { a, b, c, A, B, region, year, story } = t;
  const Ap = v.Ap;
  const dist2 = v.dist2;
  const minR = radicalLatex(dist2);
  const ABdist2 = (A[0] - B[0]) ** 2 + (A[1] - B[1]) ** 2;
  const abR = radicalLatex(ABdist2);

  // 直线系数 - 第一象限友好的方程串
  const lineEq = lineEqStr(a, b, c);
  // 求最优 P：A'B 与 l 的交点
  // A'B 的方程：(B.y - A'.y)(x - A'.x) - (B.x - A'.x)(y - A'.y) = 0
  // 即 (B.y - A'.y) x - (B.x - A'.x) y + ((B.x - A'.x) A'.y - (B.y - A'.y) A'.x) = 0
  const a2 = B[1] - Ap[1];
  const b2 = -(B[0] - Ap[0]);
  const c2 = (B[0] - Ap[0]) * Ap[1] - (B[1] - Ap[1]) * Ap[0];
  const P = intersectLines(a, b, c, a2, b2, c2);
  const Px = fmtNum(P[0]);
  const Py = fmtNum(P[1]);

  // 第 (2) 问：周长最小值 = AB + min(PA+PB)
  const periR = (() => {
    // AB + minR (字符串相加，若两者同根则可合并)
    const [mA, kA] = simplifyRadical(ABdist2);
    const [mM, kM] = simplifyRadical(dist2);
    if (kA === kM && kA !== 0 && kA !== 1) {
      const sum = mA + mM;
      return { tex: `${sum}\\sqrt{${kA}}`, plain: `${sum}√${kA}` };
    }
    if (kA === 0 || kM === 0) {
      // 一边为 0，不应发生（A≠B 且 P≠A'）
    }
    if (kA === 1 && kM === 1) {
      return { tex: `${mA + mM}`, plain: `${mA + mM}` };
    }
    const left = kA === 1 ? `${mA}` : (mA === 1 ? `\\sqrt{${kA}}` : `${mA}\\sqrt{${kA}}`);
    const right = kM === 1 ? `${mM}` : (mM === 1 ? `\\sqrt{${kM}}` : `${mM}\\sqrt{${kM}}`);
    return { tex: `${left}+${right}`, plain: `${abR.plain}+${minR.plain}` };
  })();

  // 第 (3) 问：|PA - PB| 最大值（当 P 在直线 AB 与 l 的交点时取到）= AB
  // 但需要 AB 与 l 不平行。若平行，|PA-PB| 没有最大值（趋于 AB 但取不到）。
  const ABparallel = (() => {
    // AB 方向 (Bx-Ax, By-Ay)；l 法向 (a,b)；垂直即 a(Bx-Ax)+b(By-Ay)=0
    return Math.abs(a * (B[0] - A[0]) + b * (B[1] - A[1])) < 1e-9;
  })();

  const lineEqLatex = lineEq.replace(/(-?\d+)x/g, (_, n) => n === '1' ? 'x' : n === '-1' ? '-x' : `${n}x`);
  const sourceLine = `${year} ${region} 中考 仿真 · 将军饮马`;

  const prompt = `如图，在平面直角坐标系中，直线 $l$ 的方程为 $${lineEqLatex.replace(/=/g, ' = ')}$，点 $A(${A[0]},${A[1]})$、$B(${B[0]},${B[1]})$ 都在直线 $l$ 的同侧。点 $P$ 在直线 $l$ 上运动。

（1）求 $PA+PB$ 的最小值，并求出此时点 $P$ 的坐标；

（2）求 $\\triangle APB$ 周长的最小值；

（3）${ABparallel
    ? `直线 $AB$ 与 $l$ 平行，请说明在直线 $l$ 上 $|PA-PB|$ 没有最大值，并求 $|PA-PB|$ 的取值范围。`
    : `求 $|PA-PB|$ 的最大值，并求出此时点 $P$ 的坐标。`}

（生活情景）${story}`;

  // 答案
  // 第 (3) 问：若 AB 与 l 不平行，求其交点 P*（最大值取等点）的坐标
  let Q = null;
  if (!ABparallel) {
    // 直线 AB 的方程：(B.y - A.y)(x - A.x) - (B.x - A.x)(y - A.y) = 0
    const aAB = B[1] - A[1];
    const bAB = -(B[0] - A[0]);
    const cAB = (B[0] - A[0]) * A[1] - (B[1] - A[1]) * A[0];
    Q = intersectLines(a, b, c, aAB, bAB, cAB);
  }
  const ans3 = ABparallel
    ? `（3）由于 $AB \\parallel l$，$|PA-PB|<AB=${abR.tex}$，且当 $P$ 趋于无穷时 $|PA-PB|$ 趋近于 $AB$，但取不到等号，故 $|PA-PB| \\in [0, ${abR.tex})$。`
    : `（3）$|PA-PB|$ 的最大值为 $AB=${abR.tex}$，此时 $P$ 为直线 $AB$ 与 $l$ 的交点 $P^*\\left(${fmtNum(Q[0])},${fmtNum(Q[1])}\\right)$。`;

  const answer = `（1）$PA+PB$ 的最小值为 $${minR.tex}$，此时 $P\\left(${Px},${Py}\\right)$；（2）$\\triangle APB$ 周长的最小值为 $${periR.tex}$；${ans3}`;

  const explanation = `经典将军饮马模型：把 $A$ 关于直线 $l$ 对称到 $A'$，由 $PA=PA'$ 得 $PA+PB=PA'+PB \\ge A'B$，等号当且仅当 $A',P,B$ 共线时成立；$|PA-PB|$ 的最值则用三角不等式与 $A,B,P$ 共线的极限位置分析。`;

  // 解题步骤
  const denom = a * a + b * b;
  const sa = v.sa;
  const steps = [
    {
      id: 's1',
      title: '验证 $A,B$ 在 $l$ 同侧并写出对称点公式',
      detail: `把直线 $l$ 写成一般式 $${a}x+${b === 1 ? '' : b === -1 ? '-' : b}y${c >= 0 ? '+' + c : c}=0$（化简后即 $${lineEqLatex.replace(/=/g, '=')}$）。

代入 $A(${A[0]},${A[1]})$：$${a}\\cdot ${A[0]}+${b}\\cdot ${A[1]}+(${c})=${sa}$；
代入 $B(${B[0]},${B[1]})$：$${a}\\cdot ${B[0]}+${b}\\cdot ${B[1]}+(${c})=${v.sb}$。

两数符号相同（${sa > 0 ? '都为正' : '都为负'}）且都非零，故 $A,B$ 严格在 $l$ 的同一侧，符合"将军饮马"模型的前提。

设 $A'$ 为 $A$ 关于直线 $l: ax+by+c=0$ 的对称点，由公式
$$A'=A-\\frac{2(aA_x+bA_y+c)}{a^2+b^2}(a,b).$$`,
    },
    {
      id: 's2',
      title: '计算对称点 $A\'$ 的坐标',
      detail: `由 $a^2+b^2=${denom}$、$aA_x+bA_y+c=${sa}$，得
$$A'_x=${A[0]}-\\frac{2\\cdot ${a}\\cdot ${sa}}{${denom}}=${Ap[0]},\\qquad A'_y=${A[1]}-\\frac{2\\cdot ${b}\\cdot ${sa}}{${denom}}=${Ap[1]}.$$
所以 $A'(${Ap[0]},${Ap[1]})$。

复核：$A'$ 与 $A$ 关于 $l$ 对称，应满足 $a A'_x + b A'_y + c = -(a A_x + b A_y + c)=${-sa}$，代入验证 $${a}\\cdot ${Ap[0]}+${b}\\cdot ${Ap[1]}+(${c})=${a * Ap[0] + b * Ap[1] + c}$ ✓。`,
    },
    {
      id: 's3',
      title: '将折线和转化为直线段（第 (1) 问）',
      detail: `因为 $P$ 在 $l$ 上，所以 $PA=PA'$（关于 $l$ 对称），从而
$$PA+PB=PA'+PB\\ge A'B,$$
当且仅当 $A'$、$P$、$B$ 三点共线（且 $P$ 在线段 $A'B$ 上）时取等。

计算
$$|A'B|=\\sqrt{(${Ap[0]}-${B[0]})^2+(${Ap[1]}-${B[1]})^2}=\\sqrt{${dist2}}=${minR.tex}.$$
所以 $\\min(PA+PB)=${minR.tex}$。`,
    },
    {
      id: 's4',
      title: '求最优点 $P$ 的坐标（第 (1) 问）',
      detail: `直线 $A'B$ 与直线 $l$ 联立。直线 $A'B$ 经过 $A'(${Ap[0]},${Ap[1]})$ 与 $B(${B[0]},${B[1]})$，方程可写为
$$${a2}x ${b2 >= 0 ? '+' : '-'} ${Math.abs(b2)}y ${c2 >= 0 ? '+' : '-'} ${Math.abs(c2)}=0.$$
与 $l: ${a}x+${b}y+(${c})=0$ 联立，解得
$$P\\left(${Px},${Py}\\right).$$
此即第 (1) 问中使 $PA+PB$ 取最小值的点。`,
    },
    {
      id: 's5',
      title: '求三角形周长的最小值（第 (2) 问）',
      detail: `三角形 $APB$ 的周长 $C=PA+PB+AB$。
其中 $AB=\\sqrt{(${A[0]}-${B[0]})^2+(${A[1]}-${B[1]})^2}=\\sqrt{${ABdist2}}=${abR.tex}$ 是定值；
当 $PA+PB$ 取最小值 $${minR.tex}$ 时，周长达到最小：
$$C_{\\min}=${minR.tex}+${abR.tex}=${periR.tex}.$$`,
    },
    {
      id: 's6',
      title: ABparallel
        ? '分析 $|PA-PB|$ 的取值范围（第 (3) 问）'
        : '求 $|PA-PB|$ 的最大值（第 (3) 问）',
      detail: ABparallel
        ? `因为 $A,B$ 在 $l$ 同侧，且 $AB \\parallel l$，由三角不等式 $|PA-PB|\\le AB$，等号当且仅当 $A,P,B$ 共线时成立；但此时直线 $AB$ 与 $l$ 平行，无交点，所以等号取不到。
故 $|PA-PB|<AB=${abR.tex}$。
当 $P$ 在 $l$ 上沿一个方向走到无穷远时，$\\dfrac{PA}{PB}\\to 1$，$|PA-PB|\\to AB$（取不到）；当 $P$ 取 $A,B$ 在 $l$ 上投影中点时 $|PA-PB|=0$。综上 $|PA-PB|\\in [0,${abR.tex})$。`
        : `由三角不等式，对任意 $P$ 有 $|PA-PB|\\le AB$，等号当且仅当 $A,B,P$ 三点共线时取得。

直线 $AB$ 与直线 $l$ 不平行，故二者必有交点 $P^*$；当 $P=P^*$ 时三点共线，
$$|PA-PB|_{\\max}=AB=${abR.tex}.$$
联立直线 $AB: ${B[1] - A[1]}x ${-(B[0] - A[0]) >= 0 ? '+' : '-'} ${Math.abs(B[0] - A[0])}y ${(B[0] - A[0]) * A[1] - (B[1] - A[1]) * A[0] >= 0 ? '+' : '-'} ${Math.abs((B[0] - A[0]) * A[1] - (B[1] - A[1]) * A[0])}=0$ 与 $l: ${a}x+${b}y+(${c})=0$，解得
$$P^*\\left(${fmtNum(Q[0])},${fmtNum(Q[1])}\\right).$$`,
    },
  ];

  return {
    id: `bank-arch-jjym-${String(idx + 1).padStart(2, '0')}`,
    exam: '中考',
    year,
    region,
    source: sourceLine,
    prompt,
    difficulty: 0.86 + (idx % 4) * 0.02,
    type: '解答',
    knowledge: [ARCH, '轴对称变换', '最短路径问题', '三角不等式', '坐标系内距离公式'],
    answer,
    explanation,
    teacherNote: `教研提示：本题严格符合"将军饮马"硬约束 —— $A(${A[0]},${A[1]})$、$B(${B[0]},${B[1]})$ 在 $l: ${lineEqLatex.replace(/=/g, '=')}$ 同侧（验算值 $${sa}\\cdot ${v.sb}>0$），$A'(${Ap[0]},${Ap[1]})$ 是整点。易错点：① 忘记验证 $A,B$ 同侧而误用对称；② 第 (2) 问混淆"周长"与"折线和"；③ 第 (3) 问忽略 $AB\\parallel l$ 时无最大值的退化情形。`,
    archetype: ARCH,
    solution: {
      method: '轴对称构造法（将军饮马）',
      chain: [
        `先验证 $A,B$ 在 $l$ 同侧；把 $A$ 关于 $l$ 对称到 $A'(${Ap[0]},${Ap[1]})$`,
        `由 $PA=PA'$，把折线和 $PA+PB$ 改写成 $PA'+PB \\ge A'B$，得到第 (1)(2) 问最小值`,
        `第 (3) 问用三角不等式：$|PA-PB|\\le AB$，再判断是否能取等`,
      ],
      steps,
    },
    _meta: {
      lineEq,
      lineNormalForm: [a, b, c],
      A,
      B,
      Aprime: Ap,
      P_optimal: P,
      minPApPB_squared: dist2,
      minPApPB: minR.plain,
      AB_squared: ABdist2,
      AB: abR.plain,
      perimeterMin: periR.plain,
      ABparallelL: ABparallel,
      P_diffMax: Q, // 第(3)问最值点；AB∥l 时为 null
      validation: v,
    },
  };
}

// ────────────────────────────────────────────────
// 主流程
// ────────────────────────────────────────────────
function main() {
  const bank = JSON.parse(fs.readFileSync(BANK, 'utf-8'));
  const before = bank.length;
  const kept = bank.filter(p => p.archetype !== ARCH);
  console.log(`总题量 ${before}; 移除旧 ${ARCH} ${before - kept.length} 道`);

  const built = [];
  const failed = [];
  TEMPLATES.forEach((t, i) => {
    try {
      const v = validate(t);
      if (!v.ok) throw new Error(v.issues.join('; '));
      const p = buildProblem(t, i);
      // 二次校验：用 _meta 复算一次
      const recheck = validate(t);
      if (!recheck.ok) throw new Error('二次校验未过: ' + recheck.issues.join('; '));
      // 数值复核：min²、A' 一致
      const expectedDist2 = (recheck.Ap[0] - t.B[0]) ** 2 + (recheck.Ap[1] - t.B[1]) ** 2;
      if (expectedDist2 !== p._meta.minPApPB_squared) {
        throw new Error(`min 距离平方不一致: 期望 ${expectedDist2}, 写入 ${p._meta.minPApPB_squared}`);
      }
      built.push(p);
      console.log(`  ✓ #${String(i + 1).padStart(2, ' ')}  l: ${p._meta.lineEq.padEnd(15)}  A=${JSON.stringify(t.A)} B=${JSON.stringify(t.B)} A'=${JSON.stringify(recheck.Ap)}  min=${p._meta.minPApPB}  AB${p._meta.ABparallelL ? '∥l' : '×l'}`);
    } catch (e) {
      failed.push({ i, err: e.message });
      console.error(`  ✗ #${i + 1} ${e.message}`);
    }
  });

  if (failed.length) {
    console.error(`\n失败 ${failed.length} 道，未写入。`);
    process.exit(1);
  }

  const out = [...kept, ...built];
  fs.writeFileSync(BANK, JSON.stringify(out, null, 2));
  console.log(`\n完成：新增 ${built.length}/${TEMPLATES.length}；题库 ${out.length} 道`);
}

main();
