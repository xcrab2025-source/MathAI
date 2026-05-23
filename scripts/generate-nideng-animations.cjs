/* eslint-disable */
// 为题库中所有"逆等线"题批量生成 animation 字段。
// 按题面提取的几何模式分成几类原型，每类共用一套布局参数。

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
};

// 标签偏移：标准方位（A 左下 / B 右下 / C 右上 / D 左上）
const STD_LABELS = { A: [-10, 4], B: [4, 4], C: [4, -2], D: [-10, -2] };

function squareBase(labels = STD_LABELS) {
  return [
    { kind: "polygon", points: ["A", "B", "C", "D"], fill: C.baseFill, stroke: C.base },
    ...["A", "B", "C", "D"].map((p) => ({ kind: "point", at: p, color: C.base })),
    ...["A", "B", "C", "D"].map((p) => ({
      kind: "label", at: p, text: p, dx: labels[p][0], dy: labels[p][1],
    })),
  ];
}

// 类型 A：正方形 ABCD，动点 E 在 BC 上，绕 A 旋转 90° 得到 F。
// 展示 △ABE ≅ △ADF。
function archetypeA({ moving = "E", rotated = "F", side = "BC" } = {}) {
  // 正方形 A(7,1) B(13,1) C(13,7) D(7,7)，viewBox 15x8（与示例一致）。
  const [from, to] = side.split("");
  return {
    viewBox: { w: 15, h: 8 },
    param: {
      name: "t", min: 0.05, max: 0.95, default: 0.4,
      label: `动点 ${moving} 在 ${side} 上的位置 t`,
    },
    points: { A: [7, 1], B: [13, 1], C: [13, 7], D: [7, 7] },
    computed: {
      [moving]: { kind: "paramOnSegment", from, to },
      [rotated]: { kind: "rotate", src: moving, center: "A", angleDeg: 90 },
    },
    render: [
      ...squareBase(),
      { kind: "polygon", points: ["A", "B", moving], fill: C.origFill, stroke: C.orig },
      { kind: "polygon", points: ["A", "D", rotated], fill: C.rotFill, stroke: C.rot },
      { kind: "segment", from: "A", to: moving, stroke: C.orig, width: 1.6 },
      { kind: "segment", from: "A", to: rotated, stroke: C.rot, width: 1.6 },
      { kind: "angleArc", at: "A", from: moving, to: rotated, r: 18, label: "90°", color: C.angle },
      { kind: "point", at: moving, color: C.orig, r: 4 },
      { kind: "point", at: rotated, color: C.rot, r: 4 },
      { kind: "label", at: moving, text: moving, dx: 6, dy: 0, color: C.orig },
      { kind: "label", at: rotated, text: rotated, dx: 6, dy: 0, color: C.rot },
      { kind: "lengthLabel", from: "A", to: moving, prefix: `A${moving}=`, digits: 2, color: C.orig },
      { kind: "lengthLabel", from: "A", to: rotated, prefix: `A${rotated}=`, digits: 2, color: C.rot },
    ],
  };
}

// 类型 B：等腰直角 △ABC（∠C=90°），D 在 AB 上，绕 C 旋转 90° 得 E。
// 布局：C(6,2), A(12,2), B(6,8)，rot+90 把 A 转到 B。
function archetypeB({ moving = "D", rotated = "E" } = {}) {
  return {
    viewBox: { w: 14, h: 10 },
    param: {
      name: "t", min: 0.05, max: 0.85, default: 0.4,
      label: `动点 ${moving} 在 AB 上的位置 t`,
    },
    points: { A: [12, 2], B: [6, 8], C: [6, 2] },
    computed: {
      [moving]: { kind: "paramOnSegment", from: "A", to: "B" },
      [rotated]: { kind: "rotate", src: moving, center: "C", angleDeg: 90 },
    },
    render: [
      { kind: "polygon", points: ["A", "B", "C"], fill: C.baseFill, stroke: C.base },
      ...["A", "B", "C"].map((p) => ({ kind: "point", at: p, color: C.base })),
      { kind: "label", at: "A", text: "A", dx: 4, dy: 4 },
      { kind: "label", at: "B", text: "B", dx: 4, dy: -2 },
      { kind: "label", at: "C", text: "C", dx: -10, dy: 4 },
      { kind: "polygon", points: ["A", "C", moving], fill: C.origFill, stroke: C.orig },
      { kind: "polygon", points: ["B", "C", rotated], fill: C.rotFill, stroke: C.rot },
      { kind: "segment", from: "C", to: moving, stroke: C.orig, width: 1.6 },
      { kind: "segment", from: "C", to: rotated, stroke: C.rot, width: 1.6 },
      { kind: "angleArc", at: "C", from: moving, to: rotated, r: 18, label: "90°", color: C.angle },
      { kind: "point", at: moving, color: C.orig, r: 4 },
      { kind: "point", at: rotated, color: C.rot, r: 4 },
      { kind: "label", at: moving, text: moving, dx: 6, dy: 0, color: C.orig },
      { kind: "label", at: rotated, text: rotated, dx: 6, dy: 0, color: C.rot },
      { kind: "lengthLabel", from: "C", to: moving, prefix: `C${moving}=`, digits: 2, color: C.orig },
      { kind: "lengthLabel", from: "C", to: rotated, prefix: `C${rotated}=`, digits: 2, color: C.rot },
    ],
  };
}

