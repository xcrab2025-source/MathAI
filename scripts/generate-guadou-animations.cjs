/* eslint-disable */
// 为题库中"瓜豆原理"/"主从动点轨迹同形"题批量生成 animation 字段。
// 按几何形状 + 运动模式分成几类原型，每类共用一套布局。
// 参考 scripts/generate-nideng-animations.cjs 的写法。

const fs = require("fs");
const path = require("path");

const BANK_PATH = path.join(__dirname, "..", "artifacts", "api-server", "data", "bank-generated.json");

const C = {
  base: "#444",
  baseFill: "rgba(120,180,255,0.10)",
  orig: "#cf6a16",
  origFill: "rgba(255,170,90,0.32)",
  rot: "#1d8d63",
  rotFill: "rgba(120,210,170,0.35)",
  angle: "#7740c2",
  aux: "#7c7c7c",
  mid: "#7740c2",
  midFill: "rgba(150,100,220,0.28)",
};

// ─── 基础形状辅助 ─────────────────────────────────────────────────────────────

// 矩形 ABCD：A 左下, B 右下, C 右上, D 左上（SVG y 轴向下）
// A(2,7) B(10,7) C(10,1) D(2,1)，viewBox 13×9
function rectABCD() {
  return [
    { kind: "polygon", points: ["A", "B", "C", "D"], fill: C.baseFill, stroke: C.base },
    { kind: "point", at: "A", color: C.base },
    { kind: "point", at: "B", color: C.base },
    { kind: "point", at: "C", color: C.base },
    { kind: "point", at: "D", color: C.base },
    { kind: "label", at: "A", text: "A", dx: -10, dy: 4 },
    { kind: "label", at: "B", text: "B", dx: 4, dy: 4 },
    { kind: "label", at: "C", text: "C", dx: 4, dy: -4 },
    { kind: "label", at: "D", text: "D", dx: -10, dy: -4 },
  ];
}

// 正方形 OABC（O 左下, A 右下, B 右上, C 左上）
function squareOABC() {
  return [
    { kind: "polygon", points: ["O", "A", "B", "C"], fill: C.baseFill, stroke: C.base },
    { kind: "point", at: "O", color: C.base },
    { kind: "point", at: "A", color: C.base },
    { kind: "point", at: "B", color: C.base },
    { kind: "point", at: "C", color: C.base },
    { kind: "label", at: "O", text: "O", dx: -10, dy: 4 },
    { kind: "label", at: "A", text: "A", dx: 4, dy: 4 },
    { kind: "label", at: "B", text: "B", dx: 4, dy: -4 },
    { kind: "label", at: "C", text: "C", dx: -10, dy: -4 },
  ];
}

// 直角三角形 ABC（∠C=90°），C 右下角
function triABC_right() {
  return [
    { kind: "polygon", points: ["A", "B", "C"], fill: C.baseFill, stroke: C.base },
    { kind: "point", at: "A", color: C.base },
    { kind: "point", at: "B", color: C.base },
    { kind: "point", at: "C", color: C.base },
    { kind: "label", at: "A", text: "A", dx: -10, dy: 4 },
    { kind: "label", at: "B", text: "B", dx: 4, dy: -4 },
    { kind: "label", at: "C", text: "C", dx: 4, dy: 4 },
  ];
}

// 等腰直角三角形 ABC（∠C=90°，AC=BC），C 在底部
function triABC_isosceles() {
  return [
    { kind: "polygon", points: ["A", "B", "C"], fill: C.baseFill, stroke: C.base },
    { kind: "point", at: "A", color: C.base },
    { kind: "point", at: "B", color: C.base },
    { kind: "point", at: "C", color: C.base },
    { kind: "label", at: "A", text: "A", dx: -10, dy: 4 },
    { kind: "label", at: "B", text: "B", dx: 4, dy: 4 },
    { kind: "label", at: "C", text: "C", dx: 0, dy: -6 },
  ];
}

// 平行四边形 ABCD（A 左下，B 右下，C 右上，D 左上，AD 倾斜）
function paraABCD() {
  return [
    { kind: "polygon", points: ["A", "B", "C", "D"], fill: C.baseFill, stroke: C.base },
    { kind: "point", at: "A", color: C.base },
    { kind: "point", at: "B", color: C.base },
    { kind: "point", at: "C", color: C.base },
    { kind: "point", at: "D", color: C.base },
    { kind: "label", at: "A", text: "A", dx: -10, dy: 4 },
    { kind: "label", at: "B", text: "B", dx: 4, dy: 4 },
    { kind: "label", at: "C", text: "C", dx: 4, dy: -4 },
    { kind: "label", at: "D", text: "D", dx: -10, dy: -4 },
  ];
}

