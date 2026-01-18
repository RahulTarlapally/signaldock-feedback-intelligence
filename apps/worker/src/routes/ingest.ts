import { Hono } from "hono";
import { asHttpError, HttpError } from "../lib/errors";
import { logger } from "../lib/logger";
import { parseJson, validateIngestPayload, type IngestPayload } from "../lib/validate";
import { FeedbackRepo } from "../services/feedbackRepo";

export function ingestRoutes() {
  const app = new Hono();

  app.post("/api/ingest", async (c) => {
    try {
      const raw = await c.req.text();
      const body = parseJson<IngestPayload>(raw);
      const payload = validateIngestPayload(body);

      const repo = new FeedbackRepo(c.env.DB);
      const id = await repo.insertFeedback(payload);

      logger.info("feedback_ingested", { id, source: payload.source });

      return c.json({ ok: true, id }, 201);
    } catch (e) {
      const err = asHttpError(e);
      return c.json({ ok: false, code: err.code, message: err.message, details: err.details }, err.status);
    }
  });

  return app;
}