// 类型 C：正方形 ABCD，动点 P 在对角线 BD 上，绕 A 旋转 90° 得 Q。
function archetypeC({ moving = "P", rotated = "Q" } = {}) {
  return {
    viewBox: { w: 15, h: 8 },
    param: {
      name: "t", min: 0.05, max: 0.95, default: 0.4,
      label: `动点 ${moving} 在对角线 BD 上的位置 t`,
    },
    points: { A: [7, 1], B: [13, 1], C: [13, 7], D: [7, 7] },
    computed: {
      [moving]: { kind: "paramOnSegment", from: "B", to: "D" },
      [rotated]: { kind: "rotate", src: moving, center: "A", angleDeg: 90 },
    },
    render: [
      ...squareBase(),
      { kind: "segment", from: "B", to: "D", stroke: C.aux, dashed: true },
      { kind: "polygon", points: ["A", "B", moving], fill: C.origFill, stroke: C.orig },
      { kind: "polygon", points: ["A", "D", rotated], fill: C.rotFill, stroke: C.rot },
      { kind: "segment", from: "A", to: moving, stroke: C.orig, width: 1.6 },
      { kind: "segment", from: "A", to: rotated, stroke: C.rot, width: 1.6 },
      { kind: "angleArc", at: "A", from: moving, to: rotated, r: 18, label: "90°", color: C.angle },
      { kind: "point", at: moving, color: C.orig, r: 4 },
      { kind: "point", at: rotated, color: C.rot, r: 4 },
      { kind: "label", at: moving, text: moving, dx: 6, dy: 0, color: C.orig },
      { kind: "label", at: rotated, text: rotated, dx: -12, dy: 0, color: C.rot },
      { kind: "lengthLabel", from: "A", to: moving, prefix: `A${moving}=`, digits: 2, color: C.orig },
      { kind: "lengthLabel", from: "A", to: rotated, prefix: `A${rotated}=`, digits: 2, color: C.rot },
    ],
  };
}

// 类型 D：正方形 ABCD，动点 P 在 CD 上，绕 A 旋转 90° 得 Q。
function archetypeD({ moving = "P", rotated = "Q" } = {}) {
  return {
    viewBox: { w: 15, h: 8 },
    param: {
      name: "t", min: 0.05, max: 0.95, default: 0.4,
      label: `动点 ${moving} 在 CD 上的位置 t`,
    },
    points: { A: [7, 1], B: [13, 1], C: [13, 7], D: [7, 7] },
    computed: {
      [moving]: { kind: "paramOnSegment", from: "C", to: "D" },
      [rotated]: { kind: "rotate", src: moving, center: "A", angleDeg: 90 },
    },
    render: [
      ...squareBase(),
      { kind: "polygon", points: ["A", "B", moving], fill: C.origFill, stroke: C.orig },
      { kind: "polygon", points: ["A", "D", rotated], fill: C.rotFill, stroke: C.rot },
      { kind: "segment", from: "A", to: moving, stroke: C.orig, width: 1.6 },
      { kind: "segment", from: "A", to: rotated, stroke: C.rot, width: 1.6 },
      { kind: "angleArc", at: "A", from: moving, to: rotated, r: 18, label: "90°", color: C.angle },
      { kind: "point", at: moving, color: C.orig, r: 4 },
      { kind: "point", at: rotated, color: C.rot, r: 4 },
      { kind: "label", at: moving, text: moving, dx: 0, dy: -4, color: C.orig },
      { kind: "label", at: rotated, text: rotated, dx: -12, dy: 0, color: C.rot },
      { kind: "lengthLabel", from: "A", to: moving, prefix: `A${moving}=`, digits: 2, color: C.orig },
      { kind: "lengthLabel", from: "A", to: rotated, prefix: `A${rotated}=`, digits: 2, color: C.rot },
    ],
  };
}

// === 个别题目专属配置 ===

