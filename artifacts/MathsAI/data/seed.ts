import type {
  DiagnosisDay,
  GraphNode,
  Problem,
  TextbookEdition,
  TopicReport,
} from "./types";

export const TEXTBOOKS: TextbookEdition[] = [
  {
    id: "rjb-bx1",
    publisher: "人教B版",
    volume: "必修第一册",
    grade: "高一",
    cover: "#a99cf2",
    chapters: [
      {
        id: "rjb-bx1-c1",
        title: "第一章 集合与常用逻辑用语",
        sections: [
          {
            id: "rjb-bx1-c1-s1",
            title: "1.1 集合",
            lessons: [
              {
                id: "rjb-bx1-c1-s1-l1",
                title: "1.1.1 集合及其表示方法",
                keyPoints: [
                  "理解集合的概念与基本特征:确定性、互异性、无序性",
                  "掌握列举法、描述法两种常见表示方法",
                  "区分有限集与无限集,掌握常用数集符号",
                ],
                example: "用描述法表示方程 x² - 1 = 0 的解集",
                practiceCount: 12,
              },
              {
                id: "rjb-bx1-c1-s1-l2",
                title: "1.1.2 集合的基本关系",
                keyPoints: ["子集、真子集、相等的判定", "空集是任何集合的子集"],
                example: "判断 A = {1,2}, B = {x | x² - 3x + 2 = 0} 的关系",
                practiceCount: 10,
              },
              {
                id: "rjb-bx1-c1-s1-l3",
                title: "1.1.3 集合的基本运算",
                keyPoints: ["交集、并集、补集的运算", "Venn 图的应用"],
                example: "求 A ∩ B、A ∪ B、∁ᵤA",
                practiceCount: 14,
              },
            ],
          },
          {
            id: "rjb-bx1-c1-s2",
            title: "1.2 常用逻辑用语",
            lessons: [
              {
                id: "rjb-bx1-c1-s2-l1",
                title: "1.2.1 命题与量词",
                keyPoints: ["命题的真假判定", "全称量词与存在量词"],
                example: "判断命题 ∀x∈ℝ, x² ≥ 0 的真假",
                practiceCount: 8,
              },
              {
                id: "rjb-bx1-c1-s2-l2",
                title: "1.2.2 充分条件与必要条件",
                keyPoints: [
                  "区分充分、必要、充要条件",
                  "用集合包含关系刻画条件强弱",
                  "原命题与逆否命题的等价关系",
                ],
                example: "判断 “x > 2” 是 “x² > 4” 的什么条件",
                practiceCount: 10,
              },
              {
                id: "rjb-bx1-c1-s2-l3",
                title: "1.2.3 全称命题与存在命题的否定",
                keyPoints: [
                  "全称命题的否定是存在命题",
                  "存在命题的否定是全称命题",
                  "量词与不等号同时取反",
                ],
                example: "写出命题 “∃x∈ℝ, x² + 1 < 0” 的否定",
                practiceCount: 9,
              },
            ],
          },
        ],
      },
      {
        id: "rjb-bx1-c2",
        title: "第二章 等式与不等式",
        sections: [
          {
            id: "rjb-bx1-c2-s1",
            title: "2.1 等式",
            lessons: [
              {
                id: "rjb-bx1-c2-s1-l1",
                title: "2.1.1 等式的性质与方程",
                keyPoints: ["等式基本性质", "一元二次方程根与系数关系"],
                example: "已知方程 x² - 5x + 6 = 0 的两根,求 x₁ + x₂、x₁x₂",
                practiceCount: 11,
              },
              {
                id: "rjb-bx1-c2-s1-l2",
                title: "2.1.2 一元二次方程的解法与判别式",
                keyPoints: [
                  "公式法、配方法、因式分解法",
                  "判别式 Δ = b² - 4ac 与根的关系",
                  "韦达定理求根的对称式",
                ],
                example: "判断方程 2x² - 3x + 5 = 0 根的情况",
                practiceCount: 10,
              },
            ],
          },
          {
            id: "rjb-bx1-c2-s2",
            title: "2.2 不等式",
            lessons: [
              {
                id: "rjb-bx1-c2-s2-l1",
                title: "2.2.1 不等式及其性质",
                keyPoints: ["不等式的性质", "比较大小的方法"],
                example: "比较 a + b 与 2√(ab) 的大小 (a, b > 0)",
                practiceCount: 13,
              },
              {
                id: "rjb-bx1-c2-s2-l2",
                title: "2.2.2 不等式的解集",
                keyPoints: ["一元二次不等式解法", "数轴标根法"],
                example: "解不等式 x² - 3x - 4 < 0",
                practiceCount: 15,
              },
              {
                id: "rjb-bx1-c2-s2-l3",
                title: "2.2.3 一元二次不等式的解法",
                keyPoints: ["分类讨论", "二次函数图像"],
                example: "解 ax² - (a+1)x + 1 ≤ 0",
                practiceCount: 12,
              },
              {
                id: "rjb-bx1-c2-s2-l4",
                title: "2.2.4 均值不等式及其应用",
                keyPoints: ["基本不等式", "等号成立条件"],
                example: "求 x + 4/x (x > 0) 的最小值",
                practiceCount: 9,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "bsd-xxbx1",
    publisher: "北师大版",
    volume: "选择性必修第一册",
    grade: "高二",
    cover: "#7fb8e8",
    chapters: [
      {
        id: "bsd-c1",
        title: "第一章 直线与圆",
        sections: [
          {
            id: "bsd-c1-s1",
            title: "1 直线与直线的方程",
            lessons: [
              {
                id: "bsd-c1-s1-l1",
                title: "1.1 一次函数的图象与直线的方程",
                keyPoints: ["斜截式、点斜式", "一次函数与直线的对应"],
                example: "求经过 (1,2) 且斜率为 -3 的直线方程",
                practiceCount: 10,
              },
              {
                id: "bsd-c1-s1-l2",
                title: "1.2 直线的倾斜角、斜率及其关系",
                keyPoints: ["倾斜角范围", "斜率公式"],
                example: "求经过 (2,3) 与 (5,9) 两点直线的斜率",
                practiceCount: 8,
              },
            ],
          },
          {
            id: "bsd-c1-s2",
            title: "2 圆与圆的方程",
            lessons: [
              {
                id: "bsd-c1-s2-l1",
                title: "2.1 圆的标准方程",
                keyPoints: ["圆的标准方程", "由几何条件确定圆"],
                example: "求圆心 (1,-2)、半径 3 的圆的方程",
                practiceCount: 9,
              },
              {
                id: "bsd-c1-s2-l2",
                title: "2.2 圆的一般方程",
                keyPoints: [
                  "一般方程化为标准形式",
                  "由系数判定是否为圆",
                  "求圆心与半径",
                ],
                example: "判断方程 x² + y² - 4x + 6y - 3 = 0 是否表示圆",
                practiceCount: 10,
              },
              {
                id: "bsd-c1-s2-l3",
                title: "2.3 直线与圆的位置关系",
                keyPoints: [
                  "圆心到直线距离 d 与半径 r 比较",
                  "切线方程的求法",
                  "弦长公式 |AB| = 2√(r² - d²)",
                ],
                example: "判断直线 y = x + 1 与圆 x² + y² = 4 的位置关系",
                practiceCount: 12,
              },
            ],
          },
        ],
      },
      {
        id: "bsd-c2",
        title: "第二章 圆锥曲线",
        sections: [
          {
            id: "bsd-c2-s1",
            title: "1 椭圆与椭圆的方程",
            lessons: [
              {
                id: "bsd-c2-s1-l1",
                title: "1.1 椭圆的定义",
                keyPoints: ["椭圆定义", "焦点、长短轴"],
                example: "判断点 P 是否在椭圆上",
                practiceCount: 11,
              },
              {
                id: "bsd-c2-s1-l2",
                title: "1.2 椭圆的标准方程",
                keyPoints: [
                  "焦点在 x 轴/y 轴的标准方程区分",
                  "由 a、b、c 关系 a² = b² + c² 确定方程",
                  "由焦距、长轴长求方程",
                ],
                example: "已知焦距为 6,长轴长为 10,求椭圆方程",
                practiceCount: 12,
              },
            ],
          },
          {
            id: "bsd-c2-s2",
            title: "2 双曲线与抛物线",
            lessons: [
              {
                id: "bsd-c2-s2-l1",
                title: "2.1 双曲线及其标准方程",
                keyPoints: [
                  "双曲线定义与焦点",
                  "实轴、虚轴与渐近线",
                  "标准方程的两种形式",
                ],
                example: "求渐近线为 y = ±2x、过点 (3, 2) 的双曲线方程",
                practiceCount: 10,
              },
              {
                id: "bsd-c2-s2-l2",
                title: "2.2 抛物线及其标准方程",
                keyPoints: [
                  "抛物线定义与焦点、准线",
                  "标准方程的四种形式",
                  "焦点弦长 |AB| = x₁ + x₂ + p",
                ],
                example: "求焦点为 F(2,0) 的抛物线标准方程",
                practiceCount: 11,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "sjb-bx2",
    publisher: "苏教版",
    volume: "必修第二册",
    grade: "高一",
    cover: "#7fd0a8",
    chapters: [
      {
        id: "sjb-c9",
        title: "第九章 平面向量",
        sections: [
          {
            id: "sjb-c9-s1",
            title: "9.1 向量的基本概念",
            lessons: [
              {
                id: "sjb-c9-s1-l1",
                title: "9.1.1 向量的定义",
                keyPoints: ["向量与标量的区别", "向量的几何表示"],
                example: "下列量中,属于向量的是( )",
                practiceCount: 8,
              },
              {
                id: "sjb-c9-s1-l2",
                title: "9.1.2 向量的线性运算",
                keyPoints: [
                  "向量加法的三角形法则与平行四边形法则",
                  "向量减法的几何意义",
                  "数乘向量及共线条件",
                ],
                example: "已知 a = (1,2),b = (-3,1),求 2a - b",
                practiceCount: 11,
              },
            ],
          },
          {
            id: "sjb-c9-s2",
            title: "9.2 向量的坐标与数量积",
            lessons: [
              {
                id: "sjb-c9-s2-l1",
                title: "9.2.1 平面向量的坐标表示",
                keyPoints: [
                  "基底与坐标分解",
                  "坐标运算",
                  "共线向量的坐标判定 x₁y₂ - x₂y₁ = 0",
                ],
                example: "判断 a = (2,3),b = (4,6) 是否共线",
                practiceCount: 10,
              },
              {
                id: "sjb-c9-s2-l2",
                title: "9.2.2 平面向量的数量积",
                keyPoints: [
                  "数量积定义 a·b = |a||b|cosθ",
                  "坐标公式 a·b = x₁x₂ + y₁y₂",
                  "求模、求夹角、判垂直",
                ],
                example: "已知 a = (1,2),b = (3,-1),求 a·b 与夹角",
                practiceCount: 13,
              },
            ],
          },
        ],
      },
      {
        id: "sjb-c10",
        title: "第十章 三角恒等变换",
        sections: [
          {
            id: "sjb-c10-s1",
            title: "10.1 两角和与差的公式",
            lessons: [
              {
                id: "sjb-c10-s1-l1",
                title: "10.1.1 两角差的余弦公式",
                keyPoints: ["公式推导", "公式应用"],
                example: "求 cos 15° 的值",
                practiceCount: 12,
              },
              {
                id: "sjb-c10-s1-l2",
                title: "10.1.2 两角和与差的正弦、正切公式",
                keyPoints: [
                  "sin(α±β)、tan(α±β) 公式",
                  "辅助角公式 a sinx + b cosx = √(a²+b²) sin(x+φ)",
                  "化简与求值",
                ],
                example: "化简 sin x + √3 cos x",
                practiceCount: 11,
              },
            ],
          },
          {
            id: "sjb-c10-s2",
            title: "10.2 倍角与半角公式",
            lessons: [
              {
                id: "sjb-c10-s2-l1",
                title: "10.2.1 二倍角公式",
                keyPoints: [
                  "sin2α、cos2α、tan2α 三种形式",
                  "降幂公式 sin²α、cos²α 的化简",
                  "求值与证明恒等式",
                ],
                example: "已知 sinα = 3/5,求 sin2α、cos2α",
                practiceCount: 10,
              },
            ],
          },
        ],
      },
      {
        id: "sjb-c11",
        title: "第十一章 解三角形",
        sections: [
          {
            id: "sjb-c11-s1",
            title: "11.1 正弦定理与余弦定理",
            lessons: [
              {
                id: "sjb-c11-s1-l1",
                title: "11.1.1 正弦定理",
                keyPoints: [
                  "正弦定理 a/sinA = b/sinB = c/sinC = 2R",
                  "已知两角一边或两边及一对角解三角形",
                  "判断三角形解的个数",
                ],
                example: "在 △ABC 中,a = 2,A = 30°,B = 45°,求 b",
                practiceCount: 11,
              },
              {
                id: "sjb-c11-s1-l2",
                title: "11.1.2 余弦定理",
                keyPoints: [
                  "余弦定理 a² = b² + c² - 2bc·cosA",
                  "已知两边及夹角或三边求其余元素",
                  "三角形形状的判定",
                ],
                example: "在 △ABC 中,b = 3,c = 5,A = 60°,求 a",
                practiceCount: 12,
              },
            ],
          },
          {
            id: "sjb-c11-s2",
            title: "11.2 解三角形的实际应用",
            lessons: [
              {
                id: "sjb-c11-s2-l1",
                title: "11.2.1 测量与最值问题",
                keyPoints: [
                  "仰角、俯角、方位角",
                  "面积公式 S = ½ab sinC",
                  "结合不等式求三角形面积或边长最值",
                ],
                example: "求 △ABC 面积的最大值,已知 a = 4、A = 60°",
                practiceCount: 9,
              },
            ],
          },
        ],
      },
      {
        id: "sjb-c12",
        title: "第十二章 复数",
        sections: [
          {
            id: "sjb-c12-s1",
            title: "12.1 复数的概念与运算",
            lessons: [
              {
                id: "sjb-c12-s1-l1",
                title: "12.1.1 复数的概念与几何意义",
                keyPoints: [
                  "虚数单位 i 与复数的代数形式 a + bi",
                  "实部、虚部与共轭复数 z̄",
                  "复平面与复数的几何表示",
                ],
                example: "在复平面内画出 z = 3 - 2i 的对应点",
                practiceCount: 10,
              },
              {
                id: "sjb-c12-s1-l2",
                title: "12.1.2 复数的四则运算",
                keyPoints: [
                  "加减乘除运算法则",
                  "除法用共轭复数化简",
                  "复数模 |z| = √(a² + b²)",
                ],
                example: "化简 (1 + 2i) ÷ (1 - i)",
                practiceCount: 11,
              },
            ],
          },
          {
            id: "sjb-c12-s2",
            title: "12.2 复数的三角形式",
            lessons: [
              {
                id: "sjb-c12-s2-l1",
                title: "12.2.1 复数的三角表示与棣莫弗定理",
                keyPoints: [
                  "三角形式 z = r(cosθ + i sinθ)",
                  "乘除法的辐角加减",
                  "棣莫弗定理求 zⁿ",
                ],
                example: "用三角形式计算 (1 + i)⁸",
                practiceCount: 8,
              },
            ],
          },
        ],
      },
      {
        id: "sjb-c13",
        title: "第十三章 立体几何初步",
        sections: [
          {
            id: "sjb-c13-s1",
            title: "13.1 空间几何体",
            lessons: [
              {
                id: "sjb-c13-s1-l1",
                title: "13.1.1 棱柱、棱锥、棱台",
                keyPoints: [
                  "三类多面体的结构特征",
                  "侧面、底面、顶点、棱的关系",
                  "三视图与直观图",
                ],
                example: "画出正三棱锥的三视图",
                practiceCount: 9,
              },
              {
                id: "sjb-c13-s1-l2",
                title: "13.1.2 球、圆柱、圆锥的体积与表面积",
                keyPoints: [
                  "圆柱、圆锥、球的体积与表面积公式",
                  "组合体的拆分计算",
                  "由展开图反求几何量",
                ],
                example: "求半径 R 的球的体积与表面积",
                practiceCount: 10,
              },
            ],
          },
          {
            id: "sjb-c13-s2",
            title: "13.2 空间点、直线、平面的位置关系",
            lessons: [
              {
                id: "sjb-c13-s2-l1",
                title: "13.2.1 平面的基本性质",
                keyPoints: [
                  "三个公理与三个推论",
                  "确定一个平面的条件",
                  "异面直线的判定",
                ],
                example: "判断空间四点是否共面",
                practiceCount: 8,
              },
              {
                id: "sjb-c13-s2-l2",
                title: "13.2.2 直线、平面的平行与垂直",
                keyPoints: [
                  "线面平行/垂直的判定与性质定理",
                  "面面平行/垂直的判定与性质定理",
                  "证明位置关系的常用思路",
                ],
                example: "证明:若 a∥α,a⊂β,α∩β = b,则 a∥b",
                practiceCount: 12,
              },
            ],
          },
        ],
      },
    ],
  },
];

export const KNOWLEDGE_GRAPH: GraphNode[] = [
  {
    id: "k-geom",
    label: "几何法",
    color: "#a99cf2",
    description: "利用几何图形的直观性进行推理与求解。",
    related: ["k-direct", "k-vertex", "k-symmetry"],
  },
  {
    id: "k-elim",
    label: "消元法",
    color: "#7fb8e8",
    description: "通过代入或加减消元化简方程组。",
    related: ["k-substitute", "k-direct"],
  },
  {
    id: "k-main",
    label: "主元法",
    color: "#7fd0a8",
    description: "选定一个变量作为主元,将其他视为参数处理。",
    related: ["k-classify"],
  },
  {
    id: "k-cut",
    label: "割补法",
    color: "#f5a979",
    description: "通过割开或补全图形求解面积与体积。",
    related: ["k-geom"],
  },
  {
    id: "k-direct",
    label: "直接法",
    color: "#e88cb6",
    description: "直接根据定义、性质求解。",
  },
  {
    id: "k-vertex",
    label: "顶点法",
    color: "#a99cf2",
    description: "利用二次函数顶点性质求最值。",
  },
  {
    id: "k-diff",
    label: "作差法",
    color: "#7fb8e8",
    description: "用作差法比较两个表达式的大小。",
  },
  {
    id: "k-analyze",
    label: "分析法",
    color: "#7fd0a8",
    description: "执果索因,从结论出发寻找充分条件。",
  },
  {
    id: "k-scale",
    label: "放缩法",
    color: "#f5a979",
    description: "通过适当放缩证明不等式。",
  },
  {
    id: "k-split",
    label: "裂项法",
    color: "#e88cb6",
    description: "把通项裂为两项之差求和。",
  },
  {
    id: "k-observe",
    label: "观察法",
    color: "#a99cf2",
    description: "通过观察规律得到结论。",
  },
  {
    id: "k-binary",
    label: "二分法",
    color: "#7fb8e8",
    description: "区间二分查找方程根。",
  },
  {
    id: "k-interval",
    label: "区间讨论法",
    color: "#7fd0a8",
    description: "对取值区间分段讨论。",
  },
  {
    id: "k-zoom",
    label: "放缩取点法",
    color: "#f5a979",
    description: "通过适当取点放缩证明命题。",
  },
  {
    id: "k-construct",
    label: "构建函数法",
    color: "#a99cf2",
    description: "通过构造辅助函数求解最值/不等式。",
  },
  {
    id: "k-classify",
    label: "分类讨论法",
    color: "#e88cb6",
    description: "依据条件分情况讨论。",
  },
  {
    id: "k-symmetry",
    label: "对称性法",
    color: "#7fb8e8",
    description: "利用图象的对称性简化运算。",
  },
  {
    id: "k-substitute",
    label: "换元法",
    color: "#7fd0a8",
    description: "引入新变量简化结构。",
  },
];

export const KNOWLEDGE_GRAPH_MIDDLE: GraphNode[] = [
  {
    id: "m-aux",
    label: "辅助线法",
    color: "#a99cf2",
    description: "添加辅助线构造全等、相似或特殊图形，化难为易。",
    related: ["m-congruent", "m-similar", "m-area"],
  },
  {
    id: "m-equation",
    label: "方程法",
    color: "#7fb8e8",
    description: "设未知数列方程（组）求解实际问题。",
    related: ["m-setvar", "m-classify"],
  },
  {
    id: "m-setvar",
    label: "设元法",
    color: "#7fd0a8",
    description: "设辅助变量简化复杂表达式或不等式。",
    related: ["m-equation"],
  },
  {
    id: "m-numshape",
    label: "数形结合",
    color: "#f5a979",
    description: "借助坐标系或图象将代数问题几何化，直观求解。",
    related: ["m-graph", "m-coord"],
  },
  {
    id: "m-area",
    label: "面积法",
    color: "#e88cb6",
    description: "利用同一图形面积不同算法建立等式。",
    related: ["m-aux", "m-congruent"],
  },
  {
    id: "m-congruent",
    label: "全等变换",
    color: "#a99cf2",
    description: "通过平移、旋转、翻折构造全等三角形证明或求值。",
    related: ["m-aux", "m-similar"],
  },
  {
    id: "m-similar",
    label: "相似比法",
    color: "#7fb8e8",
    description: "利用相似三角形对应边之比求线段或面积。",
    related: ["m-congruent", "m-aux"],
  },
  {
    id: "m-coord",
    label: "坐标法",
    color: "#7fd0a8",
    description: "建立坐标系，将几何条件转化为代数计算。",
    related: ["m-numshape", "m-graph"],
  },
  {
    id: "m-graph",
    label: "图像法",
    color: "#f5a979",
    description: "通过函数图像分析交点、单调性、最值等问题。",
    related: ["m-numshape", "m-coord"],
  },
  {
    id: "m-classify",
    label: "分类讨论",
    color: "#e88cb6",
    description: "对不同情形分别讨论，确保解的完整性。",
    related: ["m-equation", "m-setvar"],
  },
  {
    id: "m-construct",
    label: "构造法",
    color: "#a99cf2",
    description: "构造等差/等比数列、辅助圆或辅助三角形解题。",
    related: ["m-aux", "m-congruent"],
  },
  {
    id: "m-symmetry",
    label: "对称法",
    color: "#7fb8e8",
    description: "利用轴对称或中心对称化折线为直线，求最短路径。",
    related: ["m-construct", "m-numshape"],
  },
  {
    id: "m-induction",
    label: "归纳猜想",
    color: "#7fd0a8",
    description: "从特殊情形找规律，猜想通项或公式再验证。",
    related: ["m-classify"],
  },
  {
    id: "m-contradiction",
    label: "反证法",
    color: "#f5a979",
    description: "假设结论不成立，推出矛盾，从而证明原命题。",
    related: ["m-classify"],
  },
];

export const PROBLEMS: Problem[] = [
  {
    id: "p1",
    prompt:
      "已知 $f(x)$ 是定义在 $\\mathbb{R}$ 上的偶函数,对任意 $x_1, x_2 \\in [0, +\\infty)$,且 $x_1 \\neq x_2$,都有 $(x_1 - x_2)[f(x_1) - f(x_2)] < 0$,则( )",
    difficulty: 0.6,
    type: "选择",
    knowledge: ["函数的对称性", "奇偶性", "单调性"],
    options: [
      "A. $f(3) < f(1) < f(-2)$",
      "B. $f(1) < f(-2) < f(3)$",
      "C. $f(-2) < f(1) < f(3)$",
      "D. $f(3) < f(-2) < f(1)$",
    ],
    answer: "A",
    explanation:
      "由偶函数性质 $f(-2) = f(2)$;由 $[0,+\\infty)$ 上单调性条件可知 $f$ 在 $[0,+\\infty)$ 单调递减,故 $f(3) < f(2) < f(1)$,即 $f(3) < f(-2) < f(1)$。",
    teacherNote:
      "本题考查偶函数的对称性与单调性的综合应用。先把负数自变量利用对称性转化到 $[0,+\\infty)$,再利用单调性比较大小。",
  },
  {
    id: "p2",
    prompt:
      "若 $x \\in (-\\infty, -1]$,不等式 $(m - m^2)\\cdot 4^x + 2^x + 1 > 0$ 恒成立,则实数 $m$ 的取值范围是( )",
    difficulty: 0.8,
    type: "选择",
    knowledge: ["参数分离", "函数最值"],
    options: [
      "A. $m < -2$ 或 $m > 3$",
      "B. $m \\leq 0$ 或 $m \\geq 1$",
      "C. $-2 < m < 3$",
      "D. $0 \\leq m \\leq 1$",
    ],
    answer: "C",
    explanation:
      "令 $t = 2^x$,$x \\leq -1$ 得 $t \\in (0, \\tfrac{1}{2}]$。不等式化为 $(m - m^2)t^2 + t + 1 > 0$。分离参数后讨论 $m^2 - m < \\dfrac{1+t}{t^2}$ 在 $t \\in (0,\\tfrac{1}{2}]$ 恒成立,求右端最小值即可得 $-2 < m < 3$。",
    teacherNote:
      "参数分离法关键:先把 $m$ 与 $t$ 分开,再求关于 $t$ 的最值。注意符号决定不等号方向。",
  },
  {
    id: "p3",
    prompt:
      "定义在 $\\mathbb{R}$ 上的奇函数 $f(x)$ 满足 $f(2 - x) = f(x)$,且在 $[0, 1]$ 上单调递减。若方程 $f(x) = 1$ 在 $(-1, 0]$ 上有实数根,则方程 $f(x) = -1$ 在区间 $[3, 11]$ 上所有实根之和是( )",
    difficulty: 0.7,
    type: "选择",
    knowledge: ["函数的对称性", "周期性", "奇偶性"],
    options: ["A. $28$", "B. $16$", "C. $20$", "D. $12$"],
    answer: "A",
    explanation:
      "由 $f(2-x) = f(x)$ 知 $f$ 关于 $x = 1$ 对称;再结合 $f$ 为奇函数得 $f(x+4) = f(x)$,周期为 $4$。利用对称性逐段配对求和得 $28$。",
    teacherNote:
      "对称 + 奇偶 → 周期。掌握 “对称性 + 奇偶性 → 周期性” 的转换技巧是高考压轴的常考点。",
  },
  {
    id: "p4",
    prompt:
      "已知函数 $f(x) = x^3 - mx + 50$ 在 $x = 2$ 处取得极值,$m \\in \\mathbb{R}$。求 $m$ 的值与 $f(x)$ 的单调区间。",
    difficulty: 0.5,
    type: "解答",
    knowledge: ["导数", "极值", "单调性"],
    answer:
      "$m = 12$;$f$ 在 $(-\\infty,-2)$、$(2,+\\infty)$ 上单调递增,在 $(-2,2)$ 上单调递减",
    explanation:
      "$f'(x) = 3x^2 - m$;$f'(2) = 0$ 得 $m = 12$;由 $f'(x)$ 的符号确定单调区间。",
    teacherNote: "极值点处导数为零是必要条件,解出 $m$ 后再验证。",
  },
  {
    id: "p5",
    prompt:
      "已知函数 $f(x)$ 满足 $f(2 - x) = f(x)$,则 $f(x)$ 的图像关于 \\_\\_\\_\\_ 对称。",
    difficulty: 0.4,
    type: "填空",
    knowledge: ["函数的对称性"],
    answer: "直线 $x = 1$",
    explanation: "由 $f(2 - x) = f(x)$ 知图像关于 $x = 1$ 对称。",
    teacherNote: "若 $f(a + x) = f(a - x)$,则图像关于 $x = a$ 对称。",
  },
  {
    id: "p6",
    prompt:
      "已知函数 $f(x) = e^{-x} - e^{x-2} + \\tfrac{1}{2}x$,则不等式 $f(2020 + x) + f(2021 - 2x) \\leq 1$ 的解集是( )",
    difficulty: 0.85,
    type: "选择",
    knowledge: ["函数的对称性", "单调性"],
    options: [
      "A. $(-\\infty, 4039]$",
      "B. $[4039, +\\infty)$",
      "C. $(-\\infty, 4042]$",
      "D. $[4042, +\\infty)$",
    ],
    answer: "B",
    explanation:
      "构造关于 $(1, \\tfrac{1}{2})$ 对称的辅助函数,利用单调性求解。",
    teacherNote:
      "形如 $f(a+x) + f(b-x) \\leq c$ 的题目常通过对称中心化简。",
  },
  {
    id: "p7",
    prompt:
      "将军 A 在河的一侧,营帐 B 在同侧。河为直线 $l$。将军从 A 出发,在河边某点 P 取水,再到营帐 B。设 A 到直线 $l$ 的距离为 3,B 到直线 $l$ 的距离为 4,A 在 $l$ 上的射影 A' 与 B 在 $l$ 上的射影 B' 相距 5。求 AP + PB 的最小值。",
    difficulty: 0.5,
    type: "解答",
    knowledge: ["对称性", "最短路径"],
    archetype: "将军饮马",
    answer: "$AP + PB_{\\min} = \\sqrt{(3+4)^2 + 5^2} = \\sqrt{74}$",
    explanation:
      "将 A 关于直线 $l$ 作对称点 A'。对 $l$ 上任意点 P，AP = A'P，故 AP + PB = A'P + PB \\geq A'B（直线最短）。A'B = \\sqrt{(3+4)^2 + 5^2} = \\sqrt{74}$，当 P 在线段 A'B 与 $l$ 的交点时取等。",
    teacherNote:
      "将军饮马模型的核心是：利用轴对称把折线路径 A→P→B 转化为直线 A'B，一次对称化折为直。",
  },
  {
    id: "p8",
    prompt:
      "三个村庄 A、B、C 位置如图。现要选址建一座电信塔 F，使 FA + FB + FC 最小。已知 △ABC 三个内角均小于 120°，请说明如何确定 F 的位置，并写出 F 的特征。",
    difficulty: 0.65,
    type: "解答",
    knowledge: ["费马点", "等边三角形旋转"],
    archetype: "费马点",
    answer:
      "F 是 △ABC 的费马点，即对三顶点的张角均为 120° 的内部点。FA + FB + FC 取最小值等于从任一顶点向对边的费马线段长之和（可用旋转法求解）。",
    explanation:
      "在任一边如 AB 外侧作等边 △ABD，连 CD 与 AB 的角平分线，三线交于费马点 F。此时 ∠AFB = ∠BFC = ∠CFA = 120°，且 FA + FB + FC = CD（等边旋转所得线段长）。",
    teacherNote:
      "费马点存在的充要条件：三角形三个内角均小于 120°。三线交于一点的构造思路是旋转等边三角形，这也是竞赛中常用的技巧。",
  },
  {
    id: "p9",
    prompt:
      "海上有两座灯塔 A、B，AB = 6。一艘船 P 在海上行驶，始终满足 $\\dfrac{PA}{PB} = 2$。求船 P 的轨迹，并指出轨迹圆的圆心和半径。",
    difficulty: 0.6,
    type: "解答",
    knowledge: ["阿波罗尼斯圆", "内外分点"],
    archetype: "阿氏圆",
    answer:
      "P 的轨迹是以 MN 为直径的圆（阿波罗尼斯圆），其中 M 是 AB 的内分点（AM:MB = 2:1），N 是 AB 延长线上的外分点（AN:NB = 2:1）。圆心为 MN 中点，半径 = MN/2。",
    explanation:
      "设 M 为 AB 的 2:1 内分点，N 为 AB 延长线上 2:1 外分点。M、N 均满足 PA/PB = 2，故 MN 是轨迹圆的直径（由直径张直角可验证）。圆心 O = MN 中点，半径 = |MN|/2。当 AB = 6 时，AM = 4，M 距 A 为 4；AN = 12，N 距 A 为 12；MN = 8，半径 = 4。",
    teacherNote:
      "阿波罗尼斯圆：到两定点距离之比为常数 k（≠ 1）的点的轨迹是圆。确定直径的关键是找内分点 M 和外分点 N，MN 即直径。",
  },
];

export const TOPIC_REPORTS: TopicReport[] = [
  {
    id: "t-classic-models",
    title: "经典几何模型：故事模式",
    subtitle: "将军饮马 · 费马点 · 阿氏圆",
    intro:
      "这三种经典模型是中高考几何解题的高频套路，拖动下方动画滑块可以把解题思路变成一幕小漫画。掌握它们的「构造本质」，才能举一反三。",
    propertyTable: [
      {
        combo: "定点 + 直线 + 定点",
        result: "将军饮马：对称化折为直，AP + PB 最小 = A'B",
        scenario: "河边饮马、灌渠取水、反射光路",
      },
      {
        combo: "三定点 + 和最小",
        result: "费马点：三张角各 120°，AF + BF + CF 最小",
        scenario: "三地通信塔选址、管道汇合点",
      },
      {
        combo: "PA/PB = k（k ≠ 1）",
        result: "阿氏圆：轨迹是圆，MN（内外分点）为直径",
        scenario: "灯塔等距比问题、坐标系中的比例轨迹",
      },
    ],
    thinkingChain: [
      "将军饮马：看到「定点–直线–定点」的折线最短，立刻作对称点，化折线为直线。",
      "费马点：看到「三定点距离之和最小」，旋转等边三角形找费马点，三张角均 120°。",
      "阿氏圆：看到「PA/PB = k(≠1)」的轨迹，找内分点 M 与外分点 N，MN 即直径。",
    ],
    insight: [
      "将军饮马：对称点 A' 的位置决定最优饮马点 P，P 是 A'B 与直线 l 的交点。",
      "费马点：三角形有角 ≥ 120° 时，费马点退化到该顶点，不要套公式找内部点。",
      "阿氏圆：内分点 M 和外分点 N 一定都在直线 AB 上，圆心在 MN 中点，不要和其他圆混淆。",
    ],
    basic: [PROBLEMS[6], PROBLEMS[8]],
    advanced: [PROBLEMS[7]],
  },

  {
    id: "t-symmetry",
    title: "函数性质:强基计划深度解析",
    subtitle: "对称性 · 奇偶性 · 单调性 · 周期性",
    intro:
      "函数与性质是高中数学的核心,也是强基计划、数学竞赛考查的重点。其核心在于对函数对称性、奇偶性、单调性、周期性等基本性质的深刻理解与综合运用,以及处理抽象函数、函数方程、不等式恒成立等复杂问题的能力。",
    propertyTable: [
      {
        combo: "奇偶性 + 单调性",
        result: "在对称区间上单调性一致(奇函数)或相反(偶函数)",
        scenario: "解不等式 x·f(x) < 0,比较 f(a) 与 f(b) 大小",
      },
      {
        combo: "对称性 + 奇偶性",
        result:
          "奇函数 ⇔ 图象关于原点 (0,0) 对称;偶函数 ⇔ 图象关于 y 轴(即 x = 0)对称",
        scenario: "已知 f(x-1) 关于 (1,0) 对称 ⇒ f(x) 关于原点对称(奇函数)",
      },
      {
        combo: "对称性 + 周期性",
        result:
          "若 f(x) 有两条对称轴 x = a, x = b,则 T = 2|a - b|;若 f(x) 有两个对称中心 (a,0),(b,0),则 T = 2|a - b|;若有一条对称轴 x = a 与一个对称中心 (b,0),则 T = 4|a - b|",
        scenario: "求复杂抽象函数的周期",
      },
      {
        combo: "单调性 + 有界性",
        result: "单调有界函数必有极限(最值)",
        scenario: "证明数列极限、求函数最值",
      },
    ],
    thinkingChain: [
      "先理解集合 A:它是一个方程的解集,n 取遍正整数。需要先化简方程,求出 A。",
      "对任意 x ∈ A,x² + ax + 1 > 0 恒成立 ⇒ 即求 a 的范围使该二次不等式在集合 A 上恒正。",
      "分离参数 a,转化为 a 大于(或小于)某个函数在 A 上的最值。",
    ],
    insight: [
      "含参根式方程的化简:遇到 ⁿ√(aⁿ),必须分 n 的奇偶性讨论,这是处理绝对值的关键。",
      "分离参数时的不等号方向:不等式两边同时除以一个负数时,不等号方向必须改变。这是极易出错的地方。",
      "利用基本不等式求最值:在应用基本不等式 a + b ≥ 2√(ab) 时,必须确保 a, b > 0。",
    ],
    basic: [PROBLEMS[0], PROBLEMS[4]],
    advanced: [PROBLEMS[1], PROBLEMS[2], PROBLEMS[5], PROBLEMS[3]],
  },
];

export const TODAY_DIAGNOSIS: DiagnosisDay = {
  date: "2026-05-03",
  totalAnswered: 6,
  correct: 1,
  wrong: 5,
  avgCorrectDifficulty: 0.7,
  avgWrongDifficulty: 0.56,
  weakPoints: [
    { name: "数形结合法", mastery: 0.2 },
    { name: "奇函数的定义与性质", mastery: 0.25 },
    { name: "函数的对称性", mastery: 0.3 },
    { name: "参数分离", mastery: 0.4 },
    { name: "周期性", mastery: 0.45 },
    { name: "单调性", mastery: 0.5 },
    { name: "二次函数", mastery: 0.55 },
    { name: "导数应用", mastery: 0.6 },
    { name: "不等式", mastery: 0.62 },
    { name: "三角函数", mastery: 0.7 },
    { name: "平面向量", mastery: 0.72 },
    { name: "数列", mastery: 0.78 },
    { name: "立体几何", mastery: 0.8 },
    { name: "概率统计", mastery: 0.85 },
  ],
};

export const PILLARS = [
  {
    id: "diagnose",
    title: "诊断与巩固",
    description: "AI 智能诊断错因,可视化知识墙补漏,精准推题与组卷。",
    color: "#a99cf2",
    items: ["AI 智能诊断错因", "可视化知识墙补漏", "同步学练分层提升", "精准推题与组卷"],
  },
  {
    id: "interact",
    title: "互动与思维培育",
    description: "交互演示动画与思维链顿悟点引导,深度拓展培优。",
    color: "#e88cb6",
    items: ["深度拓展培优", "交互演示动画", "思维链与顿悟点引导"],
  },
  {
    id: "solve",
    title: "解题与拓展",
    description: "拍照解题、分步思路点拨、智能推送变式题与方法提炼。",
    color: "#e6c14b",
    items: ["分步思路点拨", "智能推送变式题", "方法提炼", "拍照解题"],
  },
  {
    id: "knowledge",
    title: "知识体系构建",
    description: "知识图谱可视化,带图探索应用场景,归纳总结易错点。",
    color: "#7fd0a8",
    items: ["归纳总结易错点", "带图探索应用场景", "知识图谱可视化"],
  },
];

export const PHOTO_STEPS = [
  {
    id: "ocr",
    title: "AI 识别与智能分析",
    detail: "通过 OCR 与公式识别提取题干,并匹配最相近的考点与题型。",
  },
  {
    id: "thought",
    title: "分步解题思路",
    detail:
      "1. 由对称性 $f(2-x)=f(x)$ 得 $f$ 关于 $x=1$ 对称。\n2. 由奇函数性质,推出周期 $T=4$。\n3. 在一个周期内分析根的对称性。\n4. 利用对称性配对求和。",
  },
  {
    id: "chain",
    title: "思维链与顿悟点",
    detail:
      "顿悟点:对称性 + 奇偶性 ⇒ 周期性。这是抽象函数题最常见的 “破题钥匙”。",
  },
  {
    id: "variant",
    title: "同类变式题",
    detail: "为你匹配 3 道同考点变式题,涵盖填空、选择、解答三种题型。",
  },
  {
    id: "method",
    title: "方法提炼与知识点拓展",
    detail:
      "方法提炼:抽象函数题 → 找对称 → 找周期 → 配对求值。延伸阅读:函数性质强基专题。",
  },
];
