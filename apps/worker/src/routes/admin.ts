import { Hono } from "hono";
import { HttpError, asHttpError } from "../lib/errors";
import { logger } from "../lib/logger";

function requireAdmin(c: any) {
  const token = c.req.header("x-admin-token") || "";
  const expected = c.env.ADMIN_TOKEN || "";
  if (!expected) throw new HttpError(500, "MISCONFIGURED", "ADMIN_TOKEN is not set");
  if (token !== expected) throw new HttpError(401, "UNAUTHORIZED", "Invalid admin token");
}

export function adminRoutes() {
  const app = new Hono();

  app.post("/api/admin/run-workflow", async (c) => {
    try {
      requireAdmin(c);

      const batchSize = Number(c.req.query("batch") ?? 25);
      const days = Number(c.req.query("theme_days") ?? 14);

      const instance = await c.env.FEEDBACK_WORKFLOW.create({
        params: {
          batchSize: Number.isFinite(batchSize) ? batchSize : 25,
          themeRollupDays: Number.isFinite(days) ? days : 14
        }
      });

      logger.info("workflow_triggered", { id: instance.id });

      return c.json({
        ok: true,
        workflow_instance_id: instance.id,
        status: await instance.status()
      });
    } catch (e) {
      const err = asHttpError(e);
      return c.json({ ok: false, code: err.code, message: err.message }, err.status);
    }
  });

  return app;
}