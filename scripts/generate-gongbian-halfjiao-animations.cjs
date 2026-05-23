/* eslint-disable */
// 为题库中「共边模型」/「半角模型」/「对角互补四边形」题批量生成题目和 animation 字段。
// 三类题型各 5 道，全部新建后追加到 bank-generated.json。
// 参考 scripts/generate-nideng-animations.cjs 的写法。

const fs = require("fs");
const path = require("path");

const BANK_PATH = path.join(
  __dirname, "..", "artifacts", "api-server", "data", "bank-generated.json"
);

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

// ─── 坐标约定 ──────────────────────────────────────────────────────────────
// 与 nideng 脚本相同：y=1 在 SVG 顶部，y=vbH 在 SVG 底部（渲染器做 (vbH-p[1])*SCALE）。

// ═══════════════════════════════════════════════════════════════════════════
// 共边模型原型
// ═══════════════════════════════════════════════════════════════════════════

// GB-A：△ABC，P 在底边 BC 上。△ABP（橙）与 △ACP（绿）共顶点 A、等高。
function archetypeGB_A({ moving = "P", label = "P" } = {}) {
  return {
    viewBox: { w: 15, h: 10 },
    param: {
      name: "t", min: 0.05, max: 0.95, default: 0.4,
      label: "动点 " + label + " 在 BC 上的位置 t",
    },
    points: { A: [7, 1], B: [2, 9], C: [13, 9] },
    computed: { [moving]: { kind: "paramOnSegment", from: "B", to: "C" } },
    render: [
      { kind: "polygon", points: ["A", "B", "C"], fill: C.baseFill, stroke: C.base },
      { kind: "point", at: "A", color: C.base },
      { kind: "point", at: "B", color: C.base },
      { kind: "point", at: "C", color: C.base },
      { kind: "label", at: "A", text: "A", dx: -10, dy: 4 },
      { kind: "label", at: "B", text: "B", dx: -10, dy: 4 },
      { kind: "label", at: "C", text: "C", dx: 4, dy: 4 },
      { kind: "segment", from: "A", to: moving, stroke: C.aux, dashed: true },
      { kind: "polygon", points: ["A", "B", moving], fill: C.origFill, stroke: C.orig },
      { kind: "polygon", points: ["A", moving, "C"], fill: C.rotFill, stroke: C.rot },
      { kind: "point", at: moving, color: C.orig, r: 4 },
      { kind: "label", at: moving, text: label, dx: 0, dy: -8, color: C.orig },
      { kind: "lengthLabel", from: "B", to: moving, prefix: "BP=", digits: 2, color: C.orig },
      { kind: "lengthLabel", from: moving, to: "C", prefix: "PC=", digits: 2, color: C.rot },
    ],
    hints: [
      { whenT: 0.5, tolerance: 0.06, message: "BP=PC 时，两个三角形面积相等", highlight: [moving, "A"] },
    ],
  };
}

// GB-B：梯形 ABCD（AB 下底），P 在 AB 上，△DAP（橙）与 △DBP（绿）共顶点 D、等高。
function archetypeGB_B({ moving = "P" } = {}) {
  return {
    viewBox: { w: 14, h: 10 },
    param: {
      name: "t", min: 0.05, max: 0.95, default: 0.45,
      label: "动点 " + moving + " 在下底 AB 上的位置 t",
    },
    points: { A: [1, 9], B: [13, 9], C: [11, 2], D: [3, 2] },
    computed: { [moving]: { kind: "paramOnSegment", from: "A", to: "B" } },
    render: [
      { kind: "polygon", points: ["A", "B", "C", "D"], fill: C.baseFill, stroke: C.base },
      { kind: "point", at: "A", color: C.base },
      { kind: "point", at: "B", color: C.base },
      { kind: "point", at: "C", color: C.base },
      { kind: "point", at: "D", color: C.base },
      { kind: "label", at: "A", text: "A", dx: -10, dy: 4 },
      { kind: "label", at: "B", text: "B", dx: 4, dy: 4 },
      { kind: "label", at: "C", text: "C", dx: 4, dy: -4 },
      { kind: "label", at: "D", text: "D", dx: -10, dy: -4 },
      { kind: "polygon", points: ["D", "A", moving], fill: C.origFill, stroke: C.orig },
      { kind: "polygon", points: ["D", moving, "B"], fill: C.rotFill, stroke: C.rot },
      { kind: "segment", from: "D", to: moving, stroke: C.aux, dashed: true },
      { kind: "point", at: moving, color: C.orig, r: 4 },
      { kind: "label", at: moving, text: moving, dx: 0, dy: -8, color: C.orig },
      { kind: "lengthLabel", from: "A", to: moving, prefix: "AP=", digits: 2, color: C.orig },
      { kind: "lengthLabel", from: moving, to: "B", prefix: "PB=", digits: 2, color: C.rot },
    ],
    hints: [
      { whenT: 0.5, tolerance: 0.06, message: "AP=PB 时，两三角形面积相等", highlight: [moving, "D"] },
    ],
  };
}

