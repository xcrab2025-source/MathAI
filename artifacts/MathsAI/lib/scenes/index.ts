/**
 * 故事模式动画模板：把经典模型的解题思路融进一个小漫画场景。
 * 命中条件：题目有 `archetype` 字段，且该题没有自带 animation。
 *
 * 设计原则：
 * 1. 模板用通用坐标，不依赖具体题目的数字 → 一条模板服务一个模型的所有题。
 * 2. t 参数语义统一在 [0,1]：0=出场介绍，0.25/0.5/0.75=关键步骤，1=结束。
 * 3. 只用现有 schema 里的 primitives（emoji / wave / rect / segment / point / label /
 *    polygon / angleArc / lengthLabel）+ computed (paramOnPath / reflect / intersect)。
 */
import type { FigureAnimation } from "@/data/types";

/** 将军饮马：将军 A 带马到河边 P 喝水，再到营帐 B，求最短路径。 */
function jiangjunYinma(): FigureAnimation {
  return {
    viewBox: { w: 14, h: 8 },
    param: {
      name: "t",
      min: 0,
      max: 1,
      default: 0,
      label: "马的行进进度",
    },
    points: {
      A: [2, 6],
      B: [12, 5],
      L0: [0, 2.5],
      L1: [14, 2.5],
      // 草地/水域背景的对角点
      GRASS_TL: [0, 8],
      GRASS_BR: [14, 2.5],
      WATER_TL: [0, 2.5],
      WATER_BR: [14, 0],
    },
    computed: {
      // A 关于河面的对称点
      Aref: { kind: "reflect", src: "A", over: ["L0", "L1"] },
      // 最优饮马点：A'B 与河面的交点
      P: {
        kind: "intersect",
        line1: ["Aref", "B"],
        line2: ["L0", "L1"],
      },
      // 马沿 A → P → B 走
      HORSE: { kind: "paramOnPath", path: ["A", "P", "B"] },
    },
    render: [
      // 背景：草地 + 水域
      { kind: "rect", from: "GRASS_TL", to: "GRASS_BR", fill: "rgba(180,220,140,0.35)" },
      { kind: "rect", from: "WATER_TL", to: "WATER_BR", fill: "rgba(135,206,235,0.35)" },
      // 河面波浪
      { kind: "wave", from: "L0", to: "L1", amplitude: 0.18, waves: 14, color: "#3b82f6", width: 2 },
      // 几何构造（始终显示，hint 高亮）
      { kind: "segment", from: "A", to: "Aref", dashed: true, stroke: "#94a3b8" },
      { kind: "segment", from: "Aref", to: "B", dashed: true, stroke: "#f59e0b" },
      { kind: "segment", from: "A", to: "P", stroke: "#16a34a", width: 2 },
      { kind: "segment", from: "P", to: "B", stroke: "#16a34a", width: 2 },
      // 关键点
      { kind: "point", at: "A", color: "#0f172a" },
      { kind: "point", at: "B", color: "#0f172a" },
      { kind: "point", at: "P", color: "#dc2626", r: 4 },
      { kind: "point", at: "Aref", color: "#94a3b8" },
      // emoji 装饰
      { kind: "emoji", at: "A", text: "🤴", size: 22, dy: -22 },
      { kind: "emoji", at: "B", text: "⛺", size: 26, dy: -22 },
      { kind: "emoji", at: "HORSE", text: "🐎", size: 22, dy: -22 },
      { kind: "emoji", at: "Aref", text: "🪞", size: 16, dy: -16 },
      // 标签
      { kind: "label", at: "A", text: "A 出发", dx: -28, dy: 4 },
      { kind: "label", at: "B", text: "B 营帐", dx: 8, dy: 4 },
      { kind: "label", at: "P", text: "P 饮马", dx: -8, dy: 22 },
      { kind: "label", at: "Aref", text: "A′ 镜像", dx: -36, dy: 4 },
      // 长度
      { kind: "lengthLabel", from: "Aref", to: "B", prefix: "A′B = 最短 ", color: "#f59e0b", dy: -8 },
    ],
    hints: [
      {
        whenT: 0,
        tolerance: 0.05,
        message: "将军 A 要到营帐 B，途中得带马在河边喝口水。怎么走最近？",
      },
      {
        whenT: 0.25,
        tolerance: 0.08,
        message: "把 A 关于河面对称到 A′（虚线）。对河面上任何点 P，AP = A′P。",
        highlight: ["A", "Aref"],
      },
      {
        whenT: 0.5,
        tolerance: 0.08,
        message: "在 P 点喝水！连 A′B 与河的交点就是最优 P，这时 AP+PB = A′B 是直线最短。",
        highlight: ["Aref", "B", "P"],
      },
      {
        whenT: 0.85,
        tolerance: 0.1,
        message: "继续从 P 走到营帐 B，走过的总长就是 A′B。",
        highlight: ["P", "B"],
      },
      {
        whenT: 1,
        tolerance: 0.05,
        message: "到营！记住套路：定点 + 河 + 定点 → 一次对称，化折为直。",
      },
    ],
  };
}

/** 费马点：三个村子要建一座共用的电信塔，到三村距离之和最小。 */
function feimadian(): FigureAnimation {
  return {
    viewBox: { w: 12, h: 10 },
    param: {
      name: "t",
      min: 0,
      max: 1,
      default: 0,
      label: "建塔位置探索",
    },
    points: {
      A: [2, 2],
      B: [10, 2],
      C: [6, 8.5],
      // 费马点：当三角形三个角都 < 120° 时，到三顶点距离之和最小的点
      // 此点对三边张角都 = 120°。这里直接用近似坐标（演示用）。
      F: [6, 4.2],
      BG_TL: [0, 10],
      BG_BR: [12, 0],
    },
    computed: {
      // 塔从中心 F 慢慢"长"出来：用 paramOnPath 模拟"探索 → 落定 F"
      EXPLORE: { kind: "paramOnPath", path: ["A", "C", "B", "F"] },
    },
    render: [
      { kind: "rect", from: "BG_TL", to: "BG_BR", fill: "rgba(254,243,199,0.35)" },
      // 三角形
      { kind: "polygon", points: ["A", "B", "C"], fill: "rgba(167,139,250,0.10)", stroke: "#7c3aed" },
      // 三村到费马点的连线
      { kind: "segment", from: "A", to: "F", stroke: "#16a34a", width: 1.8 },
      { kind: "segment", from: "B", to: "F", stroke: "#16a34a", width: 1.8 },
      { kind: "segment", from: "C", to: "F", stroke: "#16a34a", width: 1.8 },
      // 三个 120° 角
      { kind: "angleArc", at: "F", from: "A", to: "B", r: 18, label: "120°", color: "#dc2626" },
      { kind: "angleArc", at: "F", from: "B", to: "C", r: 18, label: "120°", color: "#dc2626" },
      { kind: "angleArc", at: "F", from: "C", to: "A", r: 18, label: "120°", color: "#dc2626" },
      // 顶点
      { kind: "point", at: "A", color: "#0f172a" },
      { kind: "point", at: "B", color: "#0f172a" },
      { kind: "point", at: "C", color: "#0f172a" },
      { kind: "point", at: "F", color: "#dc2626", r: 4 },
      // emoji
      { kind: "emoji", at: "A", text: "🏘️", size: 24, dy: -22 },
      { kind: "emoji", at: "B", text: "🏘️", size: 24, dy: -22 },
      { kind: "emoji", at: "C", text: "🏘️", size: 24, dy: -22 },
      { kind: "emoji", at: "F", text: "📡", size: 22, dy: -22 },
      { kind: "emoji", at: "EXPLORE", text: "🚧", size: 18, dy: -18 },
      // 标签
      { kind: "label", at: "A", text: "村 A", dx: -22, dy: 4 },
      { kind: "label", at: "B", text: "村 B", dx: 8, dy: 4 },
      { kind: "label", at: "C", text: "村 C", dx: -8, dy: -22 },
      { kind: "label", at: "F", text: "费马点 F", dx: 8, dy: 4 },
      { kind: "lengthLabel", from: "A", to: "F", prefix: "AF=", color: "#16a34a", dy: -4 },
      { kind: "lengthLabel", from: "B", to: "F", prefix: "BF=", color: "#16a34a", dy: -4 },
      { kind: "lengthLabel", from: "C", to: "F", prefix: "CF=", color: "#16a34a", dy: 12 },
    ],
    hints: [
      {
        whenT: 0,
        tolerance: 0.05,
        message: "三个村子要共用一座电信塔，怎么选址让 AF+BF+CF 最小？",
      },
      {
        whenT: 0.4,
        tolerance: 0.1,
        message: "先把塔放在某个村是不行的——总有更好的位置。",
        highlight: ["A", "B", "C"],
      },
      {
        whenT: 0.7,
        tolerance: 0.1,
        message: "技巧：把任一边外侧作等边三角形，连对顶点 → 三线交于费马点 F。",
        highlight: ["F"],
      },
      {
        whenT: 1,
        tolerance: 0.05,
        message: "费马点 F 有特征：对三边张角都是 120°。AF+BF+CF 即最小总距。",
        highlight: ["F"],
      },
    ],
  };
}

