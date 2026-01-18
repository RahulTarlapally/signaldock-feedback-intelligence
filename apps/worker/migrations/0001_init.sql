PRAGMA foreign_keys=ON;

CREATE TABLE IF NOT EXISTS feedback (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL,
  external_ref TEXT,
  author TEXT,
  title TEXT,
  body TEXT NOT NULL,
  url TEXT,
  created_at TEXT NOT NULL,
  received_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'NEW'
);

CREATE TABLE IF NOT EXISTS insights (
  feedback_id TEXT PRIMARY KEY,
  sentiment TEXT NOT NULL,
  urgency INTEGER NOT NULL,
  theme TEXT NOT NULL,
  summary TEXT NOT NULL,
  extracted_at TEXT NOT NULL,
  model TEXT NOT NULL,
  FOREIGN KEY(feedback_id) REFERENCES feedback(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS theme_daily (
  day TEXT NOT NULL,
  theme TEXT NOT NULL,
  count INTEGER NOT NULL,
  PRIMARY KEY(day, theme)
);