// ─── 原型函数 ──────────────────────────────────────────────────────────────────

// 原型 R1：矩形 ABCD，P 在 AB 上，Q 在 DA 上（折线运动第一段）。
// 展示 PQ 动态连线，"瓜豆原理" 核心视觉。
function archetypeRectFolded({ P = "P", Q = "Q" } = {}) {
  return {
    viewBox: { w: 13, h: 9 },
    param: { name: "t", min: 0.05, max: 0.95, default: 0.4, label: "运动时间参数 t" },
    points: { A: [2, 7], B: [10, 7], C: [10, 1], D: [2, 1] },
    computed: {
      [P]: { kind: "paramOnSegment", from: "A", to: "B" },
      [Q]: { kind: "paramOnSegment", from: "D", to: "A" },
    },
    render: [
      ...rectABCD(),
      { kind: "segment", from: P, to: Q, stroke: C.mid, width: 1.8, dashed: false },
      { kind: "point", at: P, color: C.orig, r: 4 },
      { kind: "point", at: Q, color: C.rot, r: 4 },
      { kind: "label", at: P, text: P, dx: 0, dy: 6, color: C.orig },
      { kind: "label", at: Q, text: Q, dx: -10, dy: 0, color: C.rot },
      { kind: "lengthLabel", from: "A", to: P, prefix: "AP=", digits: 1, color: C.orig },
      { kind: "lengthLabel", from: "D", to: Q, prefix: "DQ=", digits: 1, color: C.rot },
    ],
  };
}

// 原型 R2：矩形 ABCD，P 在 AB 上，Q 在 DC 上（两对边同向运动）。
// PQ 是竖直线段平移，中点 M 在水平中线上。
function archetypeRectOpposite({ P = "P", Q = "Q" } = {}) {
  // 用 intersect(P→Q, 水平中线) 得到中点 M
  return {
    viewBox: { w: 13, h: 9 },
    param: { name: "t", min: 0.05, max: 0.95, default: 0.4, label: "运动时间参数 t" },
    // ML, MR 是辅助中线端点（y=4，即 (1+7)/2=4）
    points: { A: [2, 7], B: [10, 7], C: [10, 1], D: [2, 1], ML: [0, 4], MR: [13, 4] },
    computed: {
      [P]: { kind: "paramOnSegment", from: "A", to: "B" },
      [Q]: { kind: "paramOnSegment", from: "D", to: "C" },
      M: { kind: "intersect", line1: [P, Q], line2: ["ML", "MR"] },
    },
    render: [
      ...rectABCD(),
      { kind: "segment", from: "ML", to: "MR", stroke: C.aux, dashed: true },
      { kind: "segment", from: P, to: Q, stroke: C.mid, width: 1.8 },
      { kind: "point", at: P, color: C.orig, r: 4 },
      { kind: "point", at: Q, color: C.rot, r: 4 },
      { kind: "point", at: "M", color: C.mid, r: 4 },
      { kind: "label", at: P, text: P, dx: 0, dy: 6, color: C.orig },
      { kind: "label", at: Q, text: Q, dx: 0, dy: -6, color: C.rot },
      { kind: "label", at: "M", text: "M（中点）", dx: 5, dy: 0, color: C.mid },
      { kind: "lengthLabel", from: "A", to: P, prefix: "AP=", digits: 1, color: C.orig },
      { kind: "lengthLabel", from: "D", to: Q, prefix: "DQ=", digits: 1, color: C.rot },
    ],
  };
}

