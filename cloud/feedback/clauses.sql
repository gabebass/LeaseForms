-- Only the explicit import runs this migration. Ordinary web requests never seed data.
CREATE TABLE IF NOT EXISTS standard_clause_libraries (
  path text PRIMARY KEY,
  metadata json NOT NULL,
  singleton boolean NOT NULL DEFAULT false
);
CREATE TABLE IF NOT EXISTS standard_clause_versions (
  id text PRIMARY KEY,
  library_path text NOT NULL REFERENCES standard_clause_libraries(path),
  position integer NOT NULL CHECK (position >= 0),
  family_id text NOT NULL,
  wording text NOT NULL CHECK (length(trim(wording)) > 0),
  metadata json NOT NULL DEFAULT '{}',
  UNIQUE (library_path, position)
);
CREATE TABLE IF NOT EXISTS standard_clause_approvals (
  version_id text PRIMARY KEY REFERENCES standard_clause_versions(id),
  reviewer text NOT NULL CHECK (reviewer = 'owner'),
  evidence text NOT NULL CHECK (length(trim(evidence)) > 0),
  text_sha256 text NOT NULL CHECK (text_sha256 ~ '^[0-9a-f]{64}$'),
  recorded_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS standard_clause_notes (
  variant_id text PRIMARY KEY,
  details json NOT NULL
);
CREATE TABLE IF NOT EXISTS standard_clause_migrations (
  name text PRIMARY KEY,
  applied_at timestamptz NOT NULL DEFAULT now()
);
