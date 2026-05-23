import { Router, type IRouter } from "express";
import { HealthCheckResponse } from "@workspace/api-zod";

const router: IRouter = Router();

const handler = (_req: import("express").Request, res: import("express").Response): void => {
  const data = HealthCheckResponse.parse({ status: "ok" });
  res.json(data);
};

router.get("/healthz", handler);
// Alias commonly expected by uptime checks / task spec.
// Note: this router is mounted under /api in app.ts, so this becomes /api/health.
router.get("/health", handler);

export default router;