// 原型 R3：矩形 ABCD，E 在 AB 上，F 在 CD 上（AE=DF），P=DE∩BF。
// F 与 E 在同一参数 t 下同向运动，P 是 DE 与 BF 的交点。
function archetypeRectIntersect() {
  return {
    viewBox: { w: 13, h: 9 },
    param: { name: "t", min: 0.05, max: 0.95, default: 0.4, label: "AE=DF 的长度（归一化）" },
    points: { A: [2, 7], B: [10, 7], C: [10, 1], D: [2, 1] },
    computed: {
      E: { kind: "paramOnSegment", from: "A", to: "B" },
      // F 在 DC 上满足 DF = AE：D(2,1)→C(10,1) 同方向，同参数
      F: { kind: "paramOnSegment", from: "D", to: "C" },
      // P = DE ∩ BF
      P: { kind: "intersect", line1: ["D", "E"], line2: ["B", "F"] },
    },
    render: [
      ...rectABCD(),
      { kind: "segment", from: "D", to: "E", stroke: C.orig, width: 1.6 },
      { kind: "segment", from: "B", to: "F", stroke: C.rot, width: 1.6 },
      { kind: "point", at: "E", color: C.orig, r: 4 },
      { kind: "point", at: "F", color: C.rot, r: 4 },
      { kind: "point", at: "P", color: C.mid, r: 4 },
      { kind: "label", at: "E", text: "E", dx: 0, dy: 6, color: C.orig },
      { kind: "label", at: "F", text: "F", dx: 0, dy: -6, color: C.rot },
      { kind: "label", at: "P", text: "P（轨迹）", dx: 6, dy: 0, color: C.mid },
      { kind: "lengthLabel", from: "A", to: "E", prefix: "AE=", digits: 1, color: C.orig },
      { kind: "lengthLabel", from: "D", to: "F", prefix: "DF=", digits: 1, color: C.rot },
    ],
  };
}

// 原型 S1：正方形 OABC，P 在 OA 上，Q 在 CB 上（OP=CQ），M=PB∩QA。
function archetypeSquareIntersect() {
  return {
    viewBox: { w: 11, h: 9 },
    param: { name: "t", min: 0.05, max: 0.95, default: 0.4, label: "OP = CQ 的位置参数 t" },
    // O(2,7) A(8,7) B(8,1) C(2,1)，边长 6
    points: { O: [2, 7], A: [8, 7], B: [8, 1], C: [2, 1] },
    computed: {
      P: { kind: "paramOnSegment", from: "O", to: "A" },
      Q: { kind: "paramOnSegment", from: "C", to: "B" },
      M: { kind: "intersect", line1: ["P", "B"], line2: ["Q", "A"] },
    },
    render: [
      ...squareOABC(),
      { kind: "segment", from: "P", to: "B", stroke: C.orig, width: 1.6 },
      { kind: "segment", from: "Q", to: "A", stroke: C.rot, width: 1.6 },
      { kind: "point", at: "P", color: C.orig, r: 4 },
      { kind: "point", at: "Q", color: C.rot, r: 4 },
      { kind: "point", at: "M", color: C.mid, r: 4 },
      { kind: "label", at: "P", text: "P", dx: 0, dy: 6, color: C.orig },
      { kind: "label", at: "Q", text: "Q", dx: -10, dy: 0, color: C.rot },
      { kind: "label", at: "M", text: "M（轨迹）", dx: 5, dy: 0, color: C.mid },
      { kind: "lengthLabel", from: "O", to: "P", prefix: "OP=", digits: 1, color: C.orig },
      { kind: "lengthLabel", from: "C", to: "Q", prefix: "CQ=", digits: 1, color: C.rot },
    ],
  };
}

// 原型 T1：直角三角形 ABC（∠C=90°，AC 水平在下，BC 竖直在右），
// P 在 AC 上，Q 在 BC 上（同速趋向 C）。
function archetypeTriLegs({ P = "P", Q = "Q" } = {}) {
  // C(10,7), A(4,7), B(10,1)：AC 水平(长6)，BC 竖直(长6)
  // 比例不精确但视觉清晰
  return {
    viewBox: { w: 13, h: 9 },
    param: { name: "t", min: 0.05, max: 0.92, default: 0.4, label: "P 在 AC 上、Q 在 BC 上的位置 t" },
    points: { A: [3, 7], B: [10, 1], C: [10, 7] },
    computed: {
      [P]: { kind: "paramOnSegment", from: "A", to: "C" },
      [Q]: { kind: "paramOnSegment", from: "B", to: "C" },
    },
    render: [
      ...triABC_right(),
      { kind: "segment", from: P, to: Q, stroke: C.mid, width: 1.8 },
      { kind: "point", at: P, color: C.orig, r: 4 },
      { kind: "point", at: Q, color: C.rot, r: 4 },
      { kind: "label", at: P, text: P, dx: 0, dy: 6, color: C.orig },
      { kind: "label", at: Q, text: Q, dx: 5, dy: 0, color: C.rot },
      { kind: "lengthLabel", from: "A", to: P, prefix: "AP=", digits: 1, color: C.orig },
      { kind: "lengthLabel", from: "B", to: Q, prefix: "BQ=", digits: 1, color: C.rot },
    ],
  };
}

