CREATE INDEX IF NOT EXISTS idx_feedback_status_received
ON feedback(status, received_at);

CREATE INDEX IF NOT EXISTS idx_feedback_source_created
ON feedback(source, created_at);

CREATE INDEX IF NOT EXISTS idx_insights_theme
ON insights(theme);

CREATE INDEX IF NOT EXISTS idx_insights_urgency
ON insights(urgency);

CREATE INDEX IF NOT EXISTS idx_theme_daily_day
ON theme_daily(day);