/** 阿氏圆：海上灯塔 A 与 B，求满足 PA/PB = 常数 k 的船 P 的轨迹。 */
function axiyuan(): FigureAnimation {
  // 取 A=(2,5)、B=(8,5)、AB=6，k=PA/PB=2。
  // 内分点 M：AM:MB=2 → AM=4，M=(6,5)
  // 外分点 N：AN:NB=2 且 N 在 B 一侧延长线上 → t=1，N=(14,5)
  // 阿氏圆圆心 O = MN 中点 = (10,5)，半径 = 4
  // 8 边形采样：14∠0°, 12.83∠45°, 10∠90°(y=9), 7.17∠135°, 6∠180°, 7.17∠225°(y=2.17),
  //            10∠270°(y=1), 12.83∠315°(y=2.17)
  // 验证：P0=(14,5) → PA=12, PB=6, 比 2 ✓；P2=(10,9) → PA=√80,PB=√20,比 2 ✓
  return {
    viewBox: { w: 16, h: 10 },
    param: {
      name: "t",
      min: 0,
      max: 1,
      default: 0,
      label: "船 P 的位置",
    },
    points: {
      A: [2, 5],
      B: [8, 5],
      M: [6, 5],
      N: [14, 5],
      O: [10, 5],
      P0: [14, 5],
      P1: [12.83, 7.83],
      P2: [10, 9],
      P3: [7.17, 7.83],
      P4: [6, 5],
      P5: [7.17, 2.17],
      P6: [10, 1],
      P7: [12.83, 2.17],
      SEA_TL: [0, 10],
      SEA_BR: [16, 0],
    },
    computed: {
      // 船沿圆周一圈走
      P: {
        kind: "paramOnPath",
        path: ["P0", "P1", "P2", "P3", "P4", "P5", "P6", "P7", "P0"],
      },
    },
    render: [
      { kind: "rect", from: "SEA_TL", to: "SEA_BR", fill: "rgba(135,206,235,0.25)" },
      // 阿氏圆轨迹（8 边形近似）
      {
        kind: "polygon",
        points: ["P0", "P1", "P2", "P3", "P4", "P5", "P6", "P7"],
        fill: "rgba(220,38,38,0.06)",
        stroke: "#dc2626",
        dashed: true,
      },
      // 两个灯塔与 AB
      { kind: "segment", from: "A", to: "B", stroke: "#0f172a", width: 1.4 },
      // 内/外分点
      { kind: "point", at: "M", color: "#7c3aed", r: 3 },
      { kind: "point", at: "N", color: "#7c3aed", r: 3 },
      // 当前 P 到 A、B 的连线
      { kind: "segment", from: "P", to: "A", stroke: "#16a34a", width: 1.6 },
      { kind: "segment", from: "P", to: "B", stroke: "#f59e0b", width: 1.6 },
      // 顶点 + emoji
      { kind: "point", at: "A", color: "#0f172a" },
      { kind: "point", at: "B", color: "#0f172a" },
      { kind: "point", at: "P", color: "#dc2626", r: 4 },
      { kind: "emoji", at: "A", text: "🗼", size: 22, dy: -20 },
      { kind: "emoji", at: "B", text: "🗼", size: 22, dy: -20 },
      { kind: "emoji", at: "P", text: "⛵", size: 22, dy: -20 },
      { kind: "emoji", at: "O", text: "🎯", size: 16, dy: 18 },
      // 标签
      { kind: "label", at: "A", text: "灯塔 A", dx: -32, dy: 6 },
      { kind: "label", at: "B", text: "灯塔 B", dx: 8, dy: 6 },
      { kind: "label", at: "M", text: "内分 M", dx: -10, dy: 18 },
      { kind: "label", at: "N", text: "外分 N", dx: 8, dy: 18 },
      { kind: "lengthLabel", from: "P", to: "A", prefix: "PA=", color: "#16a34a", dy: -4 },
      { kind: "lengthLabel", from: "P", to: "B", prefix: "PB=", color: "#f59e0b", dy: -4 },
    ],
    hints: [
      {
        whenT: 0,
        tolerance: 0.05,
        message: "海上两座灯塔 A、B。若一艘船 P 始终满足 PA / PB = 2，它会走出什么轨迹？",
      },
      {
        whenT: 0.25,
        tolerance: 0.1,
        message: "拖动 P 试试：无论它在圆上哪一点，PA/PB 都恰好等于 2。",
        highlight: ["P", "A", "B"],
      },
      {
        whenT: 0.6,
        tolerance: 0.1,
        message: "M(AB 内分点, AM:MB=2)、N(延长线外分点, AN:NB=2) 都满足 PA/PB=2 → MN 就是阿氏圆的直径。",
        highlight: ["M", "N"],
      },
      {
        whenT: 1,
        tolerance: 0.05,
        message: "结论：到两定点距离之比为常数 k(≠1) 的轨迹，是一个圆 — 阿波罗尼斯圆。",
      },
    ],
  };
}