// 原型 T2：等腰直角三角形 ABC（∠ACB=90°，AC=BC，C 在顶部）
// P 在 AC 上（A→C），Q 在 BC 上（B→C）。
function archetypeIsoTriLegs({ P = "P", Q = "Q" } = {}) {
  // A(2,7), B(10,7), C(6,1)：等腰直角，C 在顶
  return {
    viewBox: { w: 13, h: 9 },
    param: { name: "t", min: 0.05, max: 0.92, default: 0.4, label: "P 在 AC 上、Q 在 BC 上的位置 t" },
    points: { A: [2, 7], B: [10, 7], C: [6, 1] },
    computed: {
      [P]: { kind: "paramOnSegment", from: "A", to: "C" },
      [Q]: { kind: "paramOnSegment", from: "B", to: "C" },
    },
    render: [
      ...triABC_isosceles(),
      { kind: "segment", from: P, to: Q, stroke: C.mid, width: 1.8 },
      { kind: "point", at: P, color: C.orig, r: 4 },
      { kind: "point", at: Q, color: C.rot, r: 4 },
      { kind: "label", at: P, text: P, dx: -8, dy: 2, color: C.orig },
      { kind: "label", at: Q, text: Q, dx: 5, dy: 2, color: C.rot },
      { kind: "lengthLabel", from: "A", to: P, prefix: "AP=", digits: 1, color: C.orig },
      { kind: "lengthLabel", from: "B", to: Q, prefix: "BQ=", digits: 1, color: C.rot },
    ],
  };
}

// 原型 T3：直角三角形 ABC（∠C=90°），P 在 AC 上，Q 在 BA 上（P、Q 连线变化）。
// 用于 Q 在 BA 上的变体（moprjo2b-jby8-1）。
function archetypeTriFolded({ P = "P", Q = "Q" } = {}) {
  return {
    viewBox: { w: 13, h: 9 },
    param: { name: "t", min: 0.05, max: 0.92, default: 0.4, label: "运动时间参数 t" },
    points: { A: [3, 7], B: [10, 1], C: [10, 7] },
    computed: {
      [P]: { kind: "paramOnSegment", from: "A", to: "C" },
      [Q]: { kind: "paramOnSegment", from: "B", to: "A" },
    },
    render: [
      ...triABC_right(),
      { kind: "segment", from: P, to: Q, stroke: C.mid, width: 1.8 },
      { kind: "point", at: P, color: C.orig, r: 4 },
      { kind: "point", at: Q, color: C.rot, r: 4 },
      { kind: "label", at: P, text: P, dx: 0, dy: 6, color: C.orig },
      { kind: "label", at: Q, text: Q, dx: -8, dy: 2, color: C.rot },
      { kind: "lengthLabel", from: "A", to: P, prefix: "AP=", digits: 1, color: C.orig },
      { kind: "lengthLabel", from: "B", to: Q, prefix: "BQ=", digits: 1, color: C.rot },
    ],
  };
}

// 原型 PA：平行四边形 ABCD，P 在 AB 上，Q 在 DC 上（AP=DQ，同向运动）。
// ∠DAB=60°。中点 M 在平行四边形中线（AB 和 DC 连线中点）上。
function archetypeParaOpposite({ P = "P", Q = "Q" } = {}) {
  // A(2,7), B(12,7), D(5,1), C(15,1)
  // AD 方向：60° from AB，长度 ≈6，Δx=3,Δy=-6
  return {
    viewBox: { w: 17, h: 9 },
    param: { name: "t", min: 0.05, max: 0.95, default: 0.4, label: "AP=DQ 的位置参数 t" },
    points: { A: [2, 7], B: [12, 7], C: [15, 1], D: [5, 1] },
    computed: {
      [P]: { kind: "paramOnSegment", from: "A", to: "B" },
      [Q]: { kind: "paramOnSegment", from: "D", to: "C" },
    },
    render: [
      ...paraABCD(),
      { kind: "segment", from: "A", to: "D", stroke: C.base },
      { kind: "segment", from: "B", to: "C", stroke: C.base },
      { kind: "segment", from: P, to: Q, stroke: C.mid, width: 1.8 },
      { kind: "point", at: P, color: C.orig, r: 4 },
      { kind: "point", at: Q, color: C.rot, r: 4 },
      { kind: "label", at: P, text: P, dx: 0, dy: 6, color: C.orig },
      { kind: "label", at: Q, text: Q, dx: 0, dy: -6, color: C.rot },
      { kind: "lengthLabel", from: "A", to: P, prefix: "AP=", digits: 1, color: C.orig },
      { kind: "lengthLabel", from: "D", to: Q, prefix: "DQ=", digits: 1, color: C.rot },
    ],
  };
}

