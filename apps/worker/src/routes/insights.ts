import { Hono } from "hono";
import { asHttpError } from "../lib/errors";
import { FeedbackRepo } from "../services/feedbackRepo";

function numParam(v: string | undefined, fallback: number) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function insightsRoutes() {
  const app = new Hono();

  app.get("/api/insights/summary", async (c) => {
    try {
      const days = numParam(c.req.query("days"), 7);
      const repo = new FeedbackRepo(c.env.DB);
      const data = await repo.getSummary(days);
      return c.json({ ok: true, data });
    } catch (e) {
      const err = asHttpError(e);
      return c.json({ ok: false, code: err.code, message: err.message }, err.status);
    }
  });

  app.get("/api/insights/themes", async (c) => {
    try {
      const days = numParam(c.req.query("days"), 7);
      const repo = new FeedbackRepo(c.env.DB);
      const data = await repo.getThemes(days);
      return c.json({ ok: true, data });
    } catch (e) {
      const err = asHttpError(e);
      return c.json({ ok: false, code: err.code, message: err.message }, err.status);
    }
  });

  app.get("/api/insights/urgent", async (c) => {
    try {
      const limit = numParam(c.req.query("limit"), 20);
      const repo = new FeedbackRepo(c.env.DB);
      const data = await repo.getUrgent(limit);
      return c.json({ ok: true, data });
    } catch (e) {
      const err = asHttpError(e);
      return c.json({ ok: false, code: err.code, message: err.message }, err.status);
    }
  });

  return app;
}