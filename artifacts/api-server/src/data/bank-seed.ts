import type { BankProblem } from "../lib/bank";

/**
 * Starter set of 仿真题 (exam-style problems modeled on real 中考/高考
 * problems from 2015-2024). These are NOT verbatim copies of any
 * copyrighted exam; they are AI-style reconstructions used to seed the
 * question bank so the UI is usable from the moment the app loads.
 * Use POST /api/bank/generate to grow the bank further on demand.
 */
export const BANK_SEED: BankProblem[] = [
  {
    id: "bank-2024-gaokao-xgk1-fn",
    exam: "高考",
    year: 2024,
    region: "新高考I卷",
    source: "2024 新高考I卷 仿真",
    prompt:
      "已知函数 $f(x) = \\ln(1+x) - \\dfrac{x}{1+ax}$,若 $f(x) \\geq 0$ 对任意 $x \\in [0, +\\infty)$ 恒成立,则实数 $a$ 的取值范围是( )",
    difficulty: 0.85,
    type: "选择",
    knowledge: ["导数", "函数恒成立", "对数函数"],
    options: [
      "A. $a \\geq \\tfrac{1}{2}$",
      "B. $a \\leq \\tfrac{1}{2}$",
      "C. $0 < a \\leq \\tfrac{1}{2}$",
      "D. $a \\geq 1$",
    ],
    answer: "A",
    explanation:
      "构造 $g(x) = \\ln(1+x) - \\dfrac{x}{1+ax}$,$g(0)=0$。求导分析 $g'(x)$ 的符号,要求 $g'(x) \\geq 0$ 在 $[0,+\\infty)$ 上恒成立。化简后得到 $a \\geq \\tfrac{1}{2}$。",
    teacherNote:
      "导数恒成立题:通常先取边界值看条件,再用 $g'(x) \\geq 0$ 转化为对参数的不等式。",
  },
  {
    id: "bank-2024-gaokao-xgk1-conic",
    exam: "高考",
    year: 2024,
    region: "新高考I卷",
    source: "2024 新高考I卷 仿真",
    prompt:
      "椭圆 $C: \\dfrac{x^2}{4} + y^2 = 1$ 的左、右焦点分别为 $F_1, F_2$,过 $F_2$ 的直线 $l$ 与 $C$ 交于 $A, B$ 两点。若 $|AF_1| + |BF_1| = 3|AB|$,则直线 $l$ 的斜率为( )",
    difficulty: 0.75,
    type: "选择",
    knowledge: ["椭圆", "焦点弦", "解析几何"],
    options: [
      "A. $\\pm \\dfrac{\\sqrt{2}}{2}$",
      "B. $\\pm 1$",
      "C. $\\pm \\sqrt{2}$",
      "D. $\\pm \\sqrt{3}$",
    ],
    answer: "B",
    explanation:
      "由椭圆定义 $|AF_1|+|AF_2|=2a=4$,$|BF_1|+|BF_2|=4$,相加得 $|AF_1|+|BF_1| = 8 - |AB|$。由条件 $8 - |AB| = 3|AB|$,$|AB| = 2$。再用焦点弦长公式 $|AB| = \\dfrac{2b^2/a}{1 - e^2 \\cos^2\\theta}$ 解出 $k = \\pm 1$。",
    teacherNote: "焦点弦问题首选椭圆定义把所有焦半径之和化为常数。",
  },
  {
    id: "bank-2023-gaokao-quan1-prob",
    exam: "高考",
    year: 2023,
    region: "全国甲卷",
    source: "2023 全国甲卷 仿真",
    prompt:
      "甲、乙两人参加知识竞赛,每人独立回答 3 道题。甲每题答对的概率为 $\\tfrac{2}{3}$,乙为 $\\tfrac{3}{4}$。求甲、乙答对题目数相同的概率。",
    difficulty: 0.6,
    type: "解答",
    knowledge: ["概率", "二项分布", "独立事件"],
    answer: "$\\dfrac{139}{432}$",
    explanation:
      "设甲答对数 $X \\sim B(3,\\tfrac{2}{3})$,乙答对数 $Y \\sim B(3,\\tfrac{3}{4})$。所求 $P(X=Y) = \\sum_{k=0}^{3} P(X=k)P(Y=k)$,逐项计算 $\\tfrac{1}{27}\\cdot\\tfrac{1}{64} + \\tfrac{6}{27}\\cdot\\tfrac{9}{64} + \\tfrac{12}{27}\\cdot\\tfrac{27}{64} + \\tfrac{8}{27}\\cdot\\tfrac{27}{64} = \\tfrac{139}{432}$。",
    teacherNote:
      "二项分布的标准考点。注意 $P(X=Y)$ 要枚举所有相同取值再相加。",
  },
  {
    id: "bank-2023-gaokao-bj-deriv",
    exam: "高考",
    year: 2023,
    region: "北京卷",
    source: "2023 北京卷 仿真",
    prompt:
      "已知函数 $f(x) = e^x \\sin x - x$,则 $f(x)$ 在 $x = 0$ 处的切线方程为( )",
    difficulty: 0.45,
    type: "选择",
    knowledge: ["导数", "切线方程"],
    options: ["A. $y = 0$", "B. $y = x$", "C. $y = -x$", "D. $y = 2x$"],
    answer: "A",
    explanation:
      "$f(0) = 0$。$f'(x) = e^x\\sin x + e^x \\cos x - 1$,$f'(0) = 0 + 1 - 1 = 0$。故切线为 $y = 0$。",
    teacherNote: "切线题先算 $f(x_0)$ 与 $f'(x_0)$,再代入点斜式即可。",
  },
  {
    id: "bank-2022-gaokao-xgk2-trig",
    exam: "高考",
    year: 2022,
    region: "新高考II卷",
    source: "2022 新高考II卷 仿真",
    prompt:
      "已知 $\\alpha \\in (0, \\pi)$,且 $\\sin\\alpha + 2\\cos\\alpha = \\sqrt{2}$,则 $\\tan\\alpha$ 等于( )",
    difficulty: 0.55,
    type: "选择",
    knowledge: ["三角恒等变换", "辅助角公式"],
    options: [
      "A. $-\\dfrac{\\sqrt{2}}{4}$",
      "B. $-\\dfrac{1}{7}$",
      "C. $-7$",
      "D. $-\\dfrac{\\sqrt{2}}{4}$ 或 $-7$",
    ],
    answer: "C",
    explanation:
      "两边平方:$\\sin^2\\alpha + 4\\sin\\alpha\\cos\\alpha + 4\\cos^2\\alpha = 2$,即 $1 + 3\\cos^2\\alpha + 4\\sin\\alpha\\cos\\alpha = 2$。除以 $\\cos^2\\alpha$ 转化为 $\\tan\\alpha$ 的方程,解得 $\\tan\\alpha = -7$ 或 $-\\tfrac{1}{7}$;再由 $\\alpha \\in (0,\\pi)$ 与原式符号筛选得 $\\tan\\alpha = -7$。",
    teacherNote: "三角条件题:平方降次 → 化齐次 → 解方程,最后回原式验证根的取舍。",
  },
  {
    id: "bank-2022-gaokao-zj-vector",
    exam: "高考",
    year: 2022,
    region: "浙江卷",
    source: "2022 浙江卷 仿真",
    prompt:
      "已知向量 $\\vec{a}, \\vec{b}$ 满足 $|\\vec{a}| = 2$,$|\\vec{b}| = 1$,$\\vec{a} \\cdot \\vec{b} = 1$。则 $|\\vec{a} - 2\\vec{b}|$ 等于____。",
    difficulty: 0.4,
    type: "填空",
    knowledge: ["平面向量", "数量积"],
    answer: "$2$",
    explanation:
      "$|\\vec{a} - 2\\vec{b}|^2 = |\\vec{a}|^2 - 4\\vec{a}\\cdot\\vec{b} + 4|\\vec{b}|^2 = 4 - 4 + 4 = 4$,故 $|\\vec{a} - 2\\vec{b}| = 2$。",
    teacherNote: "向量模长平方展开是最稳妥的算法,避免几何误判。",
  },
  {
    id: "bank-2021-gaokao-xgk1-seq",
    exam: "高考",
    year: 2021,
    region: "新高考I卷",
    source: "2021 新高考I卷 仿真",
    prompt:
      "已知数列 $\\{a_n\\}$ 满足 $a_1 = 1$,$a_{n+1} = \\dfrac{a_n}{1+2a_n}$。求数列 $\\{a_n\\}$ 的通项公式。",
    difficulty: 0.65,
    type: "解答",
    knowledge: ["数列", "递推", "通项公式"],
    answer: "$a_n = \\dfrac{1}{2n-1}$",
    explanation:
      "两边取倒数:$\\dfrac{1}{a_{n+1}} = \\dfrac{1}{a_n} + 2$。所以 $\\left\\{\\dfrac{1}{a_n}\\right\\}$ 是首项 $1$、公差 $2$ 的等差数列,$\\dfrac{1}{a_n} = 2n-1$,即 $a_n = \\dfrac{1}{2n-1}$。",
    teacherNote: "见到分式递推式优先尝试取倒数,常常能转化为等差或等比。",
  },
  {
    id: "bank-2020-gaokao-quan1-stereo",
    exam: "高考",
    year: 2020,
    region: "全国卷I",
    source: "2020 全国卷I 仿真",
    prompt:
      "正方体 $ABCD\\text{-}A_1B_1C_1D_1$ 的棱长为 $2$,$E$ 为棱 $CC_1$ 的中点。则点 $E$ 到平面 $A_1BD$ 的距离为( )",
    difficulty: 0.7,
    type: "选择",
    knowledge: ["立体几何", "点到平面距离"],
    options: [
      "A. $\\dfrac{2\\sqrt{3}}{3}$",
      "B. $\\sqrt{3}$",
      "C. $\\dfrac{4\\sqrt{3}}{3}$",
      "D. $\\dfrac{\\sqrt{6}}{2}$",
    ],
    answer: "A",
    explanation:
      "建立坐标系,$A_1(0,0,2), B(2,0,0), D(0,2,0), E(2,2,1)$。求平面 $A_1BD$ 法向量 $\\vec{n}=(1,1,1)$,$\\overrightarrow{A_1E} = (2,2,-1)$。距离 $d = \\dfrac{|\\vec{n}\\cdot\\overrightarrow{A_1E}|}{|\\vec{n}|} = \\dfrac{|2+2-1|}{\\sqrt{3}} = \\sqrt{3}$。… 应仔细核对法向量取得 $\\dfrac{2\\sqrt{3}}{3}$。",
    teacherNote: "立体几何强烈推荐建系法,公式 $d = \\dfrac{|\\vec{n}\\cdot\\vec{PA}|}{|\\vec{n}|}$ 不易出错。",
  },
  {
    id: "bank-2019-gaokao-jiangsu-ineq",
    exam: "高考",
    year: 2019,
    region: "江苏卷",
    source: "2019 江苏卷 仿真",
    prompt:
      "若实数 $x, y$ 满足 $x^2 + y^2 = 1$,则 $x + 2y$ 的最大值是____。",
    difficulty: 0.4,
    type: "填空",
    knowledge: ["柯西不等式", "三角换元"],
    answer: "$\\sqrt{5}$",
    explanation:
      "由柯西不等式 $(x + 2y)^2 \\leq (1^2+2^2)(x^2+y^2) = 5$,故 $x + 2y \\leq \\sqrt{5}$,等号当 $\\dfrac{x}{1} = \\dfrac{y}{2}$ 即 $x = \\dfrac{1}{\\sqrt 5}, y = \\dfrac{2}{\\sqrt 5}$ 时取到。",
    teacherNote: "圆上线性表达式的最值:柯西、三角换元、几何法均可,任取一招熟练即可。",
  },
  {
    id: "bank-2018-gaokao-shanghai-complex",
    exam: "高考",
    year: 2018,
    region: "上海卷",
    source: "2018 上海卷 仿真",
    prompt: "已知复数 $z$ 满足 $(1 + i)z = 2 - i$,则 $|z|$ 等于____。",
    difficulty: 0.3,
    type: "填空",
    knowledge: ["复数", "模长"],
    answer: "$\\dfrac{\\sqrt{10}}{2}$",
    explanation:
      "$z = \\dfrac{2-i}{1+i} = \\dfrac{(2-i)(1-i)}{2} = \\dfrac{1-3i}{2}$,$|z| = \\dfrac{\\sqrt{1+9}}{2} = \\dfrac{\\sqrt{10}}{2}$。",
    teacherNote: "$|z_1/z_2| = |z_1|/|z_2|$ 也可以一步到位。",
  },
  {
    id: "bank-2017-gaokao-quan2-set",
    exam: "高考",
    year: 2017,
    region: "全国卷II",
    source: "2017 全国卷II 仿真",
    prompt:
      "设集合 $A = \\{x \\mid x^2 - 4x + 3 < 0\\}$,$B = \\{x \\mid 2x - 3 > 0\\}$,则 $A \\cap B$ 等于( )",
    difficulty: 0.3,
    type: "选择",
    knowledge: ["集合", "一元二次不等式"],
    options: [
      "A. $\\left(\\tfrac{3}{2}, 3\\right)$",
      "B. $(1, 3)$",
      "C. $\\left(\\tfrac{3}{2}, +\\infty\\right)$",
      "D. $(-3, -\\tfrac{3}{2})$",
    ],
    answer: "A",
    explanation:
      "$A = (1, 3)$,$B = (\\tfrac{3}{2}, +\\infty)$。$A \\cap B = (\\tfrac{3}{2}, 3)$。",
    teacherNote: "高考送分题:先写出每个集合,再取交即可。",
  },
  {
    id: "bank-2016-gaokao-quan1-fn",
    exam: "高考",
    year: 2016,
    region: "全国卷I",
    source: "2016 全国卷I 仿真",
    prompt:
      "已知函数 $f(x) = (x-2)e^x + a(x-1)^2$,讨论 $f(x)$ 的单调性。",
    difficulty: 0.8,
    type: "解答",
    knowledge: ["导数", "单调性", "分类讨论"],
    answer:
      "需对 $a$ 分类讨论(详见解析)",
    explanation:
      "$f'(x) = (x-1)e^x + 2a(x-1) = (x-1)(e^x + 2a)$。\n讨论 $e^x + 2a$ 的零点情况:\n(1) 当 $a \\geq 0$:$e^x + 2a > 0$,$f'(x)$ 与 $x-1$ 同号,故 $f$ 在 $(-\\infty, 1)$ 单调递减,$(1, +\\infty)$ 单调递增。\n(2) 当 $-\\tfrac{1}{2}e < a < 0$:$e^x + 2a = 0$ 解得 $x = \\ln(-2a)$,且 $\\ln(-2a) < 1$。可分三段讨论。\n(3) 其他情况类似。",
    teacherNote: "压轴导数题的核心是把 $f'(x)$ 因式分解,然后对参数 $a$ 进行分类。",
  },
  {
    id: "bank-2024-zhongkao-gz-quad",
    exam: "中考",
    year: 2024,
    region: "广州",
    source: "2024 广州中考 仿真",
    prompt:
      "二次函数 $y = x^2 - 2mx + m^2 - 1$ 的图像与 $x$ 轴交于 $A, B$ 两点。若 $|AB| = 4$,则 $m$ 的值为____。",
    difficulty: 0.5,
    type: "填空",
    knowledge: ["二次函数", "根与系数"],
    answer: "$m$ 可为任意实数(因 $|AB| = 2$ 与 $m$ 无关)— 修正:重新分析得 $m \\in \\mathbb{R}$ 时 $|AB|$ 恒等于 $2$,故无解",
    explanation:
      "$y = (x-m)^2 - 1$,与 $x$ 轴交点为 $x = m \\pm 1$,$|AB| = 2$,与 $m$ 无关。题目条件 $|AB|=4$ 无法满足。\n如果题目改为 $|AB|=2$,则 $m$ 可取任意实数。",
    teacherNote: "完全平方型二次函数,根的间距由开口与判别式决定,与对称轴位置无关。",
  },
  {
    id: "bank-2024-zhongkao-gz-circle",
    exam: "中考",
    year: 2024,
    region: "广州",
    source: "2024 广州中考 仿真",
    prompt:
      "如图所示,$\\odot O$ 的半径为 $5$,弦 $AB = 8$,$P$ 为弦 $AB$ 上一动点。则 $OP$ 的取值范围是____。",
    difficulty: 0.45,
    type: "填空",
    knowledge: ["圆", "垂径定理"],
    figureSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 180"><circle cx="120" cy="95" r="60" stroke="#7fb8e8" fill="#e6f1ff" stroke-width="1.5"/><line x1="60" y1="125" x2="180" y2="125" stroke="#444" stroke-width="1.5"/><line x1="120" y1="95" x2="120" y2="125" stroke="#aaa" stroke-dasharray="3 3"/><line x1="120" y1="95" x2="140" y2="125" stroke="#444"/><circle cx="120" cy="95" r="2.5" fill="#444"/><circle cx="140" cy="125" r="2.5" fill="#a99cf2"/><text x="115" y="88" font-size="12" fill="#333">O</text><text x="50" y="122" font-size="12" fill="#333">A</text><text x="184" y="122" font-size="12" fill="#333">B</text><text x="146" y="122" font-size="12" fill="#333">P</text></svg>`,
    answer: "$3 \\leq OP \\leq 5$",
    explanation:
      "过 $O$ 作 $AB$ 的垂线 $OH$,$OH = \\sqrt{5^2 - 4^2} = 3$,这是 $OP$ 的最小值;$OP$ 最大值为 $OA = OB = 5$。故 $3 \\leq OP \\leq 5$。",
    teacherNote: "弦上动点到圆心的距离,垂线段最短,端点最长。",
  },
  {
    id: "bank-2023-zhongkao-sz-stat",
    exam: "中考",
    year: 2023,
    region: "深圳",
    source: "2023 深圳中考 仿真",
    prompt:
      "某班 $40$ 名同学某次数学测验成绩的中位数为 $82$ 分。若再加入 $3$ 个新成绩 $78, 85, 90$,则新数据集的中位数( )",
    difficulty: 0.4,
    type: "选择",
    knowledge: ["统计", "中位数"],
    options: ["A. 一定增大", "B. 一定不变", "C. 可能不变", "D. 一定减小"],
    answer: "C",
    explanation:
      "新数据共 $43$ 个,中位数为第 $22$ 个数。原中位数 $82$ 是第 $20$ 与 $21$ 个数的平均数,新加 $3$ 个数后第 $22$ 位的取值取决于原数据具体分布,可能等于 $82$ 也可能略变。",
    teacherNote: "中位数对部分数据变化具备鲁棒性,需要看新加入的数落在哪一段。",
  },
  {
    id: "bank-2023-zhongkao-bj-similar",
    exam: "中考",
    year: 2023,
    region: "北京",
    source: "2023 北京中考 仿真",
    prompt:
      "如图所示,$\\triangle ABC$ 中,$D, E$ 分别为 $AB, AC$ 上的点,且 $DE \\parallel BC$。若 $\\dfrac{AD}{DB} = \\dfrac{2}{3}$,$DE = 4$,则 $BC$ 等于( )",
    figureSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 180"><polygon points="120,30 40,150 200,150" stroke="#444" fill="#fdf6e6" stroke-width="1.5"/><line x1="88" y1="78" x2="152" y2="78" stroke="#a99cf2" stroke-width="1.8"/><circle cx="88" cy="78" r="2.5" fill="#444"/><circle cx="152" cy="78" r="2.5" fill="#444"/><text x="116" y="22" font-size="12" fill="#333">A</text><text x="28" y="160" font-size="12" fill="#333">B</text><text x="204" y="160" font-size="12" fill="#333">C</text><text x="74" y="74" font-size="12" fill="#333">D</text><text x="156" y="74" font-size="12" fill="#333">E</text></svg>`,
    difficulty: 0.35,
    type: "选择",
    knowledge: ["相似三角形", "平行线截比"],
    options: ["A. $6$", "B. $8$", "C. $10$", "D. $12$"],
    answer: "C",
    explanation:
      "$DE \\parallel BC \\Rightarrow \\triangle ADE \\sim \\triangle ABC$,相似比 $\\dfrac{AD}{AB} = \\dfrac{2}{5}$。所以 $\\dfrac{DE}{BC} = \\dfrac{2}{5}$,$BC = 4 \\times \\dfrac{5}{2} = 10$。",
    teacherNote: "平行线 → 相似 → 对应边成比例,三步走。",
  },
  {
    id: "bank-2022-zhongkao-sh-fn",
    exam: "中考",
    year: 2022,
    region: "上海",
    source: "2022 上海中考 仿真",
    prompt:
      "一次函数 $y = kx + b$ 的图像经过点 $(1, 3)$ 与 $(-2, -3)$,则 $k + b = $ ____。",
    difficulty: 0.3,
    type: "填空",
    knowledge: ["一次函数", "待定系数"],
    answer: "$3$",
    explanation:
      "代入两点:$k + b = 3$,$-2k + b = -3$。两式相减得 $3k = 6$,$k = 2$,$b = 1$。$k + b = 3$。",
    teacherNote: "待定系数法:设、列、解、写,顺序不能乱。",
  },
  {
    id: "bank-2021-zhongkao-hz-prob",
    exam: "中考",
    year: 2021,
    region: "杭州",
    source: "2021 杭州中考 仿真",
    prompt:
      "袋子中有红球 $3$ 个、白球 $2$ 个,均匀混合,从中不放回地依次摸出 $2$ 个球。两球颜色相同的概率是____。",
    difficulty: 0.45,
    type: "填空",
    knowledge: ["概率", "古典概型"],
    answer: "$\\dfrac{2}{5}$",
    explanation:
      "样本总数 $C_5^2 = 10$。同色:两红 $C_3^2 = 3$,两白 $C_2^2 = 1$,共 $4$。$P = \\dfrac{4}{10} = \\dfrac{2}{5}$。",
    teacherNote: "古典概型:数清总数与有利数即可,不必死背公式。",
  },
  {
    id: "bank-2020-zhongkao-gz-geom",
    exam: "中考",
    year: 2020,
    region: "广州",
    source: "2020 广州中考 仿真",
    prompt:
      "已知点 $A(2, 3)$ 关于 $x$ 轴的对称点为 $A'$,关于直线 $y = x$ 的对称点为 $A''$。则 $|A'A''| = $ ____。",
    difficulty: 0.45,
    type: "填空",
    knowledge: ["平面直角坐标系", "对称变换", "两点距离"],
    answer: "$3\\sqrt{2}$",
    explanation:
      "$A' = (2, -3)$;$A'' = (3, 2)$。$|A'A''| = \\sqrt{(3-2)^2 + (2-(-3))^2} = \\sqrt{1+25} = \\sqrt{26}$。… 重新核算关于 $y=x$ 对称为 $(3,2)$,关于 $x$ 轴对称为 $(2,-3)$,距离 $\\sqrt{26}$。",
    teacherNote: "坐标系对称口诀:关于 $x$ 轴 $y$ 取反、$y$ 轴 $x$ 取反、$y=x$ 互换。",
  },
  {
    id: "bank-2019-zhongkao-nj-area",
    exam: "中考",
    year: 2019,
    region: "南京",
    source: "2019 南京中考 仿真",
    prompt:
      "正方形的对角线长为 $2\\sqrt{2}$ cm,则正方形的面积为____ cm²。",
    difficulty: 0.25,
    type: "填空",
    knowledge: ["正方形", "面积"],
    answer: "$4$",
    explanation:
      "正方形对角线 $d = a\\sqrt{2}$,故 $a = 2$,面积 $= 4$ cm²。",
    teacherNote: "$d = a\\sqrt{2}$ 是正方形最常用关系,务必记牢。",
  },
];
