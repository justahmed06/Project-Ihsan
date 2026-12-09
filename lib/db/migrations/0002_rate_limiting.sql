-- Project Ihsan v1.0 — Non-destructive migration 0002: PostgreSQL-backed distributed rate limiting
-- Suitable for Replit Autoscale and multi-instance deployments.

CREATE TABLE IF NOT EXISTS rate_limit_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket_key TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS rate_limit_events_bucket_created_idx
  ON rate_limit_events (bucket_key, created_at);

CREATE INDEX IF NOT EXISTS rate_limit_events_created_at_idx
  ON rate_limit_events (created_at);
