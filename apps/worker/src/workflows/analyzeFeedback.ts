import { WorkflowEntrypoint, WorkflowEvent, WorkflowStep } from "cloudflare:workers";
import type { Env } from "../env";
import { logger } from "../lib/logger";
import { FeedbackRepo } from "../services/feedbackRepo";
import { AIEnricher } from "../services/aiEnricher";
import { ThemeAggregator } from "../services/themeAggregator";

type Params = {
  batchSize?: number;
  themeRollupDays?: number;
};

export class AnalyzeFeedbackWorkflow extends WorkflowEntrypoint<Env, Params> {
  async run(event: WorkflowEvent<Params>, step: WorkflowStep) {
    const batchSize = Math.max(1, Math.min(event.payload?.batchSize ?? 25, 100));
    const themeRollupDays = Math.max(1, Math.min(event.payload?.themeRollupDays ?? 14, 90));

    const repo = new FeedbackRepo(this.env.DB);
    const enricher = new AIEnricher(this.env.AI);
    const aggregator = new ThemeAggregator(repo);

    const items = await step.do("load_new_feedback", async () => {
      const rows = await repo.listNewFeedback(batchSize);
      logger.info("workflow_loaded_new", { count: rows.length });
      return rows;
    });

    for (const row of items) {
      await step.do(`enrich_${row.id}`, async () => {
        const insight = await enricher.enrich({
          source: row.source,
          title: row.title,
          body: row.body
        });

        await repo.upsertInsight({
          feedback_id: row.id,
          sentiment: insight.sentiment,
          urgency: insight.urgency,
          theme: insight.theme,
          summary: insight.summary,
          extracted_at: new Date().toISOString(),
          model: insight.model
        });

        if (this.env.VEC) {
          try {
          } catch (e) {
            logger.warn("vectorize_upsert_failed", { id: row.id, err: String(e) });
          }
        }

        await repo.markProcessed(row.id);
        logger.info("workflow_processed_one", { id: row.id, theme: insight.theme, urgency: insight.urgency });
      });
    }

    await step.do("rebuild_theme_rollups", async () => {
      await aggregator.rebuild(themeRollupDays);
      logger.info("theme_rollups_rebuilt", { days: themeRollupDays });
    });

    await step.sleep("cooldown", 1);

    return { processed: items.length, batchSize, themeRollupDays };
  }
}