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

-- Only an operator can grant ownership to an existing account UUID.
CREATE TABLE IF NOT EXISTS standard_clause_owner (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  account_id uuid UNIQUE NOT NULL REFERENCES standard_accounts(id)
);
CREATE TABLE IF NOT EXISTS standard_editor_sessions (
  token_hash text PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES standard_clause_owner(account_id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS standard_clause_drafts (
  variant text PRIMARY KEY,
  base_id text NOT NULL REFERENCES standard_clause_versions(id),
  base_hash text NOT NULL,
  wording text NOT NULL,
  revision uuid NOT NULL UNIQUE,
  editor uuid NOT NULL REFERENCES standard_accounts(id),
  saved_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE standard_clause_drafts ADD COLUMN IF NOT EXISTS questions json;
CREATE TABLE IF NOT EXISTS standard_clause_publications (
  version_id text PRIMARY KEY REFERENCES standard_clause_versions(id),
  base_id text NOT NULL REFERENCES standard_clause_versions(id),
  revision uuid NOT NULL UNIQUE,
  approver uuid NOT NULL REFERENCES standard_accounts(id),
  approved_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS standard_library_drafts (
  singleton boolean PRIMARY KEY CHECK (singleton),
  model json NOT NULL,
  base text NOT NULL,
  token uuid UNIQUE NOT NULL,
  editor uuid NOT NULL REFERENCES standard_accounts(id),
  saved_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS standard_library_publications (
  sequence_number integer PRIMARY KEY CHECK(sequence_number > 1),
  layout_id text UNIQUE NOT NULL,
  token uuid UNIQUE NOT NULL,
  approver uuid NOT NULL REFERENCES standard_accounts(id),
  approved_at timestamptz NOT NULL DEFAULT now()
);

-- A layout owns its interview policy. Omitted entries retain automatic behavior.
ALTER TABLE standard_library_publications ADD COLUMN IF NOT EXISTS interview_inclusion jsonb
  NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(interview_inclusion) = 'object'
    AND NOT jsonb_path_exists(interview_inclusion, '$.* ? (@ != "always" && @ != "never")'));

-- Preferred sources are layout policy, not evidence of how an answer was obtained.
ALTER TABLE standard_library_publications ADD COLUMN IF NOT EXISTS answer_sources jsonb
  NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(answer_sources) = 'object'
    AND NOT jsonb_path_exists(answer_sources, 'strict $.* ? (@.type() != "string" || (@ != "profile" && @ != "calculated" && @ != "ai"))'));

CREATE TABLE IF NOT EXISTS lease_interviews (
  id uuid PRIMARY KEY,
  owner_id text NOT NULL,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  revision uuid NOT NULL,
  snapshot json NOT NULL,
  answers jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(answers) = 'object'),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE lease_interviews ADD COLUMN IF NOT EXISTS intake jsonb
  NOT NULL DEFAULT '{"turns":[],"events":[],"decisions":{}}' CHECK (jsonb_typeof(intake)='object');

ALTER TABLE lease_interviews ADD COLUMN IF NOT EXISTS ai_created timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS ai_hour timestamptz,
  ADD COLUMN IF NOT EXISTS ai_calls integer NOT NULL DEFAULT 0;
-- Incomplete uploads are private. Only a completed generation is downloadable.
CREATE TABLE IF NOT EXISTS lease_documents (
  id uuid PRIMARY KEY,
  lease_id uuid NOT NULL REFERENCES lease_interviews(id),
  name text NOT NULL,
  size integer NOT NULL CHECK (size BETWEEN 1 AND 5000000),
  sha256 text NOT NULL CHECK (sha256 ~ '^[a-f0-9]{64}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  received integer NOT NULL DEFAULT 0 CHECK (received BETWEEN 0 AND size),
  session_uri text,
  generation text,
  CHECK ((session_uri IS NULL AND generation IS NOT NULL AND received=size)
    OR (session_uri IS NOT NULL AND generation IS NULL AND received<size))
);
CREATE INDEX IF NOT EXISTS lease_documents_lease ON lease_documents(lease_id,created_at);

CREATE INDEX IF NOT EXISTS lease_interviews_owner_date ON lease_interviews(owner_id, updated_at DESC);

-- One attempt per model call, without prompts, document text or answers.
CREATE TABLE IF NOT EXISTS lease_ai_usage (
  call_id uuid PRIMARY KEY,
  lease_id uuid NOT NULL REFERENCES lease_interviews(id),
  task text NOT NULL CHECK(task IN ('intake','extraction','review','drafting')),
  requested text NOT NULL,
  model text,
  response_id text,
  status text NOT NULL DEFAULT 'pending',
  metrics jsonb NOT NULL DEFAULT '{"cost":null}',
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);
CREATE INDEX IF NOT EXISTS lease_ai_usage_by_lease ON lease_ai_usage(lease_id,started_at);