/** 隐圆 — 定弦定角：弦 AB 张角不变 → 卫星轨道。 */
function yinyuan(): FigureAnimation {
  // 弦 A=(3,4), B=(11,4), 张角 60° → 圆心在中垂线上, 离 AB 距离 4·tan(30°)·... 选 60° 圆周角 → 圆心角 120°
  // 半径 R = 4 / sin(60°) = 8√3/3 ≈ 4.62; 圆心 O=(7, 4 + √(R²-16)) = (7, 4+√(64/3-16))=(7,4+√(16/3))≈(7, 6.31)
  return {
    viewBox: { w: 14, h: 10 },
    param: { name: "t", min: 0, max: 1, default: 0, label: "卫星 P 的轨道位置" },
    points: {
      A: [3, 4], B: [11, 4], O: [7, 6.31],
      P0: [3, 4], P1: [4.4, 7.5], P2: [7, 8.93], P3: [9.6, 7.5], P4: [11, 4],
      SKY_TL: [0, 10], SKY_BR: [14, 0],
    },
    computed: { P: { kind: "paramOnPath", path: ["P0", "P1", "P2", "P3", "P4"] } },
    render: [
      { kind: "rect", from: "SKY_TL", to: "SKY_BR", fill: "rgba(165,210,255,0.25)" },
      { kind: "polygon", points: ["P0", "P1", "P2", "P3", "P4"], fill: "rgba(220,38,38,0.06)", stroke: "#dc2626", dashed: true },
      { kind: "segment", from: "A", to: "B", stroke: "#0f172a", width: 1.6 },
      { kind: "segment", from: "P", to: "A", stroke: "#16a34a", width: 1.4 },
      { kind: "segment", from: "P", to: "B", stroke: "#f59e0b", width: 1.4 },
      { kind: "angleArc", at: "P", from: "A", to: "B", r: 18, label: "60°", color: "#dc2626" },
      { kind: "point", at: "A", color: "#0f172a" }, { kind: "point", at: "B", color: "#0f172a" },
      { kind: "point", at: "O", color: "#7c3aed", r: 3 }, { kind: "point", at: "P", color: "#dc2626", r: 4 },
      { kind: "emoji", at: "A", text: "📡", size: 22, dy: -20 },
      { kind: "emoji", at: "B", text: "📡", size: 22, dy: -20 },
      { kind: "emoji", at: "P", text: "🛰️", size: 22, dy: -20 },
      { kind: "emoji", at: "O", text: "⊙", size: 18, dy: -16 },
      { kind: "label", at: "A", text: "地面站 A", dx: -42, dy: 6 },
      { kind: "label", at: "B", text: "地面站 B", dx: 8, dy: 6 },
      { kind: "label", at: "O", text: "圆心 O", dx: 10, dy: 4 },
    ],
    hints: [
      { whenT: 0, tolerance: 0.05, message: "卫星 P 始终保持对两个地面站 A、B 的张角 ∠APB = 60°，它的轨迹是什么？" },
      { whenT: 0.3, tolerance: 0.1, message: "拖动 P：无论 P 在哪，∠APB 都恒为 60° —— 由「同弧所对的圆周角相等」决定。", highlight: ["P", "A", "B"] },
      { whenT: 0.6, tolerance: 0.1, message: "把 A、B 当作弦，过 A、B 且让弦对的圆周角 = 60° 的圆周就是 P 的「隐圆」。", highlight: ["O"] },
      { whenT: 1, tolerance: 0.05, message: "套路：题目里出现「定弦 + 定角」，立刻去找隐圆，再用圆中其他性质（直径、切线…）。" },
    ],
  };
}

/** 一线三等角 — 一条直线上三个相等角 → 三段台阶上的等腰三角形相似。 */
function yixiansandengjiao(): FigureAnimation {
  // 直线 y=2 上三点 A=(2,2), C=(7,2), B=(12,2). 同侧 D=(2,5), E=(12,5). △ACD 与 △CBE: ∠DAC=∠ACB=∠CBE=? 这里强行示意；hint 重点是"三角相等→相似"。
  return {
    viewBox: { w: 14, h: 8 },
    param: { name: "t", min: 0, max: 1, default: 0, label: "演示进度" },
    points: {
      A: [2, 2], C: [7, 2], B: [12, 2], D: [2, 5], E: [12, 5],
      L0: [0, 2], L1: [14, 2], BG_TL: [0, 8], BG_BR: [14, 0],
    },
    computed: { WALK: { kind: "paramOnPath", path: ["A", "C", "B"] } },
    render: [
      { kind: "rect", from: "BG_TL", to: "BG_BR", fill: "rgba(254,243,199,0.30)" },
      { kind: "segment", from: "L0", to: "L1", stroke: "#0f172a", width: 1.6 },
      { kind: "polygon", points: ["A", "C", "D"], fill: "rgba(124,58,237,0.10)", stroke: "#7c3aed" },
      { kind: "polygon", points: ["C", "B", "E"], fill: "rgba(22,163,74,0.10)", stroke: "#16a34a" },
      { kind: "segment", from: "D", to: "C", stroke: "#7c3aed" },
      { kind: "segment", from: "C", to: "E", stroke: "#16a34a" },
      { kind: "angleArc", at: "A", from: "C", to: "D", r: 16, label: "α", color: "#dc2626" },
      { kind: "angleArc", at: "C", from: "D", to: "E", r: 16, label: "α", color: "#dc2626" },
      { kind: "angleArc", at: "B", from: "E", to: "A", r: 16, label: "α", color: "#dc2626" },
      { kind: "point", at: "A", color: "#0f172a" }, { kind: "point", at: "B", color: "#0f172a" },
      { kind: "point", at: "C", color: "#dc2626", r: 4 },
      { kind: "point", at: "D", color: "#7c3aed" }, { kind: "point", at: "E", color: "#16a34a" },
      { kind: "emoji", at: "WALK", text: "🚶", size: 20, dy: -18 },
      { kind: "label", at: "A", text: "A", dx: -10, dy: -4 },
      { kind: "label", at: "C", text: "C 共点", dx: -8, dy: -8 },
      { kind: "label", at: "B", text: "B", dx: 8, dy: -4 },
      { kind: "label", at: "D", text: "D", dx: -10, dy: 0 },
      { kind: "label", at: "E", text: "E", dx: 8, dy: 0 },
    ],
    hints: [
      { whenT: 0, tolerance: 0.05, message: "一条直线上有三点 A, C, B。线上方分别有点 D、E，三个角 ∠A=∠DCE=∠B=α 都相等。" },
      { whenT: 0.4, tolerance: 0.1, message: "看 △ACD 和 △CBE：∠A=∠B=α；又 ∠ACD+α+∠ECB=180°（一条直线），∠CBE+α+∠ECB=180°，所以 ∠ACD=∠CBE。", highlight: ["A", "C", "B"] },
      { whenT: 0.75, tolerance: 0.1, message: "两组角相等 → △ACD ∼ △CBE（AA 相似），由此 AD/CE = AC/CB，写比例式即可解题。", highlight: ["D", "E"] },
      { whenT: 1, tolerance: 0.05, message: "口诀：「一线三等角，必有相似在线」。常配合 K 字形、等腰梯形、正方形折叠等出题。" },
    ],
  };
}