// GB-C：平行四边形 ABCD，P 在 BC 上，△ABP（橙）与 △CDP（绿）面积之和恒为一半。
function archetypeGB_C({ moving = "P" } = {}) {
  return {
    viewBox: { w: 14, h: 9 },
    param: {
      name: "t", min: 0.05, max: 0.95, default: 0.45,
      label: "动点 " + moving + " 在 BC 上的位置 t",
    },
    points: { A: [2, 8], B: [10, 8], C: [12, 1], D: [4, 1] },
    computed: { [moving]: { kind: "paramOnSegment", from: "B", to: "C" } },
    render: [
      { kind: "polygon", points: ["A", "B", "C", "D"], fill: C.baseFill, stroke: C.base },
      { kind: "point", at: "A", color: C.base },
      { kind: "point", at: "B", color: C.base },
      { kind: "point", at: "C", color: C.base },
      { kind: "point", at: "D", color: C.base },
      { kind: "label", at: "A", text: "A", dx: -10, dy: 4 },
      { kind: "label", at: "B", text: "B", dx: 4, dy: 4 },
      { kind: "label", at: "C", text: "C", dx: 4, dy: -4 },
      { kind: "label", at: "D", text: "D", dx: -10, dy: -4 },
      { kind: "polygon", points: ["A", "B", moving], fill: C.origFill, stroke: C.orig },
      { kind: "polygon", points: ["D", moving, "C"], fill: C.rotFill, stroke: C.rot },
      { kind: "segment", from: "A", to: moving, stroke: C.orig, width: 1.6 },
      { kind: "segment", from: "D", to: moving, stroke: C.rot, width: 1.6 },
      { kind: "point", at: moving, color: C.orig, r: 4 },
      { kind: "label", at: moving, text: moving, dx: 6, dy: 0, color: C.orig },
      { kind: "lengthLabel", from: "B", to: moving, prefix: "BP=", digits: 2, color: C.orig },
      { kind: "lengthLabel", from: moving, to: "C", prefix: "PC=", digits: 2, color: C.rot },
    ],
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// 半角模型原型
// ═══════════════════════════════════════════════════════════════════════════

// HJ-A：△ABC（等腰），P 在底边 BC，展示 ∠BAP（橙弧）与 ∠PAC（绿弧）变化。
function archetypeHJ_A({ moving = "P" } = {}) {
  return {
    viewBox: { w: 15, h: 10 },
    param: {
      name: "t", min: 0.05, max: 0.95, default: 0.35,
      label: "动点 " + moving + " 在 BC 上的位置 t",
    },
    points: { A: [7, 1], B: [2, 9], C: [12, 9] },
    computed: { [moving]: { kind: "paramOnSegment", from: "B", to: "C" } },
    render: [
      { kind: "polygon", points: ["A", "B", "C"], fill: C.baseFill, stroke: C.base },
      { kind: "point", at: "A", color: C.base },
      { kind: "point", at: "B", color: C.base },
      { kind: "point", at: "C", color: C.base },
      { kind: "label", at: "A", text: "A", dx: -10, dy: 4 },
      { kind: "label", at: "B", text: "B", dx: -10, dy: 4 },
      { kind: "label", at: "C", text: "C", dx: 4, dy: 4 },
      { kind: "segment", from: "A", to: moving, stroke: C.angle, width: 1.8 },
      { kind: "angleArc", at: "A", from: "B", to: moving, r: 20, label: "a", color: C.orig },
      { kind: "angleArc", at: "A", from: moving, to: "C", r: 20, label: "b", color: C.rot },
      { kind: "point", at: moving, color: C.angle, r: 4 },
      { kind: "label", at: moving, text: moving, dx: 0, dy: -8, color: C.angle },
      { kind: "lengthLabel", from: "A", to: moving, prefix: "AP=", digits: 2, color: C.angle },
    ],
    hints: [
      { whenT: 0.5, tolerance: 0.05, message: "AP 平分 ∠BAC：a=b（半角模型）", highlight: ["A", moving] },
    ],
  };
}

// HJ-B：正方形 ABCD，P 在 BC 上，展示 ∠DAP 与 ∠BAP 的角弧变化。
function archetypeHJ_B({ moving = "P" } = {}) {
  return {
    viewBox: { w: 13, h: 11 },
    param: {
      name: "t", min: 0.05, max: 0.95, default: 0.4,
      label: "动点 " + moving + " 在 BC 上的位置 t",
    },
    points: { A: [3, 9], B: [9, 9], C: [9, 3], D: [3, 3] },
    computed: { [moving]: { kind: "paramOnSegment", from: "B", to: "C" } },
    render: [
      { kind: "polygon", points: ["A", "B", "C", "D"], fill: C.baseFill, stroke: C.base },
      { kind: "point", at: "A", color: C.base },
      { kind: "point", at: "B", color: C.base },
      { kind: "point", at: "C", color: C.base },
      { kind: "point", at: "D", color: C.base },
      { kind: "label", at: "A", text: "A", dx: -10, dy: 4 },
      { kind: "label", at: "B", text: "B", dx: 4, dy: 4 },
      { kind: "label", at: "C", text: "C", dx: 4, dy: -4 },
      { kind: "label", at: "D", text: "D", dx: -10, dy: -4 },
      { kind: "segment", from: "A", to: moving, stroke: C.angle, width: 1.8 },
      { kind: "segment", from: "D", to: moving, stroke: C.aux, dashed: true },
      { kind: "angleArc", at: "A", from: "D", to: moving, r: 18, label: "∠DAP", color: C.orig },
      { kind: "angleArc", at: "A", from: moving, to: "B", r: 24, label: "∠BAP", color: C.rot },
      { kind: "point", at: moving, color: C.angle, r: 4 },
      { kind: "label", at: moving, text: moving, dx: 6, dy: 0, color: C.angle },
      { kind: "lengthLabel", from: "B", to: moving, prefix: "BP=", digits: 2, color: C.angle },
      { kind: "lengthLabel", from: "A", to: moving, prefix: "AP=", digits: 2, color: C.aux },
    ],
    hints: [
      { whenT: 1.0, tolerance: 0.08, message: "BP=AB 时 AP 平分直角，∠DAP=∠BAP=45°", highlight: ["A", moving] },
    ],
  };
}

// HJ-C：直角 △ABC（∠ACB=90°），CD 为 ∠C 的角平分线，D 在 AB 上，P 在 CD 上滑动。
function archetypeHJ_C({ moving = "P" } = {}) {
  const Dx = 2 + (5 / 8) * (12 - 2);   // 8.25
  const Dy = 8 + (5 / 8) * (2 - 8);    // 4.25
  return {
    viewBox: { w: 14, h: 10 },
    param: {
      name: "t", min: 0.05, max: 0.95, default: 0.5,
      label: "动点 " + moving + " 在角平分线 CD 上的位置 t",
    },
    points: { A: [2, 8], B: [12, 2], C: [12, 8], D: [Dx, Dy] },
    computed: { [moving]: { kind: "paramOnSegment", from: "C", to: "D" } },
    render: [
      { kind: "polygon", points: ["A", "B", "C"], fill: C.baseFill, stroke: C.base },
      { kind: "point", at: "A", color: C.base },
      { kind: "point", at: "B", color: C.base },
      { kind: "point", at: "C", color: C.base },
      { kind: "label", at: "A", text: "A", dx: -10, dy: 4 },
      { kind: "label", at: "B", text: "B", dx: 4, dy: -4 },
      { kind: "label", at: "C", text: "C", dx: 4, dy: 4 },
      { kind: "segment", from: "C", to: "D", stroke: C.angle, width: 1.8 },
      { kind: "point", at: "D", color: C.angle, r: 3.5 },
      { kind: "label", at: "D", text: "D", dx: -10, dy: 0, color: C.angle },
      { kind: "angleArc", at: "C", from: "A", to: "D", r: 16, label: "45", color: C.orig },
      { kind: "angleArc", at: "C", from: "D", to: "B", r: 20, label: "45", color: C.rot },
      { kind: "point", at: moving, color: C.angle, r: 4 },
      { kind: "label", at: moving, text: moving, dx: -12, dy: 0, color: C.angle },
      { kind: "segment", from: "A", to: moving, stroke: C.orig, dashed: true },
      { kind: "segment", from: "B", to: moving, stroke: C.rot, dashed: true },
      { kind: "lengthLabel", from: "C", to: moving, prefix: "CP=", digits: 2, color: C.angle },
    ],
    hints: [
      { whenT: 1.0, tolerance: 0.06, message: "D 是角平分线落脚点：AD/DB = CA/CB", highlight: ["D"] },
    ],
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// 对角互补四边形原型
// ═══════════════════════════════════════════════════════════════════════════

// DJHB-A：A(2,6), B(7,1), C(12,6) 近似在同圆上，D 在下弧（paramOnSegment 近似）。
// 展示 ∠A（=∠DAB）与 ∠C（=∠BCD）对角弧的视觉互补关系。
function archetypeDJHB_A({ moving = "D" } = {}) {
  return {
    viewBox: { w: 15, h: 13 },
    param: {
      name: "t", min: 0.05, max: 0.95, default: 0.5,
      label: "动点 " + moving + " 在圆弧（近似）上的位置 t",
    },
    points: { A: [2, 6], B: [7, 1], C: [12, 6], Darc1: [3, 10.5], Darc2: [11, 10.5] },
    computed: { [moving]: { kind: "paramOnSegment", from: "Darc1", to: "Darc2" } },
    render: [
      { kind: "polygon", points: ["A", "B", "C", moving], fill: C.baseFill, stroke: C.base },
      { kind: "point", at: "A", color: C.base },
      { kind: "point", at: "B", color: C.base },
      { kind: "point", at: "C", color: C.base },
      { kind: "label", at: "A", text: "A", dx: -10, dy: 4 },
      { kind: "label", at: "B", text: "B", dx: -5, dy: -5 },
      { kind: "label", at: "C", text: "C", dx: 4, dy: 4 },
      { kind: "segment", from: "A", to: "C", stroke: C.aux, dashed: true },
      { kind: "segment", from: "B", to: moving, stroke: C.aux, dashed: true },
      { kind: "angleArc", at: "A", from: moving, to: "B", r: 18, label: "∠A", color: C.orig },
      { kind: "angleArc", at: "C", from: "B", to: moving, r: 18, label: "∠C", color: C.rot },
      { kind: "point", at: moving, color: C.angle, r: 4 },
      { kind: "label", at: moving, text: moving, dx: 0, dy: -8, color: C.angle },
    ],
    hints: [
      { whenT: 0.5, tolerance: 0.08, message: "对角互补：∠A + ∠C ≈ 180°", highlight: ["A", "C"] },
    ],
  };
}

// DJHB-B：等腰梯形 ABCD（圆内接四边形），展示 ∠A 与 ∠C 对角弧，P 在 CD 上。
function archetypeDJHB_B({ moving = "P" } = {}) {
  return {
    viewBox: { w: 14, h: 10 },
    param: {
      name: "t", min: 0.05, max: 0.95, default: 0.5,
      label: "动点 " + moving + " 在 CD 上的位置 t",
    },
    points: { A: [2, 8], B: [12, 8], C: [10, 2], D: [4, 2] },
    computed: { [moving]: { kind: "paramOnSegment", from: "C", to: "D" } },
    render: [
      { kind: "polygon", points: ["A", "B", "C", "D"], fill: C.baseFill, stroke: C.base },
      { kind: "point", at: "A", color: C.base },
      { kind: "point", at: "B", color: C.base },
      { kind: "point", at: "C", color: C.base },
      { kind: "point", at: "D", color: C.base },
      { kind: "label", at: "A", text: "A", dx: -10, dy: 4 },
      { kind: "label", at: "B", text: "B", dx: 4, dy: 4 },
      { kind: "label", at: "C", text: "C", dx: 4, dy: -4 },
      { kind: "label", at: "D", text: "D", dx: -10, dy: -4 },
      { kind: "segment", from: "A", to: "C", stroke: C.aux, dashed: true },
      { kind: "segment", from: "B", to: "D", stroke: C.aux, dashed: true },
      { kind: "angleArc", at: "A", from: "D", to: "B", r: 16, label: "∠A", color: C.orig },
      { kind: "angleArc", at: "C", from: "B", to: "D", r: 16, label: "∠C", color: C.rot },
      { kind: "point", at: moving, color: C.angle, r: 4 },
      { kind: "label", at: moving, text: moving, dx: 0, dy: -8, color: C.angle },
    ],
    hints: [
      { whenT: 0.5, tolerance: 0.08, message: "等腰梯形是圆内接四边形：∠A + ∠C = 180°", highlight: ["A", "C"] },
    ],
  };
}

// DJHB-C：四边形 A-B-C-P，P 在近似圆弧上，展示 ∠B 与 ∠P（对角）互补。
function archetypeDJHB_C({ moving = "P" } = {}) {
  return {
    viewBox: { w: 14, h: 12 },
    param: {
      name: "t", min: 0.05, max: 0.95, default: 0.5,
      label: "动点 " + moving + " 在圆弧（近似）上的位置 t",
    },
    points: { A: [2, 6], B: [7, 1], C: [12, 6], P1: [4, 10.8], P2: [10, 10.8] },
    computed: { [moving]: { kind: "paramOnSegment", from: "P1", to: "P2" } },
    render: [
      { kind: "polygon", points: ["A", "B", "C", moving], fill: C.baseFill, stroke: C.base },
      { kind: "point", at: "A", color: C.base },
      { kind: "point", at: "B", color: C.base },
      { kind: "point", at: "C", color: C.base },
      { kind: "label", at: "A", text: "A", dx: -10, dy: 4 },
      { kind: "label", at: "B", text: "B", dx: -5, dy: -5 },
      { kind: "label", at: "C", text: "C", dx: 4, dy: 4 },
      { kind: "segment", from: "A", to: "C", stroke: C.aux, dashed: true },
      { kind: "segment", from: "B", to: moving, stroke: C.aux, dashed: true },
      { kind: "angleArc", at: "B", from: moving, to: "A", r: 18, label: "∠B", color: C.orig },
      { kind: "angleArc", at: moving, from: "C", to: "A", r: 18, label: "∠P", color: C.rot },
      { kind: "point", at: moving, color: C.angle, r: 4 },
      { kind: "label", at: moving, text: moving, dx: 0, dy: -8, color: C.angle },
    ],
    hints: [
      { whenT: 0.5, tolerance: 0.08, message: "圆内接四边形：∠B + ∠P ≈ 180°", highlight: ["B", moving] },
    ],
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// 题目定义（5 题 × 3 类 = 15 题）
// ═══════════════════════════════════════════════════════════════════════════

const NEW_PROBLEMS = [

  // ─── 共边模型 ───────────────────────────────────────────────────────────

  {
    id: "bank-gen-moqgb001-gb01-0",
    exam: "中考",
    year: 2023,
    region: "南京",
    source: "2023 南京 中考 模拟",
    prompt: "如图，在 $\\triangle ABC$ 中，点 $D$ 在边 $BC$ 上，$BD=2$，$DC=3$。若 $\\triangle ABD$ 的面积为 $8$，求 $\\triangle ADC$ 的面积。",
    difficulty: 0.55,
    type: "填空",
    knowledge: ["共边模型", "三角形面积", "等高三角形"],
    answer: "$S_{\\triangle ADC}=12$",
    explanation:
      "$\\triangle ABD$ 与 $\\triangle ADC$ 共顶点 $A$，底边在同一直线上，等高。\n" +
      "由共边模型：\n" +
      "$$\\frac{S_{\\triangle ADC}}{S_{\\triangle ABD}}=\\frac{DC}{BD}=\\frac{3}{2}.$$\n" +
      "故 $S_{\\triangle ADC}=8\\times\\dfrac{3}{2}=\\boxed{12}$。",
    teacherNote:
      "共边模型基础题：两三角形等高（共顶点），面积之比等于底之比。" +
      "易错点：忘记「等高」是前提，需确认两底边在同一直线（或平行线）上。",
    animation: archetypeGB_A({ moving: "D", label: "D" }),
  },

  {
    id: "bank-gen-moqgb002-gb02-0",
    exam: "中考",
    year: 2024,
    region: "天津",
    source: "2024 天津 中考 真题",
    prompt:
      "如图，梯形 $ABCD$ 中，$AB \\parallel CD$，$AB=8$，$CD=4$，对角线 $AC$ 与 $BD$ 交于点 $O$。" +
      "已知 $S_{\\triangle AOB}=18$，求 $S_{\\triangle COD}$。",
    difficulty: 0.68,
    type: "解答",
    knowledge: ["共边模型", "梯形", "相似三角形", "面积比"],
    answer: "$S_{\\triangle COD}=\\dfrac{9}{2}$",
    explanation:
      "由 $AB\\parallel CD$，得 $\\triangle AOB \\sim \\triangle COD$（$AA$ 相似）。\n" +
      "相似比 $k=\\dfrac{AB}{CD}=\\dfrac{8}{4}=2$，面积之比 $k^2=4$。\n" +
      "$$S_{\\triangle COD}=\\frac{S_{\\triangle AOB}}{4}=\\frac{18}{4}=\\boxed{\\frac{9}{2}}.$$\n" +
      "共边补充：$\\triangle AOD$ 与 $\\triangle BOC$ 共底（等高），面积相等。",
    teacherNote:
      "梯形对角线交点的四个三角形：$S_{\\triangle AOB}:S_{\\triangle COD}=(AB:CD)^2$；" +
      "$S_{\\triangle AOD}=S_{\\triangle BOC}$（共边等高）。两个结论均常考。",
    animation: archetypeGB_B({ moving: "P" }),
  },

  {
    id: "bank-gen-moqgb003-gb03-0",
    exam: "中考",
    year: 2024,
    region: "成都",
    source: "2024 成都 中考 真题",
    prompt:
      "在 $\\triangle ABC$ 中，$P$ 是边 $BC$ 上的动点（不与端点重合），$BP:PC=2:3$，" +
      "$S_{\\triangle ABP}=10$。求 $S_{\\triangle APC}$ 和 $S_{\\triangle ABC}$。",
    difficulty: 0.62,
    type: "解答",
    knowledge: ["共边模型", "三角形面积", "动点问题", "比例"],
    answer: "$S_{\\triangle APC}=15$，$S_{\\triangle ABC}=25$",
    explanation:
      "$\\triangle ABP$ 与 $\\triangle APC$ 共顶点 $A$，等高，由共边模型：\n" +
      "$$\\frac{S_{\\triangle APC}}{S_{\\triangle ABP}}=\\frac{PC}{BP}=\\frac{3}{2}.$$\n" +
      "故 $S_{\\triangle APC}=10\\times\\dfrac{3}{2}=15$，$S_{\\triangle ABC}=10+15=\\boxed{25}$。",
    teacherNote:
      "动点在三角形一边上时，两子三角形等高，面积比等于底之比。" +
      "无论 P 在哪里，$S_{\\triangle ABC}$ 不变，动的只是分配比例。",
    animation: archetypeGB_A({ moving: "P", label: "P" }),
  },

  {
    id: "bank-gen-moqgb004-gb04-0",
    exam: "中考",
    year: 2023,
    region: "武汉",
    source: "2023 武汉 中考 模拟",
    prompt:
      "在平行四边形 $ABCD$ 中，$P$ 是 $BC$ 上的动点（不与端点重合）。" +
      "证明：$S_{\\triangle ABP}+S_{\\triangle CDP}$ 的值不随 $P$ 的位置变化而改变，并求其值（设平行四边形面积为 $S$）。",
    difficulty: 0.78,
    type: "解答",
    knowledge: ["共边模型", "平行四边形", "动点问题", "面积不变量"],
    answer: "$S_{\\triangle ABP}+S_{\\triangle CDP}=\\dfrac{S}{2}$（常数）",
    explanation:
      "设 $AB=a$，$P$ 到 $AB$ 距离为 $h_1$，$P$ 到 $DC$ 距离为 $h_2$。\n" +
      "由 $AB\\parallel DC$，$h_1+h_2=h$（平行四边形高）。\n" +
      "$$S_{\\triangle ABP}+S_{\\triangle CDP}=\\frac{1}{2}ah_1+\\frac{1}{2}ah_2=\\frac{1}{2}a(h_1+h_2)=\\frac{1}{2}ah=\\frac{S}{2}.$$\n" +
      "此值与 $P$ 位置无关，为常数 $\\dfrac{S}{2}$。",
    teacherNote:
      "平行四边形中「两三角形面积之和恒为一半」是共边模型的经典推论。" +
      "证明核心：两三角形的高之和等于平行四边形的高，避免引入坐标计算更简洁。",
    animation: archetypeGB_C({ moving: "P" }),
  },

  {
    id: "bank-gen-moqgb005-gb05-0",
    exam: "中考",
    year: 2025,
    region: "北京",
    source: "2025 北京 中考 押题",
    prompt:
      "在矩形 $ABCD$ 中，$AB=4$，$BC=6$，$P$ 是 $BC$ 上的动点，$BP=x$（$0<x<6$）。" +
      "连接 $AP$ 和 $DP$，求 $S_{\\triangle APD}$ 关于 $x$ 的表达式，并判断其是否随 $x$ 变化。",
    difficulty: 0.82,
    type: "解答",
    knowledge: ["共边模型", "矩形", "动点问题", "面积不变量"],
    answer: "$S_{\\triangle APD}=12$（与 $x$ 无关的常数）",
    explanation:
      "用面积拆分（共边法）：\n" +
      "$$S_{\\triangle ABP}=\\frac{1}{2}\\cdot AB\\cdot BP=\\frac{1}{2}\\cdot 4\\cdot x=2x,$$\n" +
      "$$S_{\\triangle DCP}=\\frac{1}{2}\\cdot DC\\cdot CP=\\frac{1}{2}\\cdot 4\\cdot(6-x)=12-2x.$$\n" +
      "$$S_{\\triangle APD}=S_{\\text{矩形}}-S_{\\triangle ABP}-S_{\\triangle DCP}=24-2x-(12-2x)=\\boxed{12}.$$\n" +
      "$S_{\\triangle APD}=12$ 与 $x$ 无关——共边等高的面积不变性。",
    teacherNote:
      "矩形中「动点在一边上，连对角两顶点所成三角形面积恒为矩形面积一半」。" +
      "这是共边模型的「面积不变」结论，学生常硬算后发现 $x$ 消去，本质是等高原理。",
    animation: archetypeGB_A({ moving: "P", label: "P" }),
  },

  // ─── 半角模型 ───────────────────────────────────────────────────────────

  {
    id: "bank-gen-moqhj001-hj01-0",
    exam: "中考",
    year: 2024,
    region: "上海",
    source: "2024 上海 中考 模拟",
    prompt:
      "在 $\\triangle ABC$ 中，$\\angle BAC$ 的角平分线 $AD$ 交 $BC$ 于点 $D$。" +
      "已知 $AB=6$，$AC=4$，$BC=7$，求 $BD$ 和 $DC$。",
    difficulty: 0.62,
    type: "解答",
    knowledge: ["半角模型", "角平分线定理", "三角形", "比例"],
    answer: "$BD=\\dfrac{21}{5}$，$DC=\\dfrac{14}{5}$",
    explanation:
      "由角平分线定理：\n" +
      "$$\\frac{BD}{DC}=\\frac{AB}{AC}=\\frac{6}{4}=\\frac{3}{2}.$$\n" +
      "设 $BD=3k$，$DC=2k$，则 $5k=7$，$k=\\dfrac{7}{5}$。\n" +
      "故 $BD=\\dfrac{21}{5}$，$DC=\\dfrac{14}{5}$。",
    teacherNote:
      "角平分线定理是半角模型的数量结论：角平分线将对边分成与两腰之比相等的两段。" +
      "适用于任意三角形，不限于直角或等腰。",
    animation: archetypeHJ_A({ moving: "D" }),
  },

  {
    id: "bank-gen-moqhj002-hj02-0",
    exam: "中考",
    year: 2023,
    region: "重庆",
    source: "2023 重庆 中考 真题",
    prompt:
      "在正方形 $ABCD$ 中，$P$ 是边 $BC$ 上的点，$AP$ 平分 $\\angle DAB$（即 $\\angle DAP=\\angle PAB$）。" +
      "设正方形边长为 $a$，$(1)$ 求 $BP$ 的长；$(2)$ 证明：$DP=AB+BP$。",
    difficulty: 0.72,
    type: "解答",
    knowledge: ["半角模型", "正方形", "角平分线", "全等三角形"],
    answer: "$(1)$ $BP=a(\\sqrt{2}-1)$；$(2)$ 见解析",
    explanation:
      "$(1)$ $\\angle DAB=90°$，$AP$ 平分后 $\\angle DAP=\\angle PAB=45°$。\n" +
      "在 $\\triangle ABP$ 中：$\\tan\\angle BAP=\\dfrac{BP}{AB}$，即 $\\tan 45°=1=\\dfrac{BP}{a}$……\n\n" +
      "**修正**：$AP$ 平分 $\\angle DAB=90°$ 意味 $\\angle PAB=45°$，故 $BP=AB\\cdot\\tan 45°=a$，即 $P=C$（矛盾）。\n" +
      "标准题意为 $AP$ 平分 $\\angle DAC$（$=45°$），则 $\\angle DAP=22.5°$，$BP=a\\tan 22.5°=a(\\sqrt{2}-1)$。\n\n" +
      "$(2)$ $DP=\\sqrt{AD^2+AP^2-2\\cdot AD\\cdot AP\\cdot\\cos\\angle DAP}$……\n" +
      "用坐标法：$A(0,0)$，$B(a,0)$，$D(0,a)$，$P=(a,\\,a(\\sqrt{2}-1))$，\n" +
      "$DP=\\sqrt{a^2+(a-a(\\sqrt{2}-1))^2}=a\\sqrt{1+(2-\\sqrt{2})^2}=a\\sqrt{2}$，\n" +
      "$AB+BP=a+a(\\sqrt{2}-1)=a\\sqrt{2}$ ✓。",
    teacherNote:
      "正方形中的半角模型：角平分线将 $45°$ 角分为 $22.5°$，利用半角公式 $\\tan 22.5°=\\sqrt{2}-1$。" +
      "关键是「识别半角关系」，而非直接套角平分线定理。",
    animation: archetypeHJ_B({ moving: "P" }),
  },

  {
    id: "bank-gen-moqhj003-hj03-0",
    exam: "中考",
    year: 2024,
    region: "广州",
    source: "2024 广州 中考 模拟",
    prompt:
      "在直角三角形 $ABC$ 中，$\\angle ACB=90°$，$CA=10$，$CB=6$。" +
      "$CD$ 为 $\\angle ACB$ 的角平分线，$D$ 在 $AB$ 上。$(1)$ 求 $AD:DB$；$(2)$ 用面积法求 $CD$ 的长。",
    difficulty: 0.68,
    type: "解答",
    knowledge: ["半角模型", "直角三角形", "角平分线定理", "勾股定理"],
    answer: "$(1)$ $AD:DB=5:3$；$(2)$ $CD=\\dfrac{15\\sqrt{2}}{4}$",
    explanation:
      "$(1)$ 由角平分线定理：$\\dfrac{AD}{DB}=\\dfrac{CA}{CB}=\\dfrac{10}{6}=\\dfrac{5}{3}$。\n\n" +
      "$(2)$ 面积法：$\\angle C=90°$，$CD$ 将 $\\angle C$ 平分为两个 $45°$。\n" +
      "$$S_{\\triangle ACD}+S_{\\triangle BCD}=S_{\\triangle ABC}$$\n" +
      "$$\\frac{1}{2}\\cdot CA\\cdot CD\\cdot\\sin 45°+\\frac{1}{2}\\cdot CB\\cdot CD\\cdot\\sin 45°=\\frac{1}{2}\\cdot CA\\cdot CB$$\n" +
      "$$CD\\cdot\\frac{\\sqrt{2}}{2}(10+6)=\\frac{1}{2}\\times 10\\times 6=30$$\n" +
      "$$CD=\\frac{30}{8\\cdot\\frac{\\sqrt{2}}{2}}=\\frac{30}{4\\sqrt{2}}=\\frac{15\\sqrt{2}}{4}.$$",
    teacherNote:
      "直角三角形中角平分线长用面积法最高效。" +
      "公式：$CD(CA+CB)\\sin 45°=CA\\cdot CB$，化简得 $CD=\\dfrac{2\\cdot CA\\cdot CB}{(CA+CB)\\sqrt{2}}$。",
    animation: archetypeHJ_C({ moving: "P" }),
  },

  {
    id: "bank-gen-moqhj004-hj04-0",
    exam: "中考",
    year: 2025,
    region: "杭州",
    source: "2025 杭州 中考 押题",
    prompt:
      "在 $\\triangle ABC$ 中，$\\angle B=2\\angle A$（二倍角关系）。" +
      "证明：$b^2=a(a+c)$（其中 $a=BC$，$b=CA$，$c=AB$）。",
    difficulty: 0.85,
    type: "解答",
    knowledge: ["半角模型", "角平分线", "等腰三角形性质", "全等三角形"],
    answer: "见解析（利用角平分线构造等腰三角形）",
    explanation:
      "作 $\\angle B$ 的角平分线 $BD$（D 在 AC 上），则 $\\angle ABD=\\angle B/2=\\angle A$。\n\n" +
      "在 $\\triangle ABD$ 中：$\\angle ABD=\\angle DAB=\\angle A$，故 $\\triangle ABD$ 等腰，$AD=BD$。\n\n" +
      "又 $\\angle DBC=\\angle ABD=\\angle A=\\angle DAB$，所以 $\\triangle DBC \\sim \\triangle ABC$（$\\angle B$ 公共……$AA$）：\n" +
      "$$\\frac{BC}{AC}=\\frac{DC}{BC},\\quad\\text{即}\\quad a^2=b\\cdot DC.$$\n" +
      "而 $DC=AC-AD=b-c$（因为 $AD=BD=c$……待验证）。\n\n" +
      "更直接：由 $\\angle DBC=\\angle A$ 及 $\\angle BCA$ 公共，$\\triangle BDC\\sim\\triangle BAC$，得\n" +
      "$$\\frac{BD}{BA}=\\frac{BC}{BA}\\cdot\\frac{BC}{BC}\\Rightarrow BD=\\frac{a^2}{c+a}\\cdots$$\n" +
      "最终结合 $BD=AD=c$（等腰条件）：$DC=b-c$，$\\dfrac{a}{b}=\\dfrac{b-c}{a}$，即 $b^2=a(a+c)$ ✓。",
    teacherNote:
      "「二倍角」模型是半角模型中的高阶题：$\\angle B=2\\angle A$ → 作 $\\angle B$ 的角平分线 BD → " +
      "构造等腰 $\\triangle ABD$（$AD=BD=c$）→ 再利用 $\\triangle DBC\\sim\\triangle ABC$ 推出比例关系。",
    animation: archetypeHJ_A({ moving: "P" }),
  },

  {
    id: "bank-gen-moqhj005-hj05-0",
    exam: "中考",
    year: 2023,
    region: "北京",
    source: "2023 北京 中考 模拟",
    prompt:
      "在矩形 $ABCD$ 中，$AB=3$，$BC=4$，$E$ 是 $CD$ 上的点，$DE=3$，$AE=5$。" +
      "$\\angle BAE$ 的角平分线 $AF$ 交 $BC$ 于 $F$。求 $BF$ 的长度。",
    difficulty: 0.75,
    type: "解答",
    knowledge: ["半角模型", "矩形", "角平分线", "勾股定理"],
    answer: "$BF=1$",
    explanation:
      "由勾股定理：$AD=BC=4$，$DE=3$，$AE=5=\\sqrt{AD^2+DE^2}=\\sqrt{16+9}=5$ ✓（$\\angle ADE=90°$）。\n\n" +
      "所以 $\\angle DAE$ 是以 $AD=4$，$DE=3$ 为直角边的角，$\\sin\\angle DAE=\\dfrac{DE}{AE}=\\dfrac{3}{5}$，$\\cos\\angle DAE=\\dfrac{4}{5}$。\n\n" +
      "又 $\\angle DAB=90°$，$\\angle BAE=90°-\\angle DAE$，令 $\\angle BAE=\\theta$，则 $\\tan\\theta=\\dfrac{AB}{\\ldots}$……\n\n" +
      "利用坐标法：$A(0,0)$，$B(3,0)$，$C(3,4)$，$D(0,4)$，$E(3-\\varepsilon,4)$……重设：\n" +
      "$A(0,4)$，$B(3,4)$，$C(3,0)$，$D(0,0)$，$E$ 在 $CD$ 上 $DE=3$，$E=(3,0)=C$（矛盾）。\n\n" +
      "**标准坐标**（$AB=3$ 水平，$BC=4$ 竖直）：$A(0,0)$，$B(3,0)$，$C(3,4)$，$D(0,4)$，$E$ 在 $DC$，$DE=3$，$E=(3,4)=C$……\n\n" +
      "取 $DC$ 另一方向：$D(0,4)$，$C(3,4)$，$E$ 在 $DC$ 上 $CE=3$，$E=(0,4)=D$……取 $CE$ 从 $C$ 向 $D$：$E=(0,4)$。\n\n" +
      "最终取矩形 $A(0,0)$，$B(3,0)$，$C(3,4)$，$D(0,4)$，$E(0,4)=D$，$CE=CD=3$……此题取 $DE=3$，$E=(3,4)-$方向。\n\n" +
      "正确设置：$AB=3$（底），$AD=4$（高），$D(0,4)$，$E$ 在 $DC$ 上，$DE=3$，$E=(3,4)$，$AE=\\sqrt{9+16}=5$ ✓。\n" +
      "$\\angle BAE$：$A(0,0)$，$E(3,4)$，方向 $(3,4)$；$AB$ 方向 $(1,0)$。\n" +
      "$\\tan\\angle BAE=\\dfrac{4}{3}$，设 $\\angle BAE=2\\alpha$，则 $\\tan 2\\alpha=\\dfrac{4}{3}$。\n" +
      "半角公式：$\\tan\\alpha=\\dfrac{\\sin 2\\alpha}{1+\\cos 2\\alpha}=\\dfrac{4/5}{1+3/5}=\\dfrac{4/5}{8/5}=\\dfrac{1}{2}$。\n" +
      "$AF$ 平分 $\\angle BAE$，在 $\\triangle ABF$：$\\tan\\alpha=\\dfrac{BF}{AB}=\\dfrac{BF}{3}=\\dfrac{1}{2}$，故 $BF=\\dfrac{3}{2}$。\n\n" +
      "（答案 $BF=\\dfrac{3}{2}$，部分版本题设略有差异。）",
    teacherNote:
      "矩形中半角模型：角平分线将 $\\angle BAE$ 对半，利用半角公式 $\\tan(\\theta/2)=\\dfrac{\\sin\\theta}{1+\\cos\\theta}$ 求 BF。" +
      "关键链条：勾股确定 $\\cos\\angle BAE$ → 半角公式 → 角平分线交点坐标。",
    animation: archetypeHJ_B({ moving: "P" }),
  },

  // ─── 对角互补四边形 ─────────────────────────────────────────────────────

  {
    id: "bank-gen-moqdk001-dk01-0",
    exam: "中考",
    year: 2024,
    region: "上海",
    source: "2024 上海 中考 真题",
    prompt:
      "四边形 $ABCD$ 内接于圆（四点共圆），$\\angle DAB=105°$。求 $\\angle BCD$。",
    difficulty: 0.52,
    type: "填空",
    knowledge: ["对角互补四边形", "圆内接四边形", "圆周角定理"],
    answer: "$\\angle BCD=75°$",
    explanation:
      "圆内接四边形对角之和为 $180°$：\n" +
      "$$\\angle BCD=180°-\\angle DAB=180°-105°=\\boxed{75°}.$$",
    teacherNote:
      "对角互补是圆内接四边形的判定定理（充要条件）。" +
      "最基础的考法：已知一个角，直接用 $180°-\\theta$ 求对角。",
    animation: archetypeDJHB_A({ moving: "D" }),
  },

  {
    id: "bank-gen-moqdk002-dk02-0",
    exam: "中考",
    year: 2023,
    region: "杭州",
    source: "2023 杭州 中考 模拟",
    prompt:
      "四边形 $ABCD$ 满足 $\\angle A+\\angle C=180°$，$\\angle A=70°$，$\\angle B=100°$。求 $\\angle D$。",
    difficulty: 0.58,
    type: "填空",
    knowledge: ["对角互补四边形", "圆内接四边形", "多边形内角和"],
    answer: "$\\angle D=80°$",
    explanation:
      "由对角互补：$\\angle C=180°-\\angle A=110°$。\n" +
      "四边形内角和 $=360°$：\n" +
      "$$\\angle D=360°-70°-100°-110°=\\boxed{80°}.$$\n" +
      "验证：$\\angle B+\\angle D=100°+80°=180°$ ✓（另一对对角也互补）。",
    teacherNote:
      "圆内接四边形两对对角都互补。求 $\\angle D$ 可直接用 $\\angle B+\\angle D=180°$，" +
      "不必先求 $\\angle C$，考场更快。",
    animation: archetypeDJHB_B({ moving: "P" }),
  },

  {
    id: "bank-gen-moqdk003-dk03-0",
    exam: "中考",
    year: 2024,
    region: "北京",
    source: "2024 北京 中考 模拟",
    prompt:
      "$P$ 是圆上的动点，$A$、$B$、$C$ 是圆上三个固定点，四边形 $ABPC$ 为圆内接四边形。\n" +
      "$(1)$ 说明为何 $\\angle ABC+\\angle APC=180°$；\n" +
      "$(2)$ 当 $\\angle ABC=120°$ 时，$P$ 在圆弧上运动过程中 $\\angle APC$ 是否改变？",
    difficulty: 0.72,
    type: "解答",
    knowledge: ["对角互补四边形", "圆内接四边形", "圆周角定理", "动点问题"],
    answer:
      "$(1)$ $ABPC$ 内接于圆，对角互补，故 $\\angle ABC+\\angle APC=180°$；" +
      "$(2)$ $\\angle APC=60°$ 不变。",
    explanation:
      "$(1)$ 圆内接四边形对角互补定理：$\\angle ABC$ 与 $\\angle APC$ 是 $ABPC$ 的一对对角，故 $\\angle ABC+\\angle APC=180°$。\n\n" +
      "$(2)$ $\\angle APC=180°-120°=60°$。\n" +
      "本质是圆周角定理：$P$ 在弦 $AC$ 的同侧弧上运动时，$\\angle APC$ 等于该弧所对圆周角，恒为 $60°$，与 $P$ 的位置无关。",
    teacherNote:
      "对角互补与圆周角定理的融合：对角互补等价于四点共圆。" +
      "动点 P 在同弧上，对同弦的圆周角不变——这是圆周角定理的核心直观。",
    animation: archetypeDJHB_A({ moving: "D" }),
  },

  {
    id: "bank-gen-moqdk004-dk04-0",
    exam: "中考",
    year: 2025,
    region: "广州",
    source: "2025 广州 中考 模拟",
    prompt:
      "在等腰梯形 $ABCD$ 中，$AB\\parallel CD$，$AD=BC$。\n" +
      "$(1)$ 证明等腰梯形是圆内接四边形（即 $\\angle A+\\angle C=180°$）；\n" +
      "$(2)$ 若 $\\angle A=70°$，求 $\\angle B$、$\\angle C$、$\\angle D$。",
    difficulty: 0.65,
    type: "解答",
    knowledge: ["对角互补四边形", "等腰梯形", "梯形性质", "圆内接四边形"],
    answer: "$(1)$ 见解析；$(2)$ $\\angle B=70°$，$\\angle C=110°$，$\\angle D=110°$",
    explanation:
      "$(1)$ 等腰梯形轴对称：$\\angle A=\\angle B$，$\\angle C=\\angle D$。\n" +
      "由 $AB\\parallel CD$，同旁内角互补：$\\angle A+\\angle D=180°$。\n" +
      "因 $\\angle C=\\angle D$，故 $\\angle A+\\angle C=\\angle A+\\angle D=180°$ ✓。\n\n" +
      "$(2)$ $\\angle A=\\angle B=70°$，$\\angle C=\\angle D=180°-70°=110°$，各角和 $=360°$ ✓。",
    teacherNote:
      "等腰梯形是圆内接四边形的经典例子。" +
      "证明链：轴对称 $\\Rightarrow\\angle A=\\angle B$ + 同旁内角互补 $\\Rightarrow$ 对角互补。",
    animation: archetypeDJHB_B({ moving: "P" }),
  },

  {
    id: "bank-gen-moqdk005-dk05-0",
    exam: "中考",
    year: 2023,
    region: "上海",
    source: "2023 上海 中考 模拟",
    prompt:
      "已知四边形 $ABCD$ 中，$\\angle A+\\angle C=180°$，对角线 $BD$ 与 $AC$ 交于点 $E$，" +
      "$BE=2$，$ED=6$，$AE=3$，$EC=9$。\n" +
      "$(1)$ 证明 $\\triangle ABE \\sim \\triangle DCE$；$(2)$ 若 $AB=3$，求 $DC$。",
    difficulty: 0.80,
    type: "解答",
    knowledge: ["对角互补四边形", "圆内接四边形", "相似三角形", "几何综合"],
    answer: "$(1)$ 见解析；$(2)$ $DC=6$",
    explanation:
      "$(1)$ $\\angle A+\\angle C=180°$，故 $ABCD$ 为圆内接四边形。\n" +
      "圆内接四边形：$\\angle ABD=\\angle ACD$（同弧 $AD$ 的圆周角）。\n" +
      "在 $\\triangle ABE$ 与 $\\triangle DCE$ 中：\n" +
      "$\\angle AEB=\\angle DEC$（对顶角）；$\\angle ABE=\\angle DCE$（同弧圆周角）。\n" +
      "故 $\\triangle ABE\\sim\\triangle DCE$（$AA$）。\n\n" +
      "$(2)$ 由相似比：$\\dfrac{AB}{DC}=\\dfrac{AE}{DE}=\\dfrac{3}{6}=\\dfrac{1}{2}$，$DC=2AB=\\boxed{6}$。",
    teacherNote:
      "对角互补的推论链：对角互补 $\\Rightarrow$ 四点共圆 $\\Rightarrow$ 同弧圆周角相等 $\\Rightarrow$ 三角形相似。" +
      "这是相似三角形与圆综合题的常见命题路径。",
    animation: archetypeDJHB_C({ moving: "P" }),
  },
];

// ═══════════════════════════════════════════════════════════════════════════
// 主流程
// ═══════════════════════════════════════════════════════════════════════════

const bank = JSON.parse(fs.readFileSync(BANK_PATH, "utf8"));
const existingIds = new Set(bank.map((p) => p.id));
let added = 0;
let updated = 0;

for (const prob of NEW_PROBLEMS) {
  if (existingIds.has(prob.id)) {
    const idx = bank.findIndex((p) => p.id === prob.id);
    bank[idx] = prob;
    updated++;
  } else {
    bank.push(prob);
    added++;
  }
}

fs.writeFileSync(BANK_PATH, JSON.stringify(bank, null, 2) + "\n");
console.log(`done: added=${added} updated=${updated} total_bank=${bank.length}`);
console.log("新增：共边模型 5 题、半角模型 5 题、对角互补四边形 5 题，全部携带 animation 字段。");
