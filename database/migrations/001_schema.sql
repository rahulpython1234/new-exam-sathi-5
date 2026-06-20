-- ============================================================
-- Joti — Main Schema Migration
-- Run in Supabase SQL Editor (or via supabase db push)
-- ============================================================

-- ─── CONTENT TABLES (admin-managed, public readable) ──────────────────────────

CREATE TABLE IF NOT EXISTS exams (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name              TEXT        NOT NULL,
  category          TEXT        NOT NULL CHECK (category IN ('UPSC','SSC','NEET','STATE','OTHER')),
  stage             TEXT        NOT NULL CHECK (stage IN ('prelims','mains','single','interview')),
  notification_date DATE,
  application_start DATE,
  application_end   DATE,
  admit_card_date   DATE,
  exam_date         DATE,
  result_date       DATE,
  is_active         BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS subjects (
  id            UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id       UUID    NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  name          TEXT    NOT NULL,
  weightage     INTEGER NOT NULL DEFAULT 1,   -- higher = scheduled earlier
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS topics (
  id            UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id    UUID    NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  name          TEXT    NOT NULL,
  est_minutes   INTEGER NOT NULL DEFAULT 60,  -- estimated study time
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─── USER TABLES (RLS: user sees/edits only own rows) ─────────────────────────

CREATE TABLE IF NOT EXISTS profiles (
  id                     UUID        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name              TEXT,
  target_exam_id         UUID        REFERENCES exams(id) ON DELETE SET NULL,
  daily_goal_minutes     INTEGER     NOT NULL DEFAULT 360,
  trial_started_at       TIMESTAMPTZ,
  subscription_status    TEXT        NOT NULL DEFAULT 'trial'
                           CHECK (subscription_status IN ('trial','active','expired')),
  subscription_expires_at TIMESTAMPTZ,
  xp                     INTEGER     NOT NULL DEFAULT 0,
  current_level          INTEGER     NOT NULL DEFAULT 1,
  rank_tier              TEXT        NOT NULL DEFAULT 'novice'
                           CHECK (rank_tier IN ('novice','adept','warrior','master')),
  current_streak         INTEGER     NOT NULL DEFAULT 0,
  longest_streak         INTEGER     NOT NULL DEFAULT 0,
  last_cleared_date      DATE,
  share_progress         BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS plans (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID        NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  exam_id      UUID        NOT NULL REFERENCES exams(id),
  start_date   DATE        NOT NULL,
  target_date  DATE        NOT NULL,
  total_nodes  INTEGER     NOT NULL,
  status       TEXT        NOT NULL DEFAULT 'active'
                 CHECK (status IN ('active','completed','archived')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS plan_items (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id        UUID        NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
  topic_id       UUID        NOT NULL REFERENCES topics(id),
  scheduled_date DATE        NOT NULL,
  status         TEXT        NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending','done','skipped')),
  completed_at   TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS study_logs (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID        NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  subject_id UUID        REFERENCES subjects(id) ON DELETE SET NULL,
  topic_id   UUID        REFERENCES topics(id) ON DELETE SET NULL,
  minutes    INTEGER     NOT NULL CHECK (minutes > 0),
  log_date   DATE        NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One row per user per day — upserted by the end-of-day roll-up
CREATE TABLE IF NOT EXISTS daily_results (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID        NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  result_date  DATE        NOT NULL,
  total_minutes INTEGER    NOT NULL DEFAULT 0,
  cleared      BOOLEAN     NOT NULL DEFAULT FALSE,  -- hit survival line (120 min)
  perfect      BOOLEAN     NOT NULL DEFAULT FALSE,  -- hit personal goal
  node_earned  BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, result_date)
);

CREATE TABLE IF NOT EXISTS mock_tests (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID        NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  exam_id      UUID        REFERENCES exams(id) ON DELETE SET NULL,
  title        TEXT        NOT NULL,
  total_marks  INTEGER     NOT NULL,
  scored_marks INTEGER     NOT NULL,
  test_date    DATE        NOT NULL DEFAULT CURRENT_DATE,
  notes        TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One entry per user per day — upserted with onConflict
CREATE TABLE IF NOT EXISTS journal (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID        NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  entry_date  DATE        NOT NULL DEFAULT CURRENT_DATE,
  body        TEXT        NOT NULL,
  mood        TEXT,       -- emoji or short string chosen by user
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, entry_date)
);

CREATE TABLE IF NOT EXISTS badges (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        TEXT        NOT NULL UNIQUE,
  name        TEXT        NOT NULL,
  description TEXT        NOT NULL,
  icon        TEXT        NOT NULL,  -- emoji or icon name
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS user_badges (
  id        UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id   UUID        NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  badge_id  UUID        NOT NULL REFERENCES badges(id) ON DELETE CASCADE,
  earned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, badge_id)
);

-- ─── INDEXES ──────────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_plan_items_plan_date   ON plan_items(plan_id, scheduled_date);
CREATE INDEX IF NOT EXISTS idx_study_logs_user_date   ON study_logs(user_id, log_date);
CREATE INDEX IF NOT EXISTS idx_daily_results_user_date ON daily_results(user_id, result_date);
CREATE INDEX IF NOT EXISTS idx_topics_subject          ON topics(subject_id, display_order);
CREATE INDEX IF NOT EXISTS idx_subjects_exam           ON subjects(exam_id, display_order);

-- ─── UPDATED_AT TRIGGER ───────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_journal_updated_at
  BEFORE UPDATE ON journal
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ─── ROW LEVEL SECURITY ───────────────────────────────────────────────────────

ALTER TABLE profiles      ENABLE ROW LEVEL SECURITY;
ALTER TABLE plans         ENABLE ROW LEVEL SECURITY;
ALTER TABLE plan_items    ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_logs    ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE mock_tests    ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal       ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_badges   ENABLE ROW LEVEL SECURITY;

-- Content tables: readable by all authenticated users; writable only by service role
ALTER TABLE exams     ENABLE ROW LEVEL SECURITY;
ALTER TABLE subjects  ENABLE ROW LEVEL SECURITY;
ALTER TABLE topics    ENABLE ROW LEVEL SECURITY;
ALTER TABLE badges    ENABLE ROW LEVEL SECURITY;

-- Public read on content
CREATE POLICY "exams_public_read"    ON exams    FOR SELECT USING (TRUE);
CREATE POLICY "subjects_public_read" ON subjects FOR SELECT USING (TRUE);
CREATE POLICY "topics_public_read"   ON topics   FOR SELECT USING (TRUE);
CREATE POLICY "badges_public_read"   ON badges   FOR SELECT USING (TRUE);

-- Service role can insert/update content (used by admin import)
CREATE POLICY "exams_service_write"    ON exams    FOR ALL TO service_role USING (TRUE);
CREATE POLICY "subjects_service_write" ON subjects FOR ALL TO service_role USING (TRUE);
CREATE POLICY "topics_service_write"   ON topics   FOR ALL TO service_role USING (TRUE);
CREATE POLICY "badges_service_write"   ON badges   FOR ALL TO service_role USING (TRUE);

-- Per-user data: full control over own rows only
CREATE POLICY "profiles_own"      ON profiles      FOR ALL USING (auth.uid() = id);
CREATE POLICY "plans_own"         ON plans         FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "plan_items_own"    ON plan_items    FOR ALL
  USING (EXISTS (SELECT 1 FROM plans p WHERE p.id = plan_items.plan_id AND p.user_id = auth.uid()));
CREATE POLICY "study_logs_own"    ON study_logs    FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "daily_results_own" ON daily_results FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "mock_tests_own"    ON mock_tests    FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "journal_own"       ON journal       FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "user_badges_own"   ON user_badges   FOR ALL USING (auth.uid() = user_id);