// mopmgjjk-2: O,A,B 在坐标轴；P 在 AB 上，OP 绕 P 旋转 90° 得 PQ。
function special_mopmgjjk_2() {
  return {
    viewBox: { w: 14, h: 9 },
    param: {
      name: "t", min: 0.1, max: 0.85, default: 0.5,
      label: "动点 P 在 AB 上的位置 t",
    },
    points: { O: [5, 1], A: [11, 1], B: [5, 7] },
    computed: {
      P: { kind: "paramOnSegment", from: "A", to: "B" },
      Q: { kind: "rotate", src: "O", center: "P", angleDeg: -90 },
    },
    render: [
      { kind: "segment", from: "O", to: "A", stroke: C.aux },
      { kind: "segment", from: "O", to: "B", stroke: C.aux },
      { kind: "segment", from: "A", to: "B", stroke: C.aux },
      { kind: "point", at: "O", color: C.base },
      { kind: "point", at: "A", color: C.base },
      { kind: "point", at: "B", color: C.base },
      { kind: "label", at: "O", text: "O", dx: -10, dy: 4 },
      { kind: "label", at: "A", text: "A", dx: 4, dy: 4 },
      { kind: "label", at: "B", text: "B", dx: -10, dy: -2 },
      { kind: "segment", from: "O", to: "P", stroke: C.orig, width: 1.6 },
      { kind: "segment", from: "P", to: "Q", stroke: C.rot, width: 1.6 },
      { kind: "angleArc", at: "P", from: "O", to: "Q", r: 16, label: "90°", color: C.angle },
      { kind: "point", at: "P", color: C.orig, r: 4 },
      { kind: "point", at: "Q", color: C.rot, r: 4 },
      { kind: "label", at: "P", text: "P", dx: 6, dy: 0, color: C.orig },
      { kind: "label", at: "Q", text: "Q", dx: 6, dy: 0, color: C.rot },
      { kind: "lengthLabel", from: "O", to: "P", prefix: "OP=", digits: 2, color: C.orig },
      { kind: "lengthLabel", from: "P", to: "Q", prefix: "PQ=", digits: 2, color: C.rot },
    ],
  };
}

// mopmh4ym-0: 正方形 ABCD，P 在 BC 上，连接 AP, DP，标 ∠DAP 与 ∠APD。
function special_mopmh4ym_0() {
  return {
    viewBox: { w: 12, h: 8 },
    param: {
      name: "t", min: 0.05, max: 0.95, default: 0.5,
      label: "动点 P 在 BC 上的位置 t",
    },
    points: { A: [3, 1], B: [9, 1], C: [9, 7], D: [3, 7] },
    computed: {
      P: { kind: "paramOnSegment", from: "B", to: "C" },
    },
    render: [
      ...squareBase(),
      { kind: "segment", from: "A", to: "P", stroke: C.orig, width: 1.6 },
      { kind: "segment", from: "D", to: "P", stroke: C.rot, width: 1.6 },
      { kind: "angleArc", at: "A", from: "D", to: "P", r: 16, label: "α", color: C.angle },
      { kind: "angleArc", at: "P", from: "A", to: "D", r: 16, label: "β", color: C.angle },
      { kind: "point", at: "P", color: C.orig, r: 4 },
      { kind: "label", at: "P", text: "P", dx: 6, dy: 0, color: C.orig },
      { kind: "lengthLabel", from: "B", to: "P", prefix: "BP=", digits: 2, color: C.orig },
      { kind: "lengthLabel", from: "A", to: "P", prefix: "AP=", digits: 2, color: C.aux },
      { kind: "lengthLabel", from: "D", to: "P", prefix: "DP=", digits: 2, color: C.aux },
    ],
  };
}

// mopmh4ym-1: 正方形 ABCD，E 固定在 CD（CE=2），P 在对角线 AC 上滑动；标 ∠BPE。
function special_mopmh4ym_1() {
  return {
    viewBox: { w: 12, h: 8 },
    param: {
      name: "t", min: 0.05, max: 0.95, default: 0.5,
      label: "动点 P 在对角线 AC 上的位置 t",
    },
    // 边长 6，CE=2 ⇒ E 在 CD 上离 C 2 单位（D 方向）。C(9,7), D(3,7) → E=(7,7)
    points: { A: [3, 1], B: [9, 1], C: [9, 7], D: [3, 7], E: [7, 7] },
    computed: {
      P: { kind: "paramOnSegment", from: "A", to: "C" },
    },
    render: [
      ...squareBase(),
      { kind: "segment", from: "A", to: "C", stroke: C.aux, dashed: true },
      { kind: "segment", from: "B", to: "P", stroke: C.orig, width: 1.6 },
      { kind: "segment", from: "P", to: "E", stroke: C.rot, width: 1.6 },
      { kind: "angleArc", at: "P", from: "B", to: "E", r: 16, label: "∠BPE", color: C.angle },
      { kind: "point", at: "E", color: C.base },
      { kind: "label", at: "E", text: "E", dx: 0, dy: -4 },
      { kind: "point", at: "P", color: C.orig, r: 4 },
      { kind: "label", at: "P", text: "P", dx: 6, dy: 0, color: C.orig },
      { kind: "lengthLabel", from: "P", to: "A", prefix: "PA=", digits: 2, color: C.aux },
      { kind: "lengthLabel", from: "P", to: "E", prefix: "PE=", digits: 2, color: C.rot },
    ],
  };
}