/** 新定义题 — 定义一种新运算 a*b，按定义代入即可。 */
function xindingyi(): FigureAnimation {
  return {
    viewBox: { w: 14, h: 8 },
    param: { name: "t", min: 0, max: 1, default: 0, label: "解题步骤" },
    points: {
      BOARD_TL: [1, 7.2], BOARD_BR: [13, 1.5],
      DEF: [7, 5.8], EX1: [4, 4], EX2: [10, 4], CALC: [7, 2.4],
      TEACHER: [13.2, 4],
    },
    computed: { CHALK: { kind: "paramOnPath", path: ["DEF", "EX1", "EX2", "CALC"] } },
    render: [
      { kind: "rect", from: "BOARD_TL", to: "BOARD_BR", fill: "rgba(20,83,45,0.85)", rounded: 0.3 },
      { kind: "label", at: "DEF", text: "新定义：a ★ b = 2a − b²", color: "#fef9c3", dx: -86, dy: 0 },
      { kind: "label", at: "EX1", text: "(1) 求 3 ★ 2 = ?", color: "#fef9c3", dx: -54, dy: 0 },
      { kind: "label", at: "EX2", text: "(2) 解 x ★ 1 = 5", color: "#fef9c3", dx: -54, dy: 0 },
      { kind: "label", at: "CALC", text: "→ 严格代入定义", color: "#fde68a", dx: -50, dy: 0 },
      { kind: "emoji", at: "TEACHER", text: "👩‍🏫", size: 28, dy: 0 },
      { kind: "emoji", at: "CHALK", text: "✏️", size: 18, dy: -16 },
    ],
    hints: [
      { whenT: 0, tolerance: 0.05, message: "新定义题的关键：题目临时给出一个符号(如 a★b)，把它当作普通运算，按定义一字不漏地代入。" },
      { whenT: 0.35, tolerance: 0.1, message: "例：a★b = 2a−b²。第(1)问求 3★2 → 直接代入：2·3 − 2² = 6−4 = 2。" },
      { whenT: 0.7, tolerance: 0.1, message: "第(2)问求方程 x★1 = 5 → 化为 2x−1²=5，即 2x−1=5，x=3。把「新符号」翻译成你熟悉的方程。" },
      { whenT: 1, tolerance: 0.05, message: "总结：① 抄定义；② 代入数（或字母）；③ 化简成一元方程/不等式/函数；④ 求解、检验。" },
    ],
  };
}

/** 胡不归 — 沙地+公路两段速度不同 → 加权折射。 */
function hubugui(): FigureAnimation {
  // A 在沙地内, l 是道路边缘, B 在道路上(或对侧). PA 沙地速 v1, PB 公路速 v2 (v2>v1).
  // 经典: 转化为求 PA·sinα + PB 的最小值, 通过作 PA 关于某辅助线的"等长平行投影"
  return {
    viewBox: { w: 14, h: 8 },
    param: { name: "t", min: 0, max: 1, default: 0, label: "游子赶路进度" },
    points: {
      A: [2, 6], B: [12, 1], P: [6, 3],
      L0: [0, 3], L1: [14, 3],
      SAND_TL: [0, 8], SAND_BR: [14, 3],
      ROAD_TL: [0, 3], ROAD_BR: [14, 0],
    },
    computed: { WALKER: { kind: "paramOnPath", path: ["A", "P", "B"] } },
    render: [
      { kind: "rect", from: "SAND_TL", to: "SAND_BR", fill: "rgba(254,215,170,0.45)" },
      { kind: "rect", from: "ROAD_TL", to: "ROAD_BR", fill: "rgba(203,213,225,0.55)" },
      { kind: "segment", from: "L0", to: "L1", stroke: "#475569", dashed: true },
      { kind: "segment", from: "A", to: "P", stroke: "#b45309", width: 2 },
      { kind: "segment", from: "P", to: "B", stroke: "#0f766e", width: 2 },
      { kind: "point", at: "A", color: "#0f172a" }, { kind: "point", at: "B", color: "#0f172a" },
      { kind: "point", at: "P", color: "#dc2626", r: 4 },
      { kind: "emoji", at: "A", text: "🏠", size: 24, dy: -22 },
      { kind: "emoji", at: "B", text: "🏯", size: 26, dy: -22 },
      { kind: "emoji", at: "WALKER", text: "🚶", size: 20, dy: -18 },
      { kind: "label", at: "A", text: "家 A（沙地）", dx: -56, dy: 6 },
      { kind: "label", at: "B", text: "镇 B（公路）", dx: 8, dy: 6 },
      { kind: "label", at: "P", text: "P 上路点", dx: -8, dy: 22 },
      { kind: "lengthLabel", from: "A", to: "P", prefix: "沙地 ", color: "#b45309", dy: -6 },
      { kind: "lengthLabel", from: "P", to: "B", prefix: "公路 ", color: "#0f766e", dy: -6 },
    ],
    hints: [
      { whenT: 0, tolerance: 0.05, message: "游子从家 A（沙地）跑到镇 B（公路上），途中要在道路边缘选个上路点 P。沙地慢、公路快，怎么选 P 让总用时最短？" },
      { whenT: 0.35, tolerance: 0.1, message: "总用时 T = PA/v₁ + PB/v₂。由于 v₁<v₂，不能简单「两点之间直线最短」——这是和将军饮马不同的地方。", highlight: ["A", "P", "B"] },
      { whenT: 0.65, tolerance: 0.1, message: "技巧：化掉系数。设 v₁/v₂ = sinα，作过 A 的辅助线与 l 成角 α，把「加权和」PA·(v₂/v₁)+PB 转换成「普通距离」，再用垂线段最短。", highlight: ["A", "P"] },
      { whenT: 1, tolerance: 0.05, message: "套路：「胡不归」= 折射模型，把 (v₁/v₂)·PA 改写为 PA·sinα，再用辅助角 + 垂线段最短。" },
    ],
  };
}

