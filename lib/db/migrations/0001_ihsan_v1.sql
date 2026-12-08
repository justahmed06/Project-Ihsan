-- Project Ihsan v1.0 Non-Destructive Initial Schema Migration
-- Safe to run idempotently on any PostgreSQL 15+ database (Replit or external).

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_provider_id TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('hafiz', 'qari')),
  display_name TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT '',
  focus_tag TEXT NOT NULL DEFAULT 'Fluency',
  ramadan_start_date TEXT NOT NULL DEFAULT '2027-02-18',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS invitation_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  qari_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'redeemed', 'revoked', 'expired')),
  expires_at TIMESTAMPTZ NOT NULL,
  redeemed_by_hafiz_id UUID REFERENCES users(id) ON DELETE SET NULL,
  redeemed_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS invitation_codes_qari_idx ON invitation_codes(qari_id);

CREATE TABLE IF NOT EXISTS qari_student_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  qari_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  hafiz_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disconnected')),
  connected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  disconnected_at TIMESTAMPTZ,
  disconnected_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL
);

-- Enforce strictly one active Qari connection per Hafiz for v1.0
CREATE UNIQUE INDEX IF NOT EXISTS qari_student_links_one_active_hafiz_idx
  ON qari_student_links(hafiz_id)
  WHERE status = 'active';

CREATE INDEX IF NOT EXISTS qari_student_links_qari_status_idx
  ON qari_student_links(qari_id, status);

CREATE TABLE IF NOT EXISTS para_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hafiz_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  para_number INTEGER NOT NULL CHECK (para_number BETWEEN 1 AND 30),
  status TEXT NOT NULL DEFAULT 'unassessed' CHECK (status IN ('strong', 'revise', 'weak', 'unassessed')),
  last_heard_at TEXT,
  assessed_by_qari_id UUID REFERENCES users(id) ON DELETE SET NULL,
  assessed_by_qari_name TEXT,
  tajwid_note TEXT NOT NULL DEFAULT '',
  fluency_note TEXT NOT NULL DEFAULT '',
  mutashabihat_note TEXT NOT NULL DEFAULT '',
  revision_focus TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS para_assessments_hafiz_para_idx
  ON para_assessments(hafiz_id, para_number);

CREATE TABLE IF NOT EXISTS revision_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hafiz_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  qari_id UUID REFERENCES users(id) ON DELETE SET NULL,
  qari_name TEXT NOT NULL,
  para_number INTEGER NOT NULL CHECK (para_number BETWEEN 1 AND 30),
  portion_text TEXT NOT NULL,
  private_note TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS revision_assignments_hafiz_active_idx
  ON revision_assignments(hafiz_id, is_active);

CREATE TABLE IF NOT EXISTS revision_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hafiz_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  qari_id UUID REFERENCES users(id) ON DELETE SET NULL,
  qari_name TEXT NOT NULL,
  scheduled_date TEXT NOT NULL,
  scheduled_time TEXT NOT NULL,
  portion_text TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('Video call', 'In person')),
  meeting_url TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS revision_sessions_hafiz_date_idx
  ON revision_sessions(hafiz_id, scheduled_date);

CREATE INDEX IF NOT EXISTS revision_sessions_qari_date_idx
  ON revision_sessions(qari_id, scheduled_date);

CREATE TABLE IF NOT EXISTS roadmap_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hafiz_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  week_offset INTEGER NOT NULL DEFAULT 0 CHECK (week_offset IN (0, 1)),
  day_label TEXT NOT NULL,
  para_number INTEGER NOT NULL CHECK (para_number BETWEEN 1 AND 30),
  portion_text TEXT NOT NULL,
  prepared BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS roadmap_items_hafiz_idx ON roadmap_items(hafiz_id);

CREATE TABLE IF NOT EXISTS reflections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hafiz_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body_text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS reflections_hafiz_idx ON reflections(hafiz_id);