// mopmh4ym-2: 等腰直角 △，D 在 AB，P 在内部满足 ∠ACP=∠PDB 且 ∠APC=∠BPD。
// 经典逆等线模型：满足条件的 P 在线段 CD 上滑动，且 △APC ≅ △BPD ⇒ PA+PB=AC+CB?
// 这里给出 D 在 AB 滑动 → P 由 D 在某高线上确定的演示。简化为 P=DC 中点。
function special_mopmh4ym_2() {
  // ∠ACB=90°, AC=BC=4. 用 archetypeB 的布局思想，C(2,2), A(8,2), B(2,8)
  return {
    viewBox: { w: 10, h: 10 },
    param: {
      name: "t", min: 0.1, max: 0.9, default: 0.5,
      label: "动点 D 在 AB 上的位置 t",
    },
    points: { A: [8, 2], B: [2, 8], C: [2, 2] },
    computed: {
      D: { kind: "paramOnSegment", from: "A", to: "B" },
      // P 取 CD 与 AB 关于 C 的等角共轭线交点；用 CD 中点近似演示。
      P: { kind: "paramOnSegment", from: "C", to: "D" },
    },
    render: [
      { kind: "polygon", points: ["A", "B", "C"], fill: C.baseFill, stroke: C.base },
      { kind: "point", at: "A", color: C.base },
      { kind: "point", at: "B", color: C.base },
      { kind: "point", at: "C", color: C.base },
      { kind: "label", at: "A", text: "A", dx: 4, dy: 4 },
      { kind: "label", at: "B", text: "B", dx: 4, dy: -2 },
      { kind: "label", at: "C", text: "C", dx: -10, dy: 4 },
      { kind: "segment", from: "C", to: "D", stroke: C.aux, dashed: true },
      { kind: "segment", from: "A", to: "P", stroke: C.orig, width: 1.6 },
      { kind: "segment", from: "B", to: "P", stroke: C.rot, width: 1.6 },
      { kind: "segment", from: "C", to: "P", stroke: C.aux },
      { kind: "point", at: "D", color: C.aux, r: 3.5 },
      { kind: "label", at: "D", text: "D", dx: 6, dy: 0 },
      { kind: "point", at: "P", color: C.orig, r: 4 },
      { kind: "label", at: "P", text: "P", dx: 6, dy: 0, color: C.orig },
      { kind: "lengthLabel", from: "P", to: "A", prefix: "PA=", digits: 2, color: C.orig },
      { kind: "lengthLabel", from: "P", to: "B", prefix: "PB=", digits: 2, color: C.rot },
    ],
  };
}

// mopmh4ym-3: 正方形 ABCD（边长 4），E 在 AB 延长线（BE=2），P 内部满足 ∠EPC=45 且 PE=PC。
// P 在 EC 的中垂线上滑动。
function special_mopmh4ym_3() {
  // 边长 4，A(3,1) B(7,1) C(7,5) D(3,5)，E 在 AB 延长线方向，BE=2 → E(9,1)
  // EC 中垂线：E(9,1) C(7,5)，中点(8,3)，方向垂直于 EC=(-2,4)，法向 (4,2) 归一 (2,1)
  // 沿中垂线参数化
  return {
    viewBox: { w: 12, h: 8 },
    param: {
      name: "t", min: 0.05, max: 0.95, default: 0.5,
      label: "动点 P 在 EC 中垂线上的位置 t",
    },
    points: { A: [3, 1], B: [7, 1], C: [7, 5], D: [3, 5], E: [9, 1], M1: [4, 4], M2: [11, 6] },
    computed: {
      P: { kind: "paramOnSegment", from: "M1", to: "M2" },
    },
    render: [
      ...squareBase(),
      { kind: "segment", from: "B", to: "E", stroke: C.aux, dashed: true },
      { kind: "segment", from: "E", to: "C", stroke: C.aux, dashed: true },
      { kind: "point", at: "E", color: C.base },
      { kind: "label", at: "E", text: "E", dx: 4, dy: 4 },
      { kind: "segment", from: "P", to: "E", stroke: C.orig, width: 1.6 },
      { kind: "segment", from: "P", to: "C", stroke: C.rot, width: 1.6 },
      { kind: "segment", from: "P", to: "A", stroke: C.aux },
      { kind: "segment", from: "P", to: "D", stroke: C.aux },
      { kind: "angleArc", at: "P", from: "E", to: "C", r: 14, label: "45°", color: C.angle },
      { kind: "point", at: "P", color: C.orig, r: 4 },
      { kind: "label", at: "P", text: "P", dx: -12, dy: 0, color: C.orig },
      { kind: "lengthLabel", from: "P", to: "E", prefix: "PE=", digits: 2, color: C.orig },
      { kind: "lengthLabel", from: "P", to: "C", prefix: "PC=", digits: 2, color: C.rot },
      { kind: "lengthLabel", from: "P", to: "A", prefix: "PA=", digits: 2, color: C.aux },
      { kind: "lengthLabel", from: "P", to: "D", prefix: "PD=", digits: 2, color: C.aux },
    ],
  };
}

