import { Router, type IRouter } from "express";

import { resolveShortCode } from "../lib/short-links";
import { recordView } from "../lib/bank-views";
import { recordShortLinkView } from "../lib/short-link-views";
import { getProblem } from "../lib/bank";

const router: IRouter = Router();

router.get("/s/:code", (req, res) => {
  const code = String(req.params.code ?? "").toLowerCase();
  const id = resolveShortCode(code);
  // 只在目标题目仍然存在时才计数，避免给已删除的题号累计死链点击。
  if (id && getProblem(id)) {
    const ua = String(req.headers["user-agent"] ?? "");
    const fwd = String(req.headers["x-forwarded-for"] ?? "");
    const ip = req.ip ?? fwd.split(",")[0]?.trim() ?? "";
    recordView(id, `${ip}|${ua}`);
    // 按短码字符串维度也累一次,这样老师能在别名管理面板看到"该别名链接被打开几次"。
    // 不去重:扫码次数本身就是想看的指标,重复扫也是参与度。
    recordShortLinkView(code);
  }
  if (!id) {
    res
      .status(404)
      .type("text/html; charset=utf-8")
      .send(
        `<!doctype html><meta charset="utf-8"><title>短链已失效</title>` +
          `<div style="font-family:system-ui,-apple-system,'PingFang SC',sans-serif;` +
          `padding:48px 24px;text-align:center;color:#1f2937">` +
          `<h2 style="margin:0 0 8px">短链已失效</h2>` +
          `<p style="color:#6b7280;font-size:14px">题目可能已被删除,请向分享者索取最新链接。</p>` +
          `</div>`,
      );
    return;
  }
  res.redirect(302, `/bank/${encodeURIComponent(id)}`);
});

export default router;
