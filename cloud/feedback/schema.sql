CREATE TABLE IF NOT EXISTS standard_accounts (
  id uuid PRIMARY KEY,
  username text UNIQUE NOT NULL,
  display_name text NOT NULL,
  password_hash text NOT NULL,
  moderator boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS standard_feedback (
  id uuid PRIMARY KEY,
  version text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('comment', 'question', 'revision-request')),
  body text NOT NULL CHECK (char_length(body) BETWEEN 10 AND 4000),
  author text NOT NULL,
  author_id text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'published', 'hidden')),
  created_at timestamptz NOT NULL DEFAULT now(),
  moderated_by text,
  moderated_at timestamptz
);

CREATE INDEX IF NOT EXISTS standard_feedback_version_date
  ON standard_feedback (version, created_at DESC);

CREATE TABLE IF NOT EXISTS standard_feedback_actions (
  action_key text PRIMARY KEY,
  window_start timestamptz NOT NULL,
  count integer NOT NULL
);