// mopr6qcy-q19g-2: 正方形 ABCD，M 在对角线 AC 上，BM 绕 B 逆时针 90° 得 BN。
function special_mopr6qcy_q19g_2() {
  return {
    viewBox: { w: 15, h: 8 },
    param: {
      name: "t", min: 0.05, max: 0.95, default: 0.4,
      label: "动点 M 在对角线 AC 上的位置 t",
    },
    points: { A: [2, 1], B: [8, 1], C: [8, 7], D: [2, 7] },
    computed: {
      M: { kind: "paramOnSegment", from: "A", to: "C" },
      N: { kind: "rotate", src: "M", center: "B", angleDeg: -90 },
    },
    render: [
      ...squareBase(),
      { kind: "segment", from: "A", to: "C", stroke: C.aux, dashed: true },
      { kind: "polygon", points: ["A", "B", "M"], fill: C.origFill, stroke: C.orig },
      { kind: "polygon", points: ["B", "C", "N"], fill: C.rotFill, stroke: C.rot },
      { kind: "segment", from: "B", to: "M", stroke: C.orig, width: 1.6 },
      { kind: "segment", from: "B", to: "N", stroke: C.rot, width: 1.6 },
      { kind: "angleArc", at: "B", from: "M", to: "N", r: 18, label: "90°", color: C.angle },
      { kind: "point", at: "M", color: C.orig, r: 4 },
      { kind: "point", at: "N", color: C.rot, r: 4 },
      { kind: "label", at: "M", text: "M", dx: 6, dy: 0, color: C.orig },
      { kind: "label", at: "N", text: "N", dx: 6, dy: 0, color: C.rot },
      { kind: "lengthLabel", from: "B", to: "M", prefix: "BM=", digits: 2, color: C.orig },
      { kind: "lengthLabel", from: "B", to: "N", prefix: "BN=", digits: 2, color: C.rot },
    ],
  };
}

// moprnxo6-1eik-0: 正方形 ABCD，E 在 BC 上，以 AE 为腰在外部作等腰直角 △AEF（∠AEF=90, EF=AE）。
// 即 F = rotate(A, E, +90°) 或 -90°，让 F 在正方形外部。
function special_moprnxo6_1eik_0() {
  return {
    viewBox: { w: 16, h: 14 },
    param: {
      name: "t", min: 0.05, max: 0.95, default: 0.5,
      label: "动点 E 在 BC 上的位置 t",
    },
    points: { A: [3, 1], B: [9, 1], C: [9, 7], D: [3, 7] },
    computed: {
      E: { kind: "paramOnSegment", from: "B", to: "C" },
      // 绕 E 旋转，使 F 落在正方形上方外部
      F: { kind: "rotate", src: "A", center: "E", angleDeg: -90 },
    },
    render: [
      ...squareBase(),
      { kind: "polygon", points: ["A", "E", "F"], fill: C.rotFill, stroke: C.rot },
      { kind: "segment", from: "A", to: "E", stroke: C.orig, width: 1.6 },
      { kind: "segment", from: "E", to: "F", stroke: C.rot, width: 1.6 },
      { kind: "segment", from: "D", to: "F", stroke: C.aux, dashed: true },
      { kind: "angleArc", at: "E", from: "A", to: "F", r: 16, label: "90°", color: C.angle },
      { kind: "point", at: "E", color: C.orig, r: 4 },
      { kind: "point", at: "F", color: C.rot, r: 4 },
      { kind: "label", at: "E", text: "E", dx: 6, dy: 0, color: C.orig },
      { kind: "label", at: "F", text: "F", dx: 6, dy: 0, color: C.rot },
      { kind: "lengthLabel", from: "A", to: "E", prefix: "AE=", digits: 2, color: C.orig },
      { kind: "lengthLabel", from: "E", to: "F", prefix: "EF=", digits: 2, color: C.rot },
      { kind: "lengthLabel", from: "D", to: "F", prefix: "DF=", digits: 2, color: C.aux },
    ],
  };
}

// moprnxo6-1eik-1: 等腰直角 △ABC（∠C=90），D 在 AB，CD 绕 D 逆时针 90° 得 DE。
function special_moprnxo6_1eik_1() {
  return {
    viewBox: { w: 14, h: 10 },
    param: {
      name: "t", min: 0.1, max: 0.9, default: 0.4,
      label: "动点 D 在 AB 上的位置 t",
    },
    points: { A: [12, 2], B: [6, 8], C: [6, 2] },
    computed: {
      D: { kind: "paramOnSegment", from: "A", to: "B" },
      E: { kind: "rotate", src: "C", center: "D", angleDeg: -90 },
    },
    render: [
      { kind: "polygon", points: ["A", "B", "C"], fill: C.baseFill, stroke: C.base },
      ...["A", "B", "C"].map((p) => ({ kind: "point", at: p, color: C.base })),
      { kind: "label", at: "A", text: "A", dx: 4, dy: 4 },
      { kind: "label", at: "B", text: "B", dx: 4, dy: -2 },
      { kind: "label", at: "C", text: "C", dx: -10, dy: 4 },
      { kind: "segment", from: "C", to: "D", stroke: C.orig, width: 1.6 },
      { kind: "segment", from: "D", to: "E", stroke: C.rot, width: 1.6 },
      { kind: "segment", from: "B", to: "E", stroke: C.aux, dashed: true },
      { kind: "angleArc", at: "D", from: "C", to: "E", r: 14, label: "90°", color: C.angle },
      { kind: "point", at: "D", color: C.orig, r: 4 },
      { kind: "point", at: "E", color: C.rot, r: 4 },
      { kind: "label", at: "D", text: "D", dx: 6, dy: 0, color: C.orig },
      { kind: "label", at: "E", text: "E", dx: 6, dy: 0, color: C.rot },
      { kind: "lengthLabel", from: "C", to: "D", prefix: "CD=", digits: 2, color: C.orig },
      { kind: "lengthLabel", from: "D", to: "E", prefix: "DE=", digits: 2, color: C.rot },
      { kind: "lengthLabel", from: "B", to: "E", prefix: "BE=", digits: 2, color: C.aux },
    ],
  };
}