/** 手拉手 — 共顶点等腰三角形旋转 → 全等。 */
function shoulashou(): FigureAnimation {
  // O=(7,4), △OAB 等腰直角(OA=OB=3, ∠AOB=60°): A=(7-3, 4)=4,4)... 改为等边
  // 等边 △OAB: A=(4,4), B=(7+3·cos(60°), 4+3·sin(60°))? 以 O 为顶点取 OA=OB=3, ∠AOB=60° (等边一角 60°)
  // A=(4,4), B = O + 旋转 OA 60°向上 = (7,4)+R60·(-3,0) = (7-1.5, 4+1.5√3) ≈ (5.5, 6.6)
  // 第二组 △OCD = △OAB 整体绕 O 旋转 angle θ. 取 θ=70°. C=旋转 A 70°, D=旋转 B 70°.
  // 性质: AC=BD, ∠(AC,BD)=θ; △OAC ≅ △OBD (SAS).
  return {
    viewBox: { w: 14, h: 9 },
    param: { name: "t", min: 0, max: 1, default: 0, label: "旋转角度 θ" },
    points: {
      O: [7, 4],
      A: [4, 4], B: [5.5, 6.6],
      C: [5.97, 1.18], D: [3.91, 3.36], // OAB 整体绕 O 旋转 -70°(顺时针)
      BG_TL: [0, 9], BG_BR: [14, 0],
    },
    computed: {
      // C 由 A 绕 O 旋转 -70° 得到（演示固定角；运行期可视化用静态点）
      C2: { kind: "rotate", src: "A", center: "O", angleDeg: -70 },
      D2: { kind: "rotate", src: "B", center: "O", angleDeg: -70 },
      DANCER: { kind: "paramOnPath", path: ["A", "B", "D2", "C2"] },
    },
    render: [
      { kind: "rect", from: "BG_TL", to: "BG_BR", fill: "rgba(252,231,243,0.35)" },
      { kind: "polygon", points: ["O", "A", "B"], fill: "rgba(124,58,237,0.12)", stroke: "#7c3aed" },
      { kind: "polygon", points: ["O", "C2", "D2"], fill: "rgba(22,163,74,0.12)", stroke: "#16a34a" },
      { kind: "segment", from: "A", to: "C2", stroke: "#dc2626", dashed: true },
      { kind: "segment", from: "B", to: "D2", stroke: "#f59e0b", dashed: true },
      { kind: "angleArc", at: "O", from: "A", to: "C2", r: 22, label: "θ", color: "#dc2626" },
      { kind: "point", at: "O", color: "#0f172a", r: 4 },
      { kind: "point", at: "A", color: "#7c3aed" }, { kind: "point", at: "B", color: "#7c3aed" },
      { kind: "point", at: "C2", color: "#16a34a" }, { kind: "point", at: "D2", color: "#16a34a" },
      { kind: "emoji", at: "O", text: "🤝", size: 24, dy: 0 },
      { kind: "label", at: "O", text: "共顶点 O", dx: 10, dy: 6 },
      { kind: "label", at: "A", text: "A", dx: -10, dy: 0 }, { kind: "label", at: "B", text: "B", dx: 0, dy: -8 },
      { kind: "label", at: "C2", text: "C", dx: 8, dy: 0 }, { kind: "label", at: "D2", text: "D", dx: -10, dy: 0 },
      { kind: "lengthLabel", from: "A", to: "C2", prefix: "AC=", color: "#dc2626", dy: -6 },
      { kind: "lengthLabel", from: "B", to: "D2", prefix: "BD=", color: "#f59e0b", dy: -6 },
    ],
    hints: [
      { whenT: 0, tolerance: 0.05, message: "两个等腰三角形 △OAB 和 △OCD 共顶点 O；整个 △OCD 是把 △OAB 绕 O 旋转 θ 得到的。" },
      { whenT: 0.4, tolerance: 0.1, message: "看 △OAC 和 △OBD：OA=OB（等腰）、OC=OD（等腰）、∠AOC=∠BOD=θ（旋转角相同）→ SAS → △OAC ≅ △OBD。", highlight: ["O", "A", "C2"] },
      { whenT: 0.75, tolerance: 0.1, message: "由全等立得 AC = BD；并且 AC、BD 的夹角恒等于旋转角 θ（或 180°−θ）。", highlight: ["A", "C2", "B", "D2"] },
      { whenT: 1, tolerance: 0.05, message: "口诀：「共顶点+共角型」=「手拉手」模型：找两条「对应连线」立马等长。" },
    ],
  };
}

/** 半角模型 — 正方形顶角内的 45° 角。 */
function banjiao(): FigureAnimation {
  // 正方形 A=(2,2) B=(8,2) C=(8,8) D=(2,8); E=(8,4) F=(5,8); ∠EAF=45° (验算: BE=2,DF=3 → tan(BAE)+tan(DAF)=1/3+1/2=5/6, ∠EAF=45°)
  // 旋转 △ABE 绕 A 逆时针 90° → △ADE', E'=(0,8); F-E' 在 y=8 直线上, |E'F|=5 = BE+DF=2+3.
  return {
    viewBox: { w: 12, h: 10 },
    param: { name: "t", min: 0, max: 1, default: 0, label: "旋转拼接进度" },
    points: {
      A: [2, 2], B: [8, 2], C: [8, 8], D: [2, 8],
      E: [8, 4], F: [5, 8], EP: [0, 8],
      BG_TL: [0, 10], BG_BR: [12, 0],
    },
    computed: {
      // E' 由 E 绕 A 逆时针 90° 得到（验证用）
      EP2: { kind: "rotate", src: "E", center: "A", angleDeg: 90 },
      ROTATOR: { kind: "paramOnPath", path: ["E", "B", "A", "D", "EP"] },
    },
    render: [
      { kind: "rect", from: "BG_TL", to: "BG_BR", fill: "rgba(254,243,199,0.30)" },
      { kind: "polygon", points: ["A", "B", "C", "D"], fill: "rgba(167,139,250,0.10)", stroke: "#7c3aed" },
      // 半角 ∠EAF=45°
      { kind: "segment", from: "A", to: "E", stroke: "#16a34a", width: 1.6 },
      { kind: "segment", from: "A", to: "F", stroke: "#16a34a", width: 1.6 },
      { kind: "segment", from: "E", to: "F", stroke: "#dc2626", width: 2 },
      { kind: "angleArc", at: "A", from: "E", to: "F", r: 26, label: "45°", color: "#dc2626" },
      // 旋转后的 △ADE'
      { kind: "polygon", points: ["A", "D", "EP"], fill: "rgba(220,38,38,0.12)", stroke: "#dc2626", dashed: true },
      { kind: "segment", from: "EP", to: "F", stroke: "#dc2626", width: 2, dashed: true },
      { kind: "point", at: "A", color: "#0f172a" }, { kind: "point", at: "B", color: "#0f172a" },
      { kind: "point", at: "C", color: "#0f172a" }, { kind: "point", at: "D", color: "#0f172a" },
      { kind: "point", at: "E", color: "#16a34a" }, { kind: "point", at: "F", color: "#16a34a" },
      { kind: "point", at: "EP", color: "#dc2626", r: 4 },
      { kind: "emoji", at: "A", text: "👑", size: 22, dy: -20 },
      { kind: "emoji", at: "ROTATOR", text: "🔄", size: 18, dy: -16 },
      { kind: "label", at: "A", text: "A 公主角", dx: -50, dy: 4 },
      { kind: "label", at: "E", text: "E", dx: 8, dy: 0 }, { kind: "label", at: "F", text: "F", dx: 0, dy: -8 },
      { kind: "label", at: "EP", text: "E′ 旋转像", dx: -8, dy: -8 },
      { kind: "lengthLabel", from: "EP", to: "F", prefix: "E′F=BE+DF=", color: "#dc2626", dy: 12 },
    ],
    hints: [
      { whenT: 0, tolerance: 0.05, message: "正方形 ABCD 中，∠EAF = 45°（恰好是顶角 90° 的「半角」）。要证 EF = BE + DF。" },
      { whenT: 0.35, tolerance: 0.1, message: "把 △ABE 绕 A 逆时针旋转 90°：B→D，E→E′。由 AB=AD，旋转保距，△ABE ≅ △ADE′。", highlight: ["A", "B", "E", "D", "EP"] },
      { whenT: 0.7, tolerance: 0.1, message: "证明 E′、D、F 三点共线（关键），并算 ∠FAE′ = 90°−45° = 45° = ∠FAE → △AEF ≅ △AE′F。", highlight: ["EP", "F"] },
      { whenT: 1, tolerance: 0.05, message: "于是 EF = E′F = E′D + DF = BE + DF。半角模型 = 90° 转半 + 全等拼线段。" },
    ],
  };
}

