import { HttpError } from "../lib/errors";
import { IngestPayload } from "../lib/validate";

export type FeedbackRow = {
  id: string;
  source: string;
  external_ref: string | null;
  author: string | null;
  title: string | null;
  body: string;
  url: string | null;
  created_at: string;
  received_at: string;
  status: "NEW" | "PROCESSED";
};

export type InsightRow = {
  feedback_id: string;
  sentiment: "positive" | "neutral" | "negative";
  urgency: number; // 0..100
  theme: string;
  summary: string;
  extracted_at: string;
  model: string;
};

export class FeedbackRepo {
  constructor(private readonly db: D1Database) {}

  async insertFeedback(input: IngestPayload): Promise<string> {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    await this.db
      .prepare(
        `INSERT INTO feedback (id, source, external_ref, author, title, body, url, created_at, received_at, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'NEW')`
      )
      .bind(
        id,
        input.source,
        input.external_ref ?? null,
        input.author ?? null,
        input.title ?? null,
        input.body,
        input.url ?? null,
        input.created_at ?? now,
        now
      )
      .run();

    return id;
  }

  async listNewFeedback(limit: number): Promise<FeedbackRow[]> {
    const lim = Math.max(1, Math.min(limit, 100));
    const res = await this.db
      .prepare(
        `SELECT id, source, external_ref, author, title, body, url, created_at, received_at, status
         FROM feedback
         WHERE status = 'NEW'
         ORDER BY received_at ASC
         LIMIT ?`
      )
      .bind(lim)
      .all<FeedbackRow>();

    return res.results ?? [];
  }

  async markProcessed(id: string): Promise<void> {
    await this.db
      .prepare(`UPDATE feedback SET status='PROCESSED' WHERE id=?`)
      .bind(id)
      .run();
  }

  async upsertInsight(ins: InsightRow): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO insights (feedback_id, sentiment, urgency, theme, summary, extracted_at, model)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(feedback_id) DO UPDATE SET
           sentiment=excluded.sentiment,
           urgency=excluded.urgency,
           theme=excluded.theme,
           summary=excluded.summary,
           extracted_at=excluded.extracted_at,
           model=excluded.model`
      )
      .bind(
        ins.feedback_id,
        ins.sentiment,
        ins.urgency,
        ins.theme,
        ins.summary,
        ins.extracted_at,
        ins.model
      )
      .run();
  }

  async rebuildThemeDaily(days: number): Promise<void> {
    const d = Math.max(1, Math.min(days, 90));
    // Delete and rebuild for the window (simple + reliable for prototype).
    await this.db.prepare(`DELETE FROM theme_daily WHERE day >= date('now', ?)`).bind(`-${d} days`).run();

    await this.db
      .prepare(
        `INSERT INTO theme_daily(day, theme, count)
         SELECT substr(extracted_at, 1, 10) as day, theme, count(*) as count
         FROM insights
         WHERE extracted_at >= datetime('now', ?)
         GROUP BY day, theme`
      )
      .bind(`-${d} days`)
      .run();
  }

  async getSummary(days: number) {
    const d = Math.max(1, Math.min(days, 90));

    const totals = await this.db
      .prepare(
        `SELECT
           count(*) as total,
           sum(case when status='NEW' then 1 else 0 end) as new_count,
           sum(case when status='PROCESSED' then 1 else 0 end) as processed_count
         FROM feedback
         WHERE received_at >= datetime('now', ?)`
      )
      .bind(`-${d} days`)
      .first<{ total: number; new_count: number; processed_count: number }>();

    const sentiment = await this.db
      .prepare(
        `SELECT sentiment, count(*) as count
         FROM insights
         WHERE extracted_at >= datetime('now', ?)
         GROUP BY sentiment`
      )
      .bind(`-${d} days`)
      .all<{ sentiment: string; count: number }>();

    const topThemes = await this.db
      .prepare(
        `SELECT theme, count(*) as count
         FROM insights
         WHERE extracted_at >= datetime('now', ?)
         GROUP BY theme
         ORDER BY count DESC
         LIMIT 10`
      )
      .bind(`-${d} days`)
      .all<{ theme: string; count: number }>();

    return {
      window_days: d,
      totals: totals ?? { total: 0, new_count: 0, processed_count: 0 },
      sentiment: sentiment.results ?? [],
      top_themes: topThemes.results ?? []
    };
  }

  async getThemes(days: number) {
    const d = Math.max(1, Math.min(days, 90));
    const res = await this.db
      .prepare(
        `SELECT day, theme, count
         FROM theme_daily
         WHERE day >= date('now', ?)
         ORDER BY day ASC, count DESC`
      )
      .bind(`-${d} days`)
      .all<{ day: string; theme: string; count: number }>();

    return res.results ?? [];
  }

  async getUrgent(limit: number) {
    const lim = Math.max(1, Math.min(limit, 100));
    const res = await this.db
      .prepare(
        `SELECT f.id, f.source, f.title, f.url, i.sentiment, i.urgency, i.theme, i.summary, i.extracted_at
         FROM insights i
         JOIN feedback f ON f.id = i.feedback_id
         ORDER BY i.urgency DESC, i.extracted_at DESC
         LIMIT ?`
      )
      .bind(lim)
      .all<{
        id: string;
        source: string;
        title: string | null;
        url: string | null;
        sentiment: string;
        urgency: number;
        theme: string;
        summary: string;
        extracted_at: string;
      }>();

    return res.results ?? [];
  }

  async getFeedbackById(id: string): Promise<FeedbackRow> {
    const row = await this.db
      .prepare(
        `SELECT id, source, external_ref, author, title, body, url, created_at, received_at, status
         FROM feedback
         WHERE id=?`
      )
      .bind(id)
      .first<FeedbackRow>();

    if (!row) throw new HttpError(404, "NOT_FOUND", "Feedback not found");
    return row;
  }
}