// 原型 RA：菱形 ABCD（∠DAB=60°），P 在 AB 上，Q 在 DC 上。
function archetypeRhombusOpposite({ P = "P", Q = "Q" } = {}) {
  // AB=8（on screen），∠DAB=60°，AD: Δx=4,Δy=-7
  // A(2,7), B(10,7), D(6,1), C(14,1)
  return {
    viewBox: { w: 16, h: 9 },
    param: { name: "t", min: 0.05, max: 0.95, default: 0.4, label: "AP=DQ 的位置参数 t" },
    points: { A: [2, 7], B: [10, 7], C: [14, 1], D: [6, 1] },
    computed: {
      [P]: { kind: "paramOnSegment", from: "A", to: "B" },
      [Q]: { kind: "paramOnSegment", from: "D", to: "C" },
    },
    render: [
      ...paraABCD(),
      { kind: "segment", from: "A", to: "D", stroke: C.base },
      { kind: "segment", from: "B", to: "C", stroke: C.base },
      { kind: "segment", from: P, to: Q, stroke: C.mid, width: 1.8 },
      { kind: "point", at: P, color: C.orig, r: 4 },
      { kind: "point", at: Q, color: C.rot, r: 4 },
      { kind: "label", at: P, text: P, dx: 0, dy: 6, color: C.orig },
      { kind: "label", at: Q, text: Q, dx: 0, dy: -6, color: C.rot },
      { kind: "lengthLabel", from: "A", to: P, prefix: "AP=", digits: 1, color: C.orig },
      { kind: "lengthLabel", from: "D", to: Q, prefix: "DQ=", digits: 1, color: C.rot },
    ],
  };
}

// ─── 个别特殊题配置 ───────────────────────────────────────────────────────────