/** 十字架模型 — 正方形里两条互相垂直的等长线段。 */
function shizijia(): FigureAnimation {
  // 正方形 (2,2)-(8,8). EF: E=(4,2)→F=(7,8) 向量(3,6). HG: ⊥ EF, H=(2,6) G=(8,3) 向量(6,-3). |EF|=|HG|=√45.
  return {
    viewBox: { w: 10, h: 10 },
    param: { name: "t", min: 0, max: 1, default: 0, label: "演示进度" },
    points: {
      A: [2, 2], B: [8, 2], C: [8, 8], D: [2, 8],
      E: [4, 2], F: [7, 8], H: [2, 6], G: [8, 3],
      MID: [5.5, 5], BG_TL: [0, 10], BG_BR: [10, 0],
    },
    computed: { CROSS: { kind: "intersect", line1: ["E", "F"], line2: ["H", "G"] } },
    render: [
      { kind: "rect", from: "BG_TL", to: "BG_BR", fill: "rgba(220,252,231,0.30)" },
      { kind: "polygon", points: ["A", "B", "C", "D"], fill: "rgba(167,139,250,0.08)", stroke: "#7c3aed" },
      { kind: "segment", from: "E", to: "F", stroke: "#dc2626", width: 2 },
      { kind: "segment", from: "H", to: "G", stroke: "#16a34a", width: 2 },
      { kind: "angleArc", at: "CROSS", from: "F", to: "G", r: 14, label: "90°", color: "#0f172a" },
      { kind: "point", at: "E", color: "#dc2626" }, { kind: "point", at: "F", color: "#dc2626" },
      { kind: "point", at: "H", color: "#16a34a" }, { kind: "point", at: "G", color: "#16a34a" },
      { kind: "point", at: "CROSS", color: "#0f172a", r: 3 },
      { kind: "emoji", at: "MID", text: "✝", size: 22, dy: 0 },
      { kind: "label", at: "E", text: "E", dx: 0, dy: -8 }, { kind: "label", at: "F", text: "F", dx: 8, dy: 0 },
      { kind: "label", at: "H", text: "H", dx: -10, dy: 0 }, { kind: "label", at: "G", text: "G", dx: 8, dy: 0 },
      { kind: "lengthLabel", from: "E", to: "F", prefix: "EF=", color: "#dc2626", dy: -6 },
      { kind: "lengthLabel", from: "H", to: "G", prefix: "HG=", color: "#16a34a", dy: 12 },
    ],
    hints: [
      { whenT: 0, tolerance: 0.05, message: "正方形里画两条线段 EF 与 HG（端点都在边上），它们互相垂直。猜：EF 与 HG 谁长？" },
      { whenT: 0.4, tolerance: 0.1, message: "答案：EF = HG！把 HG 平行移动到一头与 EF 同端，立刻看到两个全等直角三角形。", highlight: ["E", "F", "H", "G"] },
      { whenT: 0.75, tolerance: 0.1, message: '证明：作 HG 的平行线 HM=正方形边长，作 EF 的平行线 EN=正方形边长，△HGM ≅ △EFN（HL）。', highlight: ["CROSS"] },
      { whenT: 1, tolerance: 0.05, message: "口诀：「正方形+互相垂直 → 长度相等」。配合勾股定理可以反推坐标或边长。" },
    ],
  };
}

/** 母子相似 — 直角三角形斜边上的高分出两个相似三角形。 */
function muziSimilar(): FigureAnimation {
  // 3-4-5 三角形 平移到 (2,2) 起点：A=(2,2), B=(7,2), C=(3.8, 4.4), D=(3.8, 2)
  return {
    viewBox: { w: 9, h: 6 },
    param: { name: "t", min: 0, max: 1, default: 0, label: "三胞胎相似演示" },
    points: {
      A: [2, 2], B: [7, 2], C: [3.8, 4.4], D: [3.8, 2],
      BG_TL: [0, 6], BG_BR: [9, 0],
    },
    computed: { POINTER: { kind: "paramOnPath", path: ["A", "C", "B", "D"] } },
    render: [
      { kind: "rect", from: "BG_TL", to: "BG_BR", fill: "rgba(254,249,195,0.30)" },
      { kind: "polygon", points: ["A", "B", "C"], fill: "rgba(167,139,250,0.08)", stroke: "#7c3aed", dashed: false },
      { kind: "segment", from: "C", to: "D", stroke: "#dc2626", width: 1.8 },
      { kind: "polygon", points: ["A", "D", "C"], fill: "rgba(22,163,74,0.18)", stroke: "#16a34a" },
      { kind: "polygon", points: ["C", "D", "B"], fill: "rgba(245,158,11,0.18)", stroke: "#f59e0b" },
      { kind: "angleArc", at: "C", from: "A", to: "B", r: 14, label: "90°", color: "#0f172a" },
      { kind: "angleArc", at: "D", from: "C", to: "B", r: 12, label: "90°", color: "#dc2626" },
      { kind: "point", at: "A", color: "#0f172a" }, { kind: "point", at: "B", color: "#0f172a" },
      { kind: "point", at: "C", color: "#0f172a" }, { kind: "point", at: "D", color: "#dc2626", r: 4 },
      { kind: "emoji", at: "C", text: "👩", size: 18, dy: -16 },
      { kind: "emoji", at: "D", text: "👶", size: 18, dy: -14 },
      { kind: "label", at: "A", text: "A", dx: -10, dy: 0 }, { kind: "label", at: "B", text: "B", dx: 8, dy: 0 },
      { kind: "label", at: "C", text: "C 直角", dx: -8, dy: -16 },
      { kind: "label", at: "D", text: "D 垂足", dx: -8, dy: 14 },
      { kind: "lengthLabel", from: "C", to: "D", prefix: "高 h=", color: "#dc2626", dx: 8 },
    ],
    hints: [
      { whenT: 0, tolerance: 0.05, message: "在直角 △ABC（∠C=90°）中，作斜边 AB 上的高 CD。看出几个三角形了吗？" },
      { whenT: 0.35, tolerance: 0.1, message: "三个：「妈妈」 △ACB（最大）、「哥哥」 △ACD、「弟弟」 △CBD —— 它们两两相似。", highlight: ["A", "C", "B", "D"] },
      { whenT: 0.7, tolerance: 0.1, message: "由相似得三大公式：① CD² = AD·DB（射影定理）；② AC² = AD·AB；③ BC² = DB·AB。", highlight: ["C", "D"] },
      { whenT: 1, tolerance: 0.05, message: "口诀：「直角+斜边高=母子相似」。看到这个图先把三组比例式写出来，往往直接出结果。" },
    ],
  };
}

