import * as z from "zod";

export const FigureHintSchema = z.object({
  whenT: z.number(),
  tolerance: z.number(),
  message: z.string(),
  highlight: z.array(z.string()).optional(),
});

export const FigureComputationSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("paramOnSegment"),
    from: z.string(),
    to: z.string(),
  }),
  z.object({
    kind: z.literal("rotate"),
    src: z.string(),
    center: z.string(),
    angleDeg: z.number(),
  }),
  z.object({
    kind: z.literal("intersect"),
    line1: z.tuple([z.string(), z.string()]),
    line2: z.tuple([z.string(), z.string()]),
  }),
  z.object({
    kind: z.literal("reflect"),
    src: z.string(),
    over: z.tuple([z.string(), z.string()]),
  }),
  /** 沿一条折线(顺序经过 path 中的所有点)按 t∈[0,1] 走，常用于角色按解题路径移动 */
  z.object({
    kind: z.literal("paramOnPath"),
    path: z.array(z.string()).min(2),
  }),
]);

export const FigureRenderSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("polygon"),
    points: z.array(z.string()),
    fill: z.string().optional(),
    stroke: z.string().optional(),
    dashed: z.boolean().optional(),
  }),
  z.object({
    kind: z.literal("segment"),
    from: z.string(),
    to: z.string(),
    stroke: z.string().optional(),
    dashed: z.boolean().optional(),
    width: z.number().optional(),
  }),
  z.object({
    kind: z.literal("point"),
    at: z.string(),
    color: z.string().optional(),
    r: z.number().optional(),
  }),
  z.object({
    kind: z.literal("label"),
    at: z.string(),
    text: z.string(),
    dx: z.number().optional(),
    dy: z.number().optional(),
    color: z.string().optional(),
  }),
  z.object({
    kind: z.literal("angleArc"),
    at: z.string(),
    from: z.string(),
    to: z.string(),
    r: z.number().optional(),
    label: z.string().optional(),
    color: z.string().optional(),
  }),
  z.object({
    kind: z.literal("lengthLabel"),
    from: z.string(),
    to: z.string(),
    prefix: z.string().optional(),
    digits: z.number().optional(),
    dx: z.number().optional(),
    dy: z.number().optional(),
    color: z.string().optional(),
  }),
  /** 故事模式：在某点放一个 emoji（将军🤴/马🐎/营帐⛺/树🌳/水💧 等），让动画更生动 */
  z.object({
    kind: z.literal("emoji"),
    at: z.string(),
    text: z.string(),
    size: z.number().optional(),
    dx: z.number().optional(),
    dy: z.number().optional(),
  }),
  /** 故事模式：在两点之间画一条水平波浪线，做河流/水面 */
  z.object({
    kind: z.literal("wave"),
    from: z.string(),
    to: z.string(),
    amplitude: z.number().optional(),
    waves: z.number().optional(),
    color: z.string().optional(),
    width: z.number().optional(),
  }),
  /** 故事模式：以两个对角点为界画一个填色矩形（草地/天空/营地等背景色块） */
  z.object({
    kind: z.literal("rect"),
    from: z.string(),
    to: z.string(),
    fill: z.string().optional(),
    stroke: z.string().optional(),
    rounded: z.number().optional(),
  }),
]);

export const FigureAnimationSchema = z.object({
  viewBox: z.object({ w: z.number(), h: z.number() }),
  param: z.object({
    name: z.string(),
    min: z.number(),
    max: z.number(),
    default: z.number(),
    label: z.string().optional(),
  }),
  /** 固定点：名字 → [x, y]（题目坐标系，左下角原点，y 向上） */
  points: z.record(z.tuple([z.number(), z.number()])),
  /** 动点 / 派生点的计算规则 */
  computed: z.record(FigureComputationSchema),
  /** 渲染指令列表 */
  render: z.array(FigureRenderSchema),
  /** 拖到关键位置时弹出提示 */
  hints: z.array(FigureHintSchema).optional(),
});

export type FigureHint = z.infer<typeof FigureHintSchema>;
export type FigureComputation = z.infer<typeof FigureComputationSchema>;
export type FigureRender = z.infer<typeof FigureRenderSchema>;
export type FigureAnimation = z.infer<typeof FigureAnimationSchema>;