// mopr3rcx-0s03-0：抛物线 y=-½x²+2x，P 在 AB（x 轴）上，M 在抛物线正上方，Q 在 y 轴向上。
// 简化展示：P 在 x 轴上 A→B，M 在 BC（竖线）上（即抛物线对应点近似取线段），Q 在 y 轴上。
function special_mopr3rcx_0s03_0() {
  // 抛物线 y=-½x²+2x：x∈[0,4]，顶点(2,2)，A(0,0)，B(4,0)。
  // 简化：P on AB（x轴），M 直接在 P 正上方到抛物线交点（用竖直线段模拟折线 P→M），
  // Q 在 y 轴上（O 到高点）。
  // SVG 坐标：y 轴向下，数学 y 翻转。以 O(2,7), A(8,7), B(2,1), 抛物线顶点约 (5,4)。
  // 简化为展示 P(x 轴), Q(y 轴) 和 M=P 正上方固定线段。
  // 用 intersect 让 M 在竖直线 P→Ptop 与折线上（此处简化：M 取 paramOnSegment）
  return {
    viewBox: { w: 12, h: 9 },
    param: { name: "t", min: 0.05, max: 0.95, default: 0.4, label: "P 在 AB 上的位置 t（x 轴）" },
    // A(2,7) B(10,7)：x 轴；O(2,7) 是原点（A=O）；Q 在 y 轴 O(2,7)→C(2,1)
    // 抛物线上方用辅助点 Vtop(6,1) 示意顶点
    points: { A: [2, 7], B: [10, 7], Otop: [2, 1], Vtop: [6, 3] },
    computed: {
      P: { kind: "paramOnSegment", from: "A", to: "B" },
      // Q 在 y 轴向上：速度为 P 的一半（近似 t/2），这里用 t 近似展示
      Q: { kind: "paramOnSegment", from: "A", to: "Otop" },
      // M 在 P 正上方到抛物线（近似为直线 P→M_high 与抛物线折线的近似）：
      // 为简化，M 取 rotate(P, midpoint_of_AB, 90°)，或直接 paramOnSegment(P, Pup)。
      // 实际可行做法：M 在竖直线段 P→(P 的 x 坐标对应 y 轴顶点) 上，用 rotate(P 中点, P, 180°) 不合适。
      // 最简：M = paramOnSegment(P, Vtop)，只是近似。更好：用 intersect。
      // 此处直接 rotate(P, A, 90°) 可把 P 映射到 y 轴方向——但不对。
      // 最实用方案：M 取从 P 向上的固定距离点，用辅助点 Mu(2,1) + P 坐标 x。
      // → 用 rotate(A, P, -90°) 得到 P 正上方点（相对 P 旋转 A，距离 PA 但方向变了）。
      // 最简清晰：仅展示 P 和 Q 的同步运动，不显示 M（与题无关核心）。
    },
    render: [
      // x 轴和 y 轴
      { kind: "segment", from: "A", to: "B", stroke: C.base, width: 1.4 },
      { kind: "segment", from: "A", to: "Otop", stroke: C.base, width: 1.4 },
      // 抛物线近似（用折线）：A(2,7)→(4,5)→Vtop(6,3)→(8,5)→B(10,7)
      { kind: "segment", from: "A", to: "Vtop", stroke: C.aux, dashed: true },
      { kind: "segment", from: "Vtop", to: "B", stroke: C.aux, dashed: true },
      // 坐标轴标
      { kind: "label", at: "A", text: "O", dx: -10, dy: 4 },
      { kind: "label", at: "B", text: "B", dx: 4, dy: 4 },
      { kind: "label", at: "Otop", text: "y轴", dx: -14, dy: 0 },
      { kind: "label", at: "Vtop", text: "抛物线", dx: 4, dy: -4, color: C.aux },
      // 动点
      { kind: "point", at: "P", color: C.orig, r: 4 },
      { kind: "point", at: "Q", color: C.rot, r: 4 },
      { kind: "segment", from: "P", to: "Q", stroke: C.mid, width: 1, dashed: true },
      { kind: "label", at: "P", text: "P", dx: 0, dy: 6, color: C.orig },
      { kind: "label", at: "Q", text: "Q", dx: -10, dy: 0, color: C.rot },
      { kind: "lengthLabel", from: "A", to: "P", prefix: "AP=", digits: 1, color: C.orig },
    ],
  };
}

// mopr5c8i-6ce2-2 / moprksal-phpq-2 / moprj3vz-y7tw-2：
// 菱形 ABCD，P 在 AB 上，Q 在 DC 上（同向）。  → 用 archetypeRhombusOpposite

// moprj3vz-y7tw-0 / moprml0q-1kco-0：矩形 OABC（顶点顺序：O 左下, A 右下, B 右上, C 左上）。
// P 从 O 出发沿 OA→AB，Q 从 C 出发沿 CB→BA。第一段：P on OA, Q on CB (C→B 向右走)。
function special_rectOABC_folded() {
  return {
    viewBox: { w: 13, h: 9 },
    param: { name: "t", min: 0.05, max: 0.95, default: 0.4, label: "运动时间参数 t（第一阶段）" },
    points: { O: [2, 7], A: [10, 7], B: [10, 1], C: [2, 1] },
    computed: {
      P: { kind: "paramOnSegment", from: "O", to: "A" },
      Q: { kind: "paramOnSegment", from: "C", to: "B" },
    },
    render: [
      ...squareOABC(),
      { kind: "segment", from: "P", to: "Q", stroke: C.mid, width: 1.8 },
      { kind: "point", at: "P", color: C.orig, r: 4 },
      { kind: "point", at: "Q", color: C.rot, r: 4 },
      { kind: "label", at: "P", text: "P", dx: 0, dy: 6, color: C.orig },
      { kind: "label", at: "Q", text: "Q", dx: -10, dy: 0, color: C.rot },
      { kind: "lengthLabel", from: "O", to: "P", prefix: "OP=", digits: 1, color: C.orig },
      { kind: "lengthLabel", from: "C", to: "Q", prefix: "CQ=", digits: 1, color: C.rot },
    ],
  };
}