/** 三垂直模型 — 三个直角共一直线，得到全等直角三角形。 */
function sanchuizhi(): FigureAnimation {
  // 直线 y=2 上三点 P=(2,2), Q=(7,2), R=(12,2). PA ⊥ ℓ 向上, A=(2,5). RB ⊥ ℓ 向上, B=(12,4).
  // ∠AQB=90°: QA=(-5,3), QB=(5,2). 点积 = -25+6 = -19 ≠ 0. 重选 B 让 QA·QB=0.
  // QA=(-5,3), 与 QA 垂直方向 (3,5) 或 (-3,-5). B = Q + t(3,5), 在 y=2 同侧上方 → t>0. 取 t=1: B=(10,7). 但 B 必须在 R 上方且 RB⊥ℓ → R=(10,2), B=(10,7). 修正 R=(10,2).
  return {
    viewBox: { w: 14, h: 9 },
    param: { name: "t", min: 0, max: 1, default: 0, label: "K 字形演示" },
    points: {
      P: [2, 2], Q: [7, 2], R: [10, 2],
      A: [2, 5], B: [10, 7],
      L0: [0, 2], L1: [14, 2], BG_TL: [0, 9], BG_BR: [14, 0],
    },
    computed: { POINTER: { kind: "paramOnPath", path: ["A", "Q", "B"] } },
    render: [
      { kind: "rect", from: "BG_TL", to: "BG_BR", fill: "rgba(219,234,254,0.30)" },
      { kind: "segment", from: "L0", to: "L1", stroke: "#0f172a", width: 1.6 },
      { kind: "polygon", points: ["P", "Q", "A"], fill: "rgba(22,163,74,0.18)", stroke: "#16a34a" },
      { kind: "polygon", points: ["Q", "R", "B"], fill: "rgba(245,158,11,0.18)", stroke: "#f59e0b" },
      { kind: "segment", from: "A", to: "Q", stroke: "#dc2626", width: 1.8 },
      { kind: "segment", from: "Q", to: "B", stroke: "#dc2626", width: 1.8 },
      { kind: "angleArc", at: "P", from: "Q", to: "A", r: 12, label: "90°", color: "#0f172a" },
      { kind: "angleArc", at: "R", from: "Q", to: "B", r: 12, label: "90°", color: "#0f172a" },
      { kind: "angleArc", at: "Q", from: "A", to: "B", r: 14, label: "90°", color: "#dc2626" },
      { kind: "point", at: "P", color: "#0f172a" }, { kind: "point", at: "Q", color: "#dc2626", r: 4 }, { kind: "point", at: "R", color: "#0f172a" },
      { kind: "point", at: "A", color: "#16a34a" }, { kind: "point", at: "B", color: "#f59e0b" },
      { kind: "emoji", at: "A", text: "🚩", size: 20, dy: -18 },
      { kind: "emoji", at: "B", text: "🚩", size: 20, dy: -18 },
      { kind: "emoji", at: "POINTER", text: "📐", size: 18, dy: -16 },
      { kind: "label", at: "P", text: "P", dx: -10, dy: 12 }, { kind: "label", at: "Q", text: "Q", dx: 0, dy: 14 },
      { kind: "label", at: "R", text: "R", dx: 8, dy: 12 },
      { kind: "label", at: "A", text: "A", dx: -10, dy: 0 }, { kind: "label", at: "B", text: "B", dx: 8, dy: 0 },
    ],
    hints: [
      { whenT: 0, tolerance: 0.05, message: "三点 P、Q、R 共直线 ℓ；PA ⊥ ℓ、QB（其实是 ∠AQB）= 90°、RB ⊥ ℓ。三个直角共一线 → 「K 字形」。" },
      { whenT: 0.4, tolerance: 0.1, message: "看 △PAQ 和 △RQB：∠P=∠R=90°；∠PAQ + ∠AQP = 90°，∠AQP + ∠RQB = 90° → ∠PAQ = ∠RQB。", highlight: ["A", "Q", "B"] },
      { whenT: 0.75, tolerance: 0.1, message: "若再有 PA = QR（或对应边相等），由 AAS 立得 △PAQ ≅ △RQB → PQ = RB，AQ = QB。", highlight: ["P", "Q", "R"] },
      { whenT: 1, tolerance: 0.05, message: "口诀：「一直线上三直角」⇒ 必有一对相似(全等)的直角三角形。常用于求斜线段长度。" },
    ],
  };
}

/** 方案设计题 — 比较多个方案的成本/收益，挑出最优。 */
function fanganDesign(): FigureAnimation {
  return {
    viewBox: { w: 12, h: 8 },
    param: { name: "t", min: 0, max: 1, default: 0, label: "方案对比" },
    points: {
      TABLE_TL: [1, 7], TABLE_BR: [11, 1.5],
      H1: [3, 6.3], H2: [6, 6.3], H3: [9, 6.3],
      A: [3, 4.5], B: [6, 4.5], C: [9, 4.5],
      A2: [3, 3], B2: [6, 3], C2: [9, 3],
      WIN: [9, 1.9],
      JUDGE: [11.4, 4],
    },
    computed: { CHECK: { kind: "paramOnPath", path: ["A", "B", "C"] } },
    render: [
      { kind: "rect", from: "TABLE_TL", to: "TABLE_BR", fill: "rgba(254,249,195,0.55)", stroke: "#a16207", rounded: 0.3 },
      { kind: "label", at: "H1", text: "方案 A", color: "#0f172a", dx: -22, dy: 0 },
      { kind: "label", at: "H2", text: "方案 B", color: "#0f172a", dx: -22, dy: 0 },
      { kind: "label", at: "H3", text: "方案 C", color: "#0f172a", dx: -22, dy: 0 },
      { kind: "label", at: "A", text: "成本 60", color: "#475569", dx: -28, dy: 0 },
      { kind: "label", at: "B", text: "成本 50", color: "#475569", dx: -28, dy: 0 },
      { kind: "label", at: "C", text: "成本 45", color: "#15803d", dx: -28, dy: 0 },
      { kind: "label", at: "A2", text: "周期 5", color: "#475569", dx: -22, dy: 0 },
      { kind: "label", at: "B2", text: "周期 4", color: "#475569", dx: -22, dy: 0 },
      { kind: "label", at: "C2", text: "周期 4", color: "#15803d", dx: -22, dy: 0 },
      { kind: "label", at: "WIN", text: "✓ 最优", color: "#dc2626", dx: -22, dy: 0 },
      { kind: "emoji", at: "JUDGE", text: "🧐", size: 26, dy: 0 },
      { kind: "emoji", at: "CHECK", text: "🔍", size: 18, dy: -16 },
    ],
    hints: [
      { whenT: 0, tolerance: 0.05, message: "方案设计题套路：题目给若干方案（成本/天数/总价等），按变量列出各方案的代数表达式。" },
      { whenT: 0.35, tolerance: 0.1, message: "第一步：用同一个未知数 x（购买数量、施工天数…）写出每个方案的代价 W_A(x)、W_B(x)、W_C(x)。" },
      { whenT: 0.7, tolerance: 0.1, message: "第二步：分类讨论 W_A、W_B、W_C 的大小关系——通常令 W_A=W_B 找临界 x，再判正反向。" },
      { whenT: 1, tolerance: 0.05, message: "第三步：把临界 x 代入题目背景判断「是否合实际」，最后给出「在哪段范围选哪个方案」。" },
    ],
  };
}

