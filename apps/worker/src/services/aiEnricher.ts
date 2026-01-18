import { logger } from "../lib/logger";

export type AIInsight = {
  sentiment: "positive" | "neutral" | "negative";
  urgency: number; // 0..100
  theme: string;
  summary: string;
  model: string;
};

const DEFAULT_MODEL = "@cf/meta/llama-3.1-8b-instruct";

function clampUrgency(n: number): number {
  if (!Number.isFinite(n)) return 50;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function safeTheme(s: unknown): string {
  if (typeof s !== "string" || !s.trim()) return "other";
  const t = s.trim().toLowerCase();
  return t.length > 60 ? t.slice(0, 60) : t;
}

function safeSummary(s: unknown): string {
  if (typeof s !== "string" || !s.trim()) return "No summary available.";
  const t = s.trim();
  return t.length > 400 ? t.slice(0, 400) + "…" : t;
}

function safeSentiment(s: unknown): AIInsight["sentiment"] {
  if (s === "positive" || s === "neutral" || s === "negative") return s;
  return "neutral";
}

export class AIEnricher {
  constructor(private readonly ai: Ai) {}

  async enrich(args: { source: string; title?: string | null; body: string }): Promise<AIInsight> {
    const model = DEFAULT_MODEL;

    const prompt = `You are a product feedback triage assistant.
Return ONLY valid minified JSON with keys:
sentiment (positive|neutral|negative),
urgency (0-100),
theme (short snake_case),
summary (1-2 sentences).
No extra keys. No markdown.

Feedback source: ${args.source}
Title: ${args.title ?? "(none)"}
Body: ${args.body}`;

    let raw: unknown;
    try {
      raw = await this.ai.run(model, {
        messages: [
          { role: "system", content: "Return only JSON. No markdown." },
          { role: "user", content: prompt }
        ]
      });
    } catch (e) {
      logger.error("Workers AI call failed", { err: String(e) });
      // fail-soft default
      return {
        sentiment: "neutral",
        urgency: 50,
        theme: "other",
        summary: "AI enrichment failed; stored raw feedback only.",
        model
      };
    }


    const text =
      typeof raw === "string"
        ? raw
        : typeof (raw as any)?.response === "string"
          ? (raw as any).response
          : typeof (raw as any)?.result === "string"
            ? (raw as any).result
            : JSON.stringify(raw);

    let parsed: any = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      const match = text.match(/\{[\s\S]*\}/);
      if (match) {
        try {
          parsed = JSON.parse(match[0]);
        } catch {
          parsed = null;
        }
      }
    }

    return {
      sentiment: safeSentiment(parsed?.sentiment),
      urgency: clampUrgency(parsed?.urgency),
      theme: safeTheme(parsed?.theme),
      summary: safeSummary(parsed?.summary),
      model
    };
  }
}