// moprnxo6-1eik-2: 正方形 ABCD，P 在 CD 上，AP 绕 P 顺时针 90° 得 PQ。
function special_moprnxo6_1eik_2() {
  return {
    viewBox: { w: 15, h: 13 },
    param: {
      name: "t", min: 0.05, max: 0.95, default: 0.4,
      label: "动点 P 在 CD 上的位置 t（DP=t·DC）",
    },
    // 正方形上移，给 Q 留空间
    points: { A: [2, 1], B: [8, 1], C: [8, 7], D: [2, 7] },
    computed: {
      P: { kind: "paramOnSegment", from: "D", to: "C" },
      // 顺时针 90° on screen ⇒ angleDeg=+90 in math (因 SVG y 翻转)
      Q: { kind: "rotate", src: "A", center: "P", angleDeg: 90 },
    },
    render: [
      ...squareBase(),
      { kind: "segment", from: "A", to: "P", stroke: C.orig, width: 1.6 },
      { kind: "segment", from: "P", to: "Q", stroke: C.rot, width: 1.6 },
      { kind: "segment", from: "B", to: "Q", stroke: C.aux, dashed: true },
      { kind: "segment", from: "C", to: "Q", stroke: C.aux, dashed: true },
      { kind: "angleArc", at: "P", from: "A", to: "Q", r: 16, label: "90°", color: C.angle },
      { kind: "point", at: "P", color: C.orig, r: 4 },
      { kind: "point", at: "Q", color: C.rot, r: 4 },
      { kind: "label", at: "P", text: "P", dx: 0, dy: -4, color: C.orig },
      { kind: "label", at: "Q", text: "Q", dx: 6, dy: 0, color: C.rot },
      { kind: "lengthLabel", from: "A", to: "P", prefix: "AP=", digits: 2, color: C.orig },
      { kind: "lengthLabel", from: "P", to: "Q", prefix: "PQ=", digits: 2, color: C.rot },
      { kind: "lengthLabel", from: "B", to: "Q", prefix: "BQ=", digits: 2, color: C.aux },
    ],
  };
}

// moprpfmt-vzd5-2: 正方形 ABCD，E 在对角线 BD 上，CE 绕 C 逆时针 90° 得 CF。
function special_moprpfmt_vzd5_2() {
  return {
    viewBox: { w: 16, h: 8 },
    param: {
      name: "t", min: 0.05, max: 0.95, default: 0.5,
      label: "动点 E 在对角线 BD 上的位置 t",
    },
    points: { A: [3, 1], B: [9, 1], C: [9, 7], D: [3, 7] },
    computed: {
      E: { kind: "paramOnSegment", from: "B", to: "D" },
      F: { kind: "rotate", src: "E", center: "C", angleDeg: 90 },
    },
    render: [
      ...squareBase(),
      { kind: "segment", from: "B", to: "D", stroke: C.aux, dashed: true },
      { kind: "polygon", points: ["B", "C", "E"], fill: C.origFill, stroke: C.orig },
      { kind: "polygon", points: ["C", "D", "F"], fill: C.rotFill, stroke: C.rot },
      { kind: "segment", from: "C", to: "E", stroke: C.orig, width: 1.6 },
      { kind: "segment", from: "C", to: "F", stroke: C.rot, width: 1.6 },
      { kind: "angleArc", at: "C", from: "E", to: "F", r: 16, label: "90°", color: C.angle },
      { kind: "point", at: "E", color: C.orig, r: 4 },
      { kind: "point", at: "F", color: C.rot, r: 4 },
      { kind: "label", at: "E", text: "E", dx: 6, dy: 0, color: C.orig },
      { kind: "label", at: "F", text: "F", dx: 6, dy: 0, color: C.rot },
      { kind: "lengthLabel", from: "C", to: "E", prefix: "CE=", digits: 2, color: C.orig },
      { kind: "lengthLabel", from: "C", to: "F", prefix: "CF=", digits: 2, color: C.rot },
    ],
  };
}