/** 倍长中线 — 把中线 AD 延长一倍至 E → 平行四边形 → 全等。 */
function beichangzhongxian(): FigureAnimation {
  // △ABC: A=(4,10), B=(2,4), C=(8,4); D=BC 中点=(5,4); E=2D-A=(6,-2)
  return {
    viewBox: { w: 10, h: 14 },
    param: { name: "t", min: 0, max: 1, default: 0, label: "倍长中线进度" },
    points: {
      A: [4, 10], B: [2, 4], C: [8, 4], D: [5, 4], E: [6, -2],
      BG_TL: [0, 14], BG_BR: [10, -2.5],
    },
    computed: { EXTEND: { kind: "paramOnPath", path: ["A", "D", "E"] } },
    render: [
      { kind: "rect", from: "BG_TL", to: "BG_BR", fill: "rgba(254,243,199,0.25)" },
      { kind: "polygon", points: ["A", "B", "C"], fill: "rgba(124,58,237,0.10)", stroke: "#7c3aed" },
      { kind: "segment", from: "A", to: "D", stroke: "#16a34a", width: 1.8 },
      { kind: "segment", from: "D", to: "E", stroke: "#dc2626", width: 1.8, dashed: true },
      { kind: "polygon", points: ["A", "B", "E", "C"], fill: "rgba(245,158,11,0.06)", stroke: "#f59e0b", dashed: true },
      { kind: "segment", from: "B", to: "E", stroke: "#f59e0b", dashed: true },
      { kind: "segment", from: "C", to: "E", stroke: "#f59e0b", dashed: true },
      { kind: "point", at: "A", color: "#0f172a" }, { kind: "point", at: "B", color: "#0f172a" },
      { kind: "point", at: "C", color: "#0f172a" }, { kind: "point", at: "D", color: "#dc2626", r: 4 },
      { kind: "point", at: "E", color: "#dc2626", r: 4 },
      { kind: "emoji", at: "EXTEND", text: "📏", size: 18, dy: -14 },
      { kind: "label", at: "A", text: "A", dx: 0, dy: -8 }, { kind: "label", at: "B", text: "B", dx: -10, dy: 0 },
      { kind: "label", at: "C", text: "C", dx: 8, dy: 0 }, { kind: "label", at: "D", text: "D 中点", dx: 8, dy: -2 },
      { kind: "label", at: "E", text: "E 倍长终点", dx: 8, dy: 4 },
      { kind: "lengthLabel", from: "A", to: "D", prefix: "AD=", color: "#16a34a", dx: -10 },
      { kind: "lengthLabel", from: "D", to: "E", prefix: "DE=AD", color: "#dc2626", dx: 10 },
    ],
    hints: [
      { whenT: 0, tolerance: 0.05, message: "△ABC 中，AD 是 BC 上的中线（D 是 BC 中点）。要证一些和 BE / AC 有关的不等式或等式，怎么辅助？" },
      { whenT: 0.4, tolerance: 0.1, message: "技巧：把中线 AD 延长一倍到 E，使 DE = AD。", highlight: ["A", "D", "E"] },
      { whenT: 0.7, tolerance: 0.1, message: "看 △ADC 和 △EDB：DC=DB（D 中点）、AD=ED（构造）、∠ADC=∠EDB（对顶角）→ SAS → 全等 → BE = AC，∠EBD = ∠ACD。", highlight: ["B", "C", "E"] },
      { whenT: 1, tolerance: 0.05, message: "结果：四边形 ABEC 是平行四边形。「中线倍长→构造平行四边形」是处理中线问题的万能钥匙。" },
    ],
  };
}

/** 截长补短 — 在长线段上截一段或将短线段补长，使两边对应相等。 */
function jiechangbuduan(): FigureAnimation {
  // 两段示意: 长线段 PR (P=(1,5) R=(11,5)), 中间截 PQ=a, QR=b.
  // 同时配辅助三角形示意: 实际题里 a+b=c 通过全等链路得证. 这里图示意"截长"的位置.
  return {
    viewBox: { w: 13, h: 7 },
    param: { name: "t", min: 0, max: 1, default: 0, label: "截/补示意" },
    points: {
      P: [1, 5], R: [11, 5], Q: [5, 5],
      L0: [1, 5], L1: [11, 5],
      P2: [1, 2.5], Q2: [5, 2.5], R2: [11, 2.5], QE: [9, 2.5],
      LBL: [6, 6.3], LBL2: [6, 1.4],
      BG_TL: [0, 7], BG_BR: [13, 0],
    },
    computed: { CUTTER: { kind: "paramOnPath", path: ["P", "Q", "R"] } },
    render: [
      { kind: "rect", from: "BG_TL", to: "BG_BR", fill: "rgba(254,243,199,0.20)" },
      // 上方：截长 = 把 c 截成 a + b
      { kind: "segment", from: "P", to: "R", stroke: "#7c3aed", width: 3 },
      { kind: "point", at: "P", color: "#0f172a", r: 4 }, { kind: "point", at: "Q", color: "#dc2626", r: 4 }, { kind: "point", at: "R", color: "#0f172a", r: 4 },
      { kind: "label", at: "LBL", text: "截长：长边 c 上截 PQ=a，余 QR=b", color: "#0f172a", dx: -130, dy: 0 },
      { kind: "lengthLabel", from: "P", to: "Q", prefix: "a=", color: "#16a34a", dy: -8 },
      { kind: "lengthLabel", from: "Q", to: "R", prefix: "b=", color: "#f59e0b", dy: -8 },
      // 下方：补短 = 把 a 后接 b 拼成 c
      { kind: "segment", from: "P2", to: "Q2", stroke: "#16a34a", width: 3 },
      { kind: "segment", from: "Q2", to: "QE", stroke: "#f59e0b", width: 3, dashed: true },
      { kind: "segment", from: "QE", to: "R2", stroke: "#cbd5e1", width: 1.4, dashed: true },
      { kind: "point", at: "P2", color: "#0f172a", r: 4 }, { kind: "point", at: "Q2", color: "#dc2626", r: 4 }, { kind: "point", at: "QE", color: "#dc2626", r: 4 },
      { kind: "label", at: "LBL2", text: "补短：把 a 后接 b 拼成 c", color: "#0f172a", dx: -90, dy: 0 },
      { kind: "emoji", at: "CUTTER", text: "✂️", size: 18, dy: -16 },
    ],
    hints: [
      { whenT: 0, tolerance: 0.05, message: "题目里出现「a + b = c」或「a − b = c」的线段关系？这就是截长补短模型该上场的信号。" },
      { whenT: 0.35, tolerance: 0.1, message: "截长法：在长边 c 上截一段 PQ = a（用圆规量），剩下的 QR = c − a，再去证 QR = b。", highlight: ["P", "Q", "R"] },
      { whenT: 0.7, tolerance: 0.1, message: "补短法：把短边 a 延长，补上 b 得到一条长 a+b 的新段，再证它等于 c。", highlight: ["P2", "Q2", "QE"] },
      { whenT: 1, tolerance: 0.05, message: "两种方法本质都是构造一对全等三角形，把「和差关系」转成「对应边相等」。" },
    ],
  };
}

const TEMPLATES: Record<string, () => FigureAnimation> = {
  将军饮马: jiangjunYinma,
  费马点: feimadian,
  阿氏圆: axiyuan,
  隐圆: yinyuan,
  一线三等角: yixiansandengjiao,
  新定义题: xindingyi,
  胡不归: hubugui,
  手拉手: shoulashou,
  半角模型: banjiao,
  十字架模型: shizijia,
  母子相似: muziSimilar,
  三垂直模型: sanchuizhi,
  方案设计题: fanganDesign,
  倍长中线: beichangzhongxian,
  截长补短: jiechangbuduan,
};

export function getStoryScene(archetype?: string | null): FigureAnimation | null {
  if (!archetype) return null;
  const make = TEMPLATES[archetype];
  return make ? make() : null;
}

export function hasStoryScene(archetype?: string | null): boolean {
  return !!archetype && archetype in TEMPLATES;
}

export function listStoryArchetypes(): string[] {
  return Object.keys(TEMPLATES);
}
