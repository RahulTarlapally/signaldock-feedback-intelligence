import { Hono } from "hono";
import type { Env } from "./env";
import { asHttpError } from "./lib/errors";
import { logger } from "./lib/logger";

import { ingestRoutes } from "./routes/ingest";
import { insightsRoutes } from "./routes/insights";
import { adminRoutes } from "./routes/admin";

 export { AnalyzeFeedbackWorkflow } from "./workflows/analyzeFeedback";

const DASHBOARD_HTML = await (async () => {
  return null;
})();

const app = new Hono<{ Bindings: Env }>();

app.onError((err, c) => {
  const e = asHttpError(err);
  logger.error("request_error", { code: e.code, msg: e.message });
  return c.json({ ok: false, code: e.code, message: e.message }, e.status);
});

import dashboardHtml from "./ui/dashboard.html";
import dashboardJs from "./ui/dashboard.js";
import stylesCss from "./ui/styles.css";

app.get("/", (c) => c.html(dashboardHtml));

app.get("/ui/dashboard.js", (c) =>
  new Response(dashboardJs, { headers: { "content-type": "application/javascript; charset=utf-8" } })
);

app.get("/ui/styles.css", (c) =>
  new Response(stylesCss, { headers: { "content-type": "text/css; charset=utf-8" } })
);

app.get("/health", (c) => c.json({ ok: true, env: c.env.ENVIRONMENT, ts: new Date().toISOString() }));

app.route("/", ingestRoutes());
app.route("/", insightsRoutes());
app.route("/", adminRoutes());

export default {
  fetch: app.fetch
};