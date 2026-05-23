import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes";
import shortLinkRouter from "./routes/short-link";
import { logger } from "./lib/logger";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors());
app.use(express.json({ limit: "25mb" }));
app.use(express.urlencoded({ extended: true, limit: "25mb" }));

app.use("/api", router);
// Short links live at the root path `/s/:code` (configured as a service path
// in artifact.toml so the proxy forwards /s/* here, separate from /api).
app.use(shortLinkRouter);

app.get("/api/demo", (_req, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end(`<!DOCTYPE html>
<html lang="zh">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>探数一 · AI推荐几何题演示</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;background:#f5f6fa;display:flex;justify-content:center;align-items:flex-start;min-height:100vh;padding:32px 16px}
  .phone{width:375px;background:#fff;border-radius:28px;box-shadow:0 8px 40px rgba(0,0,0,0.18);overflow:hidden}
  .statusbar{background:#1a1a2e;height:44px;display:flex;align-items:center;justify-content:space-between;padding:0 20px;color:#fff;font-size:13px;font-weight:600}
  .header{background:#1a1a2e;padding:12px 20px 16px;color:#fff}
  .header h1{font-size:18px;font-weight:700}
  .header p{font-size:12px;color:#8888aa;margin-top:2px}
  .tag{display:inline-block;background:#6c63ff22;color:#a78bfa;border:1px solid #6c63ff55;border-radius:20px;font-size:11px;padding:2px 10px;margin-top:8px}
  .content{padding:16px}
  .card{background:#fff;border:1.5px solid #e8e8f0;border-radius:16px;padding:16px;margin-bottom:12px;box-shadow:0 2px 12px rgba(100,100,200,0.07)}
  .card-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}
  .badge{background:#6c63ff;color:#fff;border-radius:8px;font-size:11px;padding:3px 10px;font-weight:600}
  .diff{display:flex;gap:4px;align-items:center}
  .dot{width:8px;height:8px;border-radius:50%}
  .filled{background:#f59e0b}
  .empty{background:#e5e7eb}
  .figure-box{background:#f8f8ff;border:1px solid #e0e0f0;border-radius:12px;padding:12px;margin-bottom:12px;display:flex;justify-content:center}
  .figure-box svg{max-width:100%;height:auto}
  .problem-text{font-size:14px;line-height:1.8;color:#1a1a2e;margin-bottom:12px}
  .tags-row{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}
  .ktag{background:#f0f0ff;color:#6c63ff;border-radius:10px;font-size:11px;padding:2px 9px}
  .answer-btn{width:100%;background:linear-gradient(135deg,#6c63ff,#a78bfa);color:#fff;border:none;border-radius:12px;padding:10px;font-size:14px;font-weight:600}
  .label{font-size:13px;color:#888;margin-bottom:8px}
  .ai-chip{display:inline-flex;align-items:center;gap:4px;background:linear-gradient(135deg,#6c63ff22,#a78bfa22);border:1px solid #a78bfa55;border-radius:20px;padding:3px 10px;font-size:11px;color:#7c3aed;font-weight:600;margin-bottom:14px}
  .nav{display:flex;border-top:1px solid #eee;padding:8px 0 12px}
  .nav-item{flex:1;text-align:center;font-size:10px;color:#aaa;padding:4px 0}
  .nav-item.active{color:#6c63ff;font-weight:700}
  .nav-icon{font-size:18px;display:block;margin-bottom:2px}
</style>
</head>
<body>
<div class="phone">
  <div class="statusbar"><span>9:41</span><span>探数一</span><span>●●●</span></div>
  <div class="header">
    <h1>AI 智能推荐</h1>
    <p>根据薄弱点为你精选题目</p>
    <span class="tag">几何 · 将军饮马最短路径</span>
  </div>
  <div class="content">
    <div class="ai-chip">✨ AI 已生成推荐题（含图形）</div>
    <div class="label">推荐题目</div>
    <div class="card">
      <div class="card-header">
        <span class="badge">解答题</span>
        <div class="diff">
          <span class="dot filled"></span><span class="dot filled"></span>
          <span class="dot filled"></span><span class="dot filled"></span>
          <span class="dot empty"></span>
        </div>
      </div>
      <div class="figure-box">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 180" width="220">
          <rect x="0" y="0" width="240" height="180" fill="#f0f0ff"/>
          <!-- 河岸 -->
          <line x1="20" y1="130" x2="220" y2="130" stroke="#555" stroke-width="2"/>
          <text x="224" y="134" font-size="12" fill="#333" font-style="italic">l</text>
          <!-- A点 -->
          <circle cx="70" cy="75" r="3" fill="#1a1a2e"/>
          <text x="56" y="70" font-size="12" fill="#1a1a2e" font-weight="bold">A</text>
          <!-- B点 -->
          <circle cx="170" cy="50" r="3" fill="#1a1a2e"/>
          <text x="175" y="45" font-size="12" fill="#1a1a2e" font-weight="bold">B</text>
          <!-- A的对称点A' -->
          <circle cx="70" cy="185" r="3" fill="#888"/>
          <text x="54" y="170" font-size="11" fill="#888">A'</text>
          <!-- 辅助虚线 -->
          <line x1="70" y1="75" x2="70" y2="130" stroke="#aaa" stroke-width="1.5" stroke-dasharray="4 3"/>
          <line x1="170" y1="50" x2="170" y2="130" stroke="#aaa" stroke-width="1.5" stroke-dasharray="4 3"/>
          <!-- 垂足标注 -->
          <text x="60" y="147" font-size="10" fill="#888">C</text>
          <text x="172" y="147" font-size="10" fill="#888">D</text>
          <!-- A'到B的最短路径（紫色）-->
          <line x1="70" y1="185" x2="170" y2="50" stroke="#6c63ff" stroke-width="2"/>
          <!-- P点 -->
          <circle cx="113" cy="130" r="4" fill="#6c63ff"/>
          <text x="117" y="124" font-size="12" fill="#6c63ff" font-weight="bold">P</text>
          <!-- AP 和 PB 路径（橙色）-->
          <line x1="70" y1="75" x2="113" y2="130" stroke="#f59e0b" stroke-width="2.5"/>
          <line x1="113" y1="130" x2="170" y2="50" stroke="#f59e0b" stroke-width="2.5"/>
          <!-- 图例 -->
          <line x1="20" y1="18" x2="36" y2="18" stroke="#f59e0b" stroke-width="2.5"/>
          <text x="40" y="22" font-size="10" fill="#555">AP+PB（最短路径）</text>
          <line x1="20" y1="34" x2="36" y2="34" stroke="#6c63ff" stroke-width="2"/>
          <text x="40" y="38" font-size="10" fill="#555">A'B（辅助线）</text>
        </svg>
      </div>
      <div class="problem-text">
        如图，直线 <i>l</i> 表示一条笔直的河岸，点 A 和 B 位于河岸同侧。已知 A 到河岸的距离为 4 cm，B 到河岸的距离为 6 cm，AB 在河岸上的垂足间距为 8 cm。在河岸 <i>l</i> 上选一点 P，使路径 AP+PB 最短。求最短路径的长度。
      </div>
      <div class="tags-row">
        <span class="ktag">将军饮马</span>
        <span class="ktag">最短路径</span>
        <span class="ktag">轴对称</span>
        <span class="ktag">中考真题</span>
      </div>
      <button class="answer-btn">查看解析</button>
    </div>
  </div>
  <div class="nav">
    <div class="nav-item"><span class="nav-icon">📚</span>题库</div>
    <div class="nav-item active"><span class="nav-icon">✨</span>推荐</div>
    <div class="nav-item"><span class="nav-icon">📝</span>组卷</div>
    <div class="nav-item"><span class="nav-icon">📷</span>拍题</div>
  </div>
</div>
</body>
</html>`);
});

export default app;