// mopr6qcy-q19g-0: 正方形 ABCD，E 在 BC 上，BE 绕 B 顺时针旋转 90° 得 BF。
// BF ⊥ BE 且 BF = BE，所以 F 落在直线 AB 上（在 B 与 A 之间的方向）。
function special_mopr6qcy_q19g_0() {
  return {
    viewBox: { w: 15, h: 8 },
    param: {
      name: "t", min: 0.05, max: 0.95, default: 0.4,
      label: "动点 E 在 BC 上的位置 t",
    },
    points: { A: [7, 1], B: [13, 1], C: [13, 7], D: [7, 7] },
    computed: {
      E: { kind: "paramOnSegment", from: "B", to: "C" },
      // 顺时针视觉旋转 = 数学 +90°（因 SVG 翻 y）
      F: { kind: "rotate", src: "E", center: "B", angleDeg: 90 },
    },
    render: [
      ...squareBase(),
      { kind: "segment", from: "B", to: "E", stroke: C.orig, width: 1.6 },
      { kind: "segment", from: "B", to: "F", stroke: C.rot, width: 1.6 },
      { kind: "segment", from: "A", to: "E", stroke: C.aux, dashed: true },
      { kind: "segment", from: "A", to: "F", stroke: C.aux, dashed: true },
      { kind: "segment", from: "D", to: "F", stroke: C.aux, dashed: true },
      { kind: "angleArc", at: "B", from: "E", to: "F", r: 16, label: "90°", color: C.angle },
      { kind: "point", at: "E", color: C.orig, r: 4 },
      { kind: "point", at: "F", color: C.rot, r: 4 },
      { kind: "label", at: "E", text: "E", dx: 6, dy: 0, color: C.orig },
      { kind: "label", at: "F", text: "F", dx: 0, dy: -6, color: C.rot },
      { kind: "lengthLabel", from: "B", to: "E", prefix: "BE=", digits: 2, color: C.orig },
      { kind: "lengthLabel", from: "B", to: "F", prefix: "BF=", digits: 2, color: C.rot },
      { kind: "lengthLabel", from: "D", to: "F", prefix: "DF=", digits: 2, color: C.aux },
    ],
  };
}

// moprs7sk-y7pu-2: 正方形 ABCD，E 在对角线 BD 上，AE 绕 E 逆时针 90° 得 EF（外部）。
function special_moprs7sk_y7pu_2() {
  return {
    viewBox: { w: 16, h: 9 },
    param: {
      name: "t", min: 0.05, max: 0.95, default: 0.5,
      label: "动点 E 在对角线 BD 上的位置 t",
    },
    points: { A: [7, 1], B: [13, 1], C: [13, 7], D: [7, 7] },
    computed: {
      E: { kind: "paramOnSegment", from: "B", to: "D" },
      F: { kind: "rotate", src: "A", center: "E", angleDeg: -90 },
    },
    render: [
      ...squareBase(),
      { kind: "segment", from: "B", to: "D", stroke: C.aux, dashed: true },
      { kind: "segment", from: "A", to: "E", stroke: C.orig, width: 1.6 },
      { kind: "segment", from: "E", to: "F", stroke: C.rot, width: 1.6 },
      { kind: "segment", from: "A", to: "F", stroke: C.aux, dashed: true },
      { kind: "segment", from: "C", to: "F", stroke: C.aux, dashed: true },
      { kind: "angleArc", at: "E", from: "A", to: "F", r: 14, label: "90°", color: C.angle },
      { kind: "point", at: "E", color: C.orig, r: 4 },
      { kind: "point", at: "F", color: C.rot, r: 4 },
      { kind: "label", at: "E", text: "E", dx: 6, dy: 0, color: C.orig },
      { kind: "label", at: "F", text: "F", dx: 6, dy: 0, color: C.rot },
      { kind: "lengthLabel", from: "A", to: "E", prefix: "AE=", digits: 2, color: C.orig },
      { kind: "lengthLabel", from: "E", to: "F", prefix: "EF=", digits: 2, color: C.rot },
      { kind: "lengthLabel", from: "C", to: "F", prefix: "CF=", digits: 2, color: C.aux },
    ],
  };
}