// moprksal-phpq-0：矩形 OABC，P 从 O 沿 O→A→B→C，Q 从 A 沿 A→B→C→O。
// 第一段 P on OA, Q on AB：都向右（P 从 O 往 A，Q 从 A 往 B）。
function special_moprksal_phpq_0() {
  return {
    viewBox: { w: 13, h: 9 },
    param: { name: "t", min: 0.05, max: 0.95, default: 0.4, label: "运动时间参数 t（第一阶段）" },
    points: { O: [2, 7], A: [10, 7], B: [10, 1], C: [2, 1] },
    computed: {
      P: { kind: "paramOnSegment", from: "O", to: "A" },
      Q: { kind: "paramOnSegment", from: "A", to: "B" },
    },
    render: [
      ...squareOABC(),
      { kind: "segment", from: "P", to: "Q", stroke: C.mid, width: 1.8 },
      { kind: "point", at: "P", color: C.orig, r: 4 },
      { kind: "point", at: "Q", color: C.rot, r: 4 },
      { kind: "label", at: "P", text: "P", dx: 0, dy: 6, color: C.orig },
      { kind: "label", at: "Q", text: "Q", dx: 5, dy: 0, color: C.rot },
      { kind: "lengthLabel", from: "O", to: "P", prefix: "OP=", digits: 1, color: C.orig },
      { kind: "lengthLabel", from: "A", to: "Q", prefix: "AQ=", digits: 1, color: C.rot },
    ],
  };
}

// moprm5fi-hx70-0：矩形 ABCD（AB=8, BC=6），P 从 A 沿 A→B→C，Q 从 E（E 在 AB 上 AE=2）沿 E→D→C。
// 第一阶段：P on AB (A→B)，Q on ED (E→D 向左)。
function special_moprm5fi_hx70_0() {
  // E 在 AB 上 AE=2，AB=8，在 SVG 中 A(2,7), B(10,7), AE=2 → E(4,7)
  // Q 从 E(4,7) 沿 E→D(2,1)。
  return {
    viewBox: { w: 13, h: 9 },
    param: { name: "t", min: 0.05, max: 0.95, default: 0.4, label: "运动时间参数 t（第一阶段）" },
    points: { A: [2, 7], B: [10, 7], C: [10, 1], D: [2, 1], E: [4, 7] },
    computed: {
      P: { kind: "paramOnSegment", from: "A", to: "B" },
      Q: { kind: "paramOnSegment", from: "E", to: "D" },
    },
    render: [
      ...rectABCD(),
      { kind: "point", at: "E", color: C.base, r: 3.5 },
      { kind: "label", at: "E", text: "E", dx: 0, dy: 6 },
      { kind: "segment", from: "P", to: "Q", stroke: C.mid, width: 1.8 },
      { kind: "point", at: "P", color: C.orig, r: 4 },
      { kind: "point", at: "Q", color: C.rot, r: 4 },
      { kind: "label", at: "P", text: "P", dx: 0, dy: 6, color: C.orig },
      { kind: "label", at: "Q", text: "Q", dx: -10, dy: 0, color: C.rot },
      { kind: "lengthLabel", from: "A", to: "P", prefix: "AP=", digits: 1, color: C.orig },
      { kind: "lengthLabel", from: "E", to: "Q", prefix: "EQ=", digits: 1, color: C.rot },
    ],
  };
}

// ─── 题目 → 生成器映射 ────────────────────────────────────────────────────────

