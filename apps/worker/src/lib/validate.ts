import { HttpError } from "./errors";

export type IngestPayload = {
  source: "support" | "discord" | "github" | "twitter" | "email" | string;
  title?: string;
  body: string;
  url?: string;
  author?: string;
  external_ref?: string;
  created_at?: string; // ISO string
};

export function parseJson<T>(raw: string): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new HttpError(400, "BAD_JSON", "Invalid JSON body");
  }
}

export function requireString(v: unknown, field: string, maxLen = 20000): string {
  if (typeof v !== "string" || v.trim().length === 0) {
    throw new HttpError(400, "VALIDATION_ERROR", `Missing or invalid "${field}"`);
  }
  if (v.length > maxLen) {
    throw new HttpError(400, "VALIDATION_ERROR", `"${field}" is too long`);
  }
  return v;
}

export function optionalString(v: unknown, maxLen = 5000): string | undefined {
  if (v === undefined || v === null) return undefined;
  if (typeof v !== "string") return undefined;
  const s = v.trim();
  if (!s) return undefined;
  if (s.length > maxLen) return s.slice(0, maxLen);
  return s;
}

export function parseIsoOrNow(v: unknown): string {
  if (typeof v !== "string" || v.trim().length === 0) return new Date().toISOString();
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return new Date().toISOString();
  return d.toISOString();
}

export function validateIngestPayload(p: IngestPayload): IngestPayload {
  const source = requireString(p.source, "source", 64);
  const body = requireString(p.body, "body", 20000);

  return {
    source,
    body,
    title: optionalString(p.title, 300),
    url: optionalString(p.url, 1000),
    author: optionalString(p.author, 200),
    external_ref: optionalString(p.external_ref, 200),
    created_at: parseIsoOrNow(p.created_at)
  };
}