// === 题目 → 生成器映射 ===
const PROBLEM_MAP = {
  // Group A: 正方形 + E 在 BC 上 + 绕 A 旋转 AE
  "bank-gen-mopr82h1-23mv-0": () => archetypeA({ moving: "E", rotated: "F" }),
  "bank-gen-mopr9fny-nb1e-0": () => archetypeA({ moving: "E", rotated: "F" }),
  "bank-gen-mopra1u1-wx5k-0": () => archetypeA({ moving: "E", rotated: "F" }),
  "bank-gen-moprbcvk-4m0z-0": () => archetypeA({ moving: "E", rotated: "F" }),
  "bank-gen-moprpfmt-vzd5-0": () => archetypeA({ moving: "E", rotated: "F" }),
  "bank-gen-moprq0y9-qq9x-0": () => archetypeA({ moving: "E", rotated: "F" }),
  "bank-gen-moprr2wd-g0bg-0": () => archetypeA({ moving: "E", rotated: "F" }),
  "bank-gen-moprs7sk-y7pu-0": () => archetypeA({ moving: "E", rotated: "F" }),
  "bank-gen-mopr6qcy-q19g-0": special_mopr6qcy_q19g_0,

  // Group B: 等腰直角 △ + D 在 AB + 绕 C 旋转 CD
  "bank-gen-mopmgjjk-1": () => archetypeB({ moving: "P", rotated: "Q" }),
  "bank-gen-mopr82h1-23mv-1": () => archetypeB({ moving: "D", rotated: "E" }),
  "bank-gen-mopr9fny-nb1e-1": () => archetypeB({ moving: "D", rotated: "E" }),
  "bank-gen-mopra1u1-wx5k-1": () => archetypeB({ moving: "D", rotated: "E" }),
  "bank-gen-moprbcvk-4m0z-1": () => archetypeB({ moving: "D", rotated: "E" }),
  "bank-gen-mopr6qcy-q19g-1": () => archetypeB({ moving: "D", rotated: "E" }),
  "bank-gen-moprpfmt-vzd5-1": () => archetypeB({ moving: "D", rotated: "E" }),
  "bank-gen-moprq0y9-qq9x-1": () => archetypeB({ moving: "D", rotated: "E" }),
  "bank-gen-moprr2wd-g0bg-1": () => archetypeB({ moving: "D", rotated: "E" }),
  "bank-gen-moprs7sk-y7pu-1": () => archetypeB({ moving: "D", rotated: "E" }),

  // Group C: 正方形 + P 在对角线 BD + 绕 A 旋转 AP
  "bank-gen-mopr82h1-23mv-2": () => archetypeC({ moving: "P", rotated: "Q" }),
  "bank-gen-mopr9fny-nb1e-2": () => archetypeC({ moving: "E", rotated: "F" }),
  "bank-gen-mopra1u1-wx5k-2": () => archetypeC({ moving: "E", rotated: "F" }),
  "bank-gen-moprq0y9-qq9x-2": () => archetypeC({ moving: "P", rotated: "Q" }),

  // Group D: 正方形 + P 在 CD + 绕 A 旋转 AP
  "bank-gen-moprbcvk-4m0z-2": () => archetypeD({ moving: "P", rotated: "Q" }),
  "bank-gen-moprr2wd-g0bg-2": () => archetypeD({ moving: "P", rotated: "Q" }),

  // 个别题目
  "bank-gen-mopmgjjk-2": special_mopmgjjk_2,
  "bank-gen-mopmh4ym-0": special_mopmh4ym_0,
  "bank-gen-mopmh4ym-1": special_mopmh4ym_1,
  "bank-gen-mopmh4ym-2": special_mopmh4ym_2,
  "bank-gen-mopmh4ym-3": special_mopmh4ym_3,
  "bank-gen-mopr6qcy-q19g-2": special_mopr6qcy_q19g_2,
  "bank-gen-moprnxo6-1eik-0": special_moprnxo6_1eik_0,
  "bank-gen-moprnxo6-1eik-1": special_moprnxo6_1eik_1,
  "bank-gen-moprnxo6-1eik-2": special_moprnxo6_1eik_2,
  "bank-gen-moprpfmt-vzd5-2": special_moprpfmt_vzd5_2,
  "bank-gen-moprs7sk-y7pu-2": special_moprs7sk_y7pu_2,
};

// === 主流程 ===
const bank = JSON.parse(fs.readFileSync(BANK_PATH, "utf8"));
let updated = 0;
let skipped = 0;
const missing = [];

for (const p of bank) {
  if (!(p.knowledge || []).includes("逆等线")) continue;
  // 跳过已经手工配好的示例题
  if (p.id === "bank-gen-mopmgjjk-0") {
    skipped += 1;
    continue;
  }
  const gen = PROBLEM_MAP[p.id];
  if (!gen) {
    missing.push(p.id);
    continue;
  }
  p.animation = gen();
  updated += 1;
}

// === 题面 vs 配置一致性审计 ===
// 题面里出现 "线段 XY 绕点 Z" 时，动画里至少要有一处 rotate 把中心设在 Z。
const mismatches = [];
for (const p of bank) {
  if (!(p.knowledge || []).includes("逆等线")) continue;
  if (!p.animation) continue;
  // 跳过预先手工配好的示例题（它有意改用绕 A 旋转来突出全等三角形，与题面字面不一致）
  if (p.id === "bank-gen-mopmgjjk-0") continue;
  const re = /线段\s*\$?([A-Z][A-Z]?)\$?\s*绕点\s*\$?([A-Z])\$?/g;
  const wantedCenters = new Set([...p.prompt.matchAll(re)].map(m => m[2]));
  if (wantedCenters.size === 0) continue;
  const actualCenters = new Set(
    Object.values(p.animation.computed || {})
      .filter(c => c.kind === "rotate")
      .map(c => c.center)
  );
  for (const c of wantedCenters) {
    if (!actualCenters.has(c)) {
      mismatches.push(`${p.id}: prompt 要求绕 ${c}，但 anim 旋转中心是 [${[...actualCenters].join(",")}]`);
    }
  }
}

fs.writeFileSync(BANK_PATH, JSON.stringify(bank, null, 2) + "\n");
console.log(`updated=${updated} skipped=${skipped} missing=${missing.length}`);
if (missing.length) console.log("missing:", missing.join(", "));
if (mismatches.length) {
  console.log("ROTATION CENTER MISMATCHES:");
  for (const m of mismatches) console.log("  " + m);
  process.exit(1);
}
console.log("rotation-center audit: OK");