const PROBLEM_MAP = {
  // ── 矩形 折线运动（P on AB，Q on DA，第一段） ──
  "bank-gen-mopr1f60-b26f-0": () => archetypeRectFolded({ P: "P", Q: "Q" }),
  "bank-gen-mopr2d0m-4dk2-0": () => archetypeRectFolded({ P: "P", Q: "Q" }),
  "bank-gen-mopr5c8i-6ce2-0": () => archetypeRectFolded({ P: "P", Q: "Q" }),
  "bank-gen-mopr6k5q-er8b-0": () => archetypeRectFolded({ P: "P", Q: "Q" }),

  // ── 矩形 OABC 折线运动（P on OA，Q on CB） ──
  "bank-gen-moprj3vz-y7tw-0": special_rectOABC_folded,
  "bank-gen-moprml0q-1kco-0": special_rectOABC_folded,

  // ── 矩形 OABC 折线（P on OA，Q on AB） ──
  "bank-gen-moprksal-phpq-0": special_moprksal_phpq_0,

  // ── 矩形 P 从 A，Q 从 E 出发 ──
  "bank-gen-moprm5fi-hx70-0": special_moprm5fi_hx70_0,

  // ── 矩形 对边同向（P on AB，Q on DC）──
  "bank-gen-mopr3rcx-0s03-1": () => archetypeRectOpposite({ P: "P", Q: "Q" }),
  "bank-gen-moprml0q-1kco-2": () => archetypeRectOpposite({ P: "P", Q: "Q" }),

  // ── 矩形 E/F 交点轨迹（E on AB，F on CD，P=DE∩BF）──
  "bank-gen-moprjo2b-jby8-0": archetypeRectIntersect,

  // ── 正方形 PB∩QA 交点轨迹 ──
  "bank-gen-moprjo2b-jby8-2": archetypeSquareIntersect,

  // ── 直角三角形 P on AC，Q on BC（双腿趋向 C）──
  "bank-gen-mopr3rcx-0s03-2": () => archetypeIsoTriLegs({ P: "P", Q: "Q" }),
  "bank-gen-mopr5c8i-6ce2-1": () => archetypeTriLegs({ P: "P", Q: "Q" }),
  "bank-gen-mopr6k5q-er8b-1": () => archetypeIsoTriLegs({ P: "P", Q: "Q" }),
  "bank-gen-moprm5fi-hx70-1": () => archetypeTriLegs({ P: "P", Q: "Q" }),
  "bank-gen-moprksal-phpq-1": () => archetypeTriLegs({ P: "P", Q: "Q" }),

  // ── 直角三角形 折线运动（P on AC，Q on BC，第一阶段；第二阶段与第一阶段形状相同）──
  "bank-gen-mopr1f60-b26f-1": () => archetypeTriLegs({ P: "P", Q: "Q" }),
  "bank-gen-mopr2d0m-4dk2-1": () => archetypeTriLegs({ P: "P", Q: "Q" }),
  "bank-gen-moprj3vz-y7tw-1": () => archetypeIsoTriLegs({ P: "P", Q: "Q" }),
  "bank-gen-moprml0q-1kco-1": () => archetypeIsoTriLegs({ P: "P", Q: "Q" }),

  // ── 直角三角形 P on AC，Q on BA ──
  "bank-gen-moprjo2b-jby8-1": () => archetypeTriFolded({ P: "P", Q: "Q" }),

  // ── 平行四边形 对边（P on AB，Q on DC）──
  "bank-gen-mopr1f60-b26f-2": () => archetypeParaOpposite({ P: "P", Q: "Q" }),
  "bank-gen-mopr2d0m-4dk2-2": () => archetypeParaOpposite({ P: "P", Q: "Q" }),
  "bank-gen-moprm5fi-hx70-2": () => archetypeParaOpposite({ P: "P", Q: "Q" }),
  "bank-gen-moprj3vz-y7tw-2": () => archetypeRhombusOpposite({ P: "P", Q: "Q" }),
  "bank-gen-mopr6k5q-er8b-2": () => archetypeParaOpposite({ P: "P", Q: "Q" }),

  // ── 菱形 对边（P on AB，Q on DC）──
  "bank-gen-mopr5c8i-6ce2-2": () => archetypeRhombusOpposite({ P: "P", Q: "Q" }),
  "bank-gen-moprksal-phpq-2": () => archetypeRhombusOpposite({ P: "P", Q: "Q" }),

  // ── 抛物线特殊题 ──
  "bank-gen-mopr3rcx-0s03-0": special_mopr3rcx_0s03_0,
};

// ─── 主流程 ───────────────────────────────────────────────────────────────────
const bank = JSON.parse(fs.readFileSync(BANK_PATH, "utf8"));
const TARGET_TAGS = ["瓜豆原理", "主从动点轨迹同形"];

let updated = 0;
let skipped = 0;
const missing = [];

for (const p of bank) {
  const tags = p.knowledge || [];
  if (!TARGET_TAGS.some((t) => tags.includes(t))) continue;
  if (p.animation) { skipped += 1; continue; }

  const gen = PROBLEM_MAP[p.id];
  if (!gen) {
    missing.push(p.id);
    continue;
  }
  p.animation = gen();
  updated += 1;
}

fs.writeFileSync(BANK_PATH, JSON.stringify(bank, null, 2) + "\n");
console.log(`updated=${updated}  skipped=${skipped}  missing=${missing.length}`);
if (missing.length) {
  console.log("Problems with target tags but no mapping:");
  for (const id of missing) {
    const p = bank.find((x) => x.id === id);
    console.log(`  ${id}: ${(p?.knowledge || []).join(", ")}`);
  }
}
console.log("Done.");
