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

-- Explicit migration inventory. Never infer meaning from input type or answer source.
CREATE TABLE IF NOT EXISTS standard_element_baseline (
  field_id text PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('fact','dealTerm','derived'))
);
INSERT INTO standard_element_baseline(field_id,kind) VALUES
  ('Matter Number','fact'),
  ('Date Signed','fact'),
  ('Preparer is Attorney','fact'),
  ('Lessors','fact'),
  ('Lessor Name','fact'),
  ('Lessor Type','fact'),
  ('This Lessor is Client','fact'),
  ('Lessor Address1','fact'),
  ('Lessor Address2','fact'),
  ('Lessor City','fact'),
  ('Lessor State','fact'),
  ('Lessor Zipcode','fact'),
  ('Lessor Entity Description','fact'),
  ('Signers for Lessor Entity','fact'),
  ('Signer for Lessor Entity','fact'),
  ('Title of Signer for Lessor Entity','fact'),
  ('Lessor Marital Status','fact'),
  ('Include Spouse on Lease','dealTerm'),
  ('Lessor Spouse Name','fact'),
  ('Lessor Gender','fact'),
  ('Lessees','fact'),
  ('Lessee Name','fact'),
  ('Lessee Type','fact'),
  ('Lessee Healthcare Provider','fact'),
  ('This Lessee is Client','fact'),
  ('Lessee Address1','fact'),
  ('Lessee Address2','fact'),
  ('Lessee City','fact'),
  ('Lessee State','fact'),
  ('Lessee Zipcode','fact'),
  ('Lessee Entity Description','fact'),
  ('Signers for Lessee Entity','fact'),
  ('Signer for Lessee Entity','fact'),
  ('Title of Signer for Lessee Entity','fact'),
  ('Include Healthcare Tenant Provisions','dealTerm'),
  ('Include Guaranty Agreement','dealTerm'),
  ('Guarantors','fact'),
  ('Guarantor Name','fact'),
  ('Include Maximum Guaranty Amount','dealTerm'),
  ('Maximum Guaranty Amount','dealTerm'),
  ('Guaranteed Amount Reduced by Rent Paid','dealTerm'),
  ('Property Address','fact'),
  ('County of Property','fact'),
  ('State of Property','fact'),
  ('Is a Multi-Tenant Property','fact'),
  ('Include Project Name','dealTerm'),
  ('Project Name','fact'),
  ('Legal Description on Exhibit','dealTerm'),
  ('Legal Description','fact'),
  ('Permitted Use of Leased Premises','dealTerm'),
  ('Include Exclusive Lessee Parking','dealTerm'),
  ('Include Lessor Approved Signage etc','dealTerm'),
  ('Include Property Rules and Regulations','dealTerm'),
  ('Allow Subletting and Assignment to Certain Parties','dealTerm'),
  ('Leased Premises has POA or Covenants','fact'),
  ('POA Dues Paid By','dealTerm'),
  ('Possession Date','dealTerm'),
  ('Commencement Date Type','dealTerm'),
  ('Commencement Date','dealTerm'),
  ('Number of Days between Possession and Commencement','dealTerm'),
  ('Number of Days between Possession and Outside Date','dealTerm'),
  ('Term Length','dealTerm'),
  ('Termination Date','dealTerm'),
  ('Rent Type','dealTerm'),
  ('Base Rent Amount','dealTerm'),
  ('Rent Received By','dealTerm'),
  ('Late Fee','dealTerm'),
  ('Dishonored Check Fee','dealTerm'),
  ('Payment Address1','fact'),
  ('Payment Address2','fact'),
  ('Payment City','fact'),
  ('Payment State','fact'),
  ('Payment Zipcode','fact'),
  ('Include Tenant Proportionate Share of Expenses','dealTerm'),
  ('Lessee''s Initial Proportionate Share','derived'),
  ('Include Applicable Minimum Occupancy Rate','dealTerm'),
  ('Applicable Minimum Occupancy Rate','dealTerm'),
  ('Property has Common Area Maintenance','fact'),
  ('Party Responsible for Common Area Maintenance','dealTerm'),
  ('Lessee''s Initial Monthly CAM','derived'),
  ('Responsibility for Real Estate Taxes','dealTerm'),
  ('Base Tax Year','dealTerm'),
  ('Lessee''s Initial Monthly Real Estate Taxes','derived'),
  ('Party Responsible for Building Services','dealTerm'),
  ('Party Responsible for Janitorial Services','dealTerm'),
  ('Party Responsible for Telecommunications Services','dealTerm'),
  ('Number of Days to Restore Premises after Casualty','dealTerm'),
  ('Include Lessor Alterations to Leased Premises','dealTerm'),
  ('Include Lessee Alterations to Leased Premises','dealTerm'),
  ('Include Lessee Improvement Allowance','dealTerm'),
  ('Amount of Lessee Improvement Allowance','dealTerm'),
  ('Final Plans to be agreed upon later','dealTerm'),
  ('Days to agree upon plans and specifications','dealTerm'),
  ('Responsibility for Property Insurance','dealTerm'),
  ('Base Policy Year for Property Insurance','dealTerm'),
  ('Lessee''s Initial Monthly Property Insurance','derived'),
  ('Tenant Insurance Per Occurrence Limit','dealTerm'),
  ('Tenant Insurance Aggregate Limit','dealTerm'),
  ('Include Option to Extend Term','dealTerm'),
  ('Number of Options to Add to Term','dealTerm'),
  ('Number of Additional Terms Under Option to Extend','dealTerm'),
  ('Length of Additional Terms Under Option to Extend','dealTerm'),
  ('Extension Term Rent Type','dealTerm'),
  ('Include Option to Purchase','dealTerm'),
  ('Include Right of First Refusal','dealTerm'),
  ('Option to Purchase Type','dealTerm'),
  ('Option to Purchase Exercise Price','dealTerm'),
  ('Lessee Given a Credit for Base Rent Paid','dealTerm'),
  ('Credit as Percentage of Base Rent','dealTerm'),
  ('Lease Brokers','fact'),
  ('Lessor''s Broker','fact'),
  ('Landlord Broker Compensated By','dealTerm'),
  ('Lessee''s Broker','fact'),
  ('Tenant Broker Compensated By','dealTerm'),
  ('Attorney Initials','fact'),
  ('Attorney Name','fact'),
  ('Attorney Bar Number','fact'),
  ('Attorney Firm Name','fact'),
  ('Attorney Phone Number','fact'),
  ('Attorney Facsimile Number','fact'),
  ('Attorney Email Address','fact'),
  ('Include Identification of Represented Party','dealTerm'),
  ('Include Conflict of Interest Waiver','dealTerm'),
  ('Attorney Firm Address1','fact'),
  ('Attorney Firm Address2','fact'),
  ('Attorney Firm City','fact'),
  ('Attorney Firm State','fact'),
  ('Attorney Firm Zipcode','fact')
ON CONFLICT (field_id) DO NOTHING;

-- Publish a full map with each new layout. Legacy layouts use the migration inventory.
ALTER TABLE standard_library_publications ADD COLUMN IF NOT EXISTS element_kinds jsonb
  CHECK (jsonb_typeof(element_kinds) = 'object'
    AND NOT jsonb_path_exists(element_kinds, 'strict $.* ? (@.type() != "string" || (@ != "fact" && @ != "dealTerm" && @ != "derived"))'));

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

-- Provider catalog. Seeds run once per key and never replace a published version.
CREATE TABLE IF NOT EXISTS ai_models (
  model text PRIMARY KEY, provider text NOT NULL DEFAULT 'OpenAI' CHECK(provider='OpenAI'),
  active boolean NOT NULL DEFAULT true, follow boolean NOT NULL DEFAULT false,
  verified timestamptz, pending integer[], warning text
);
CREATE TABLE IF NOT EXISTS ai_prices (
  id serial PRIMARY KEY, model text NOT NULL REFERENCES ai_models,
  rates integer[] NOT NULL CHECK(cardinality(rates)=4 AND 0<=ALL(rates)),
  effective timestamptz NOT NULL DEFAULT clock_timestamp(), source text NOT NULL,
  UNIQUE(model,effective)
);
CREATE TABLE IF NOT EXISTS ai_tasks (
  task text PRIMARY KEY CHECK(task IN ('intake','extraction','review','drafting')),
  model text REFERENCES ai_models
);
CREATE TABLE IF NOT EXISTS ai_settings (
  singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
  revision integer NOT NULL DEFAULT 1, checked timestamptz, problem text
);
ALTER TABLE ai_settings
  ADD COLUMN IF NOT EXISTS default_hourly integer NOT NULL DEFAULT 30 CHECK(default_hourly BETWEEN 0 AND 1000000),
  ADD COLUMN IF NOT EXISTS admin_hourly integer NOT NULL DEFAULT 30 CHECK(admin_hourly BETWEEN 0 AND 1000000);
INSERT INTO ai_settings(singleton) VALUES(true) ON CONFLICT DO NOTHING;
INSERT INTO ai_models(model,follow) VALUES ('gpt-6.2-sol',true),('gpt-6.1-terra',true),
  ('gpt-6.3-astra',true),('gpt-4.1-mini',false) ON CONFLICT DO NOTHING;
INSERT INTO ai_prices(model,rates,effective,source) VALUES
 ('gpt-6.2-sol',ARRAY[2000,100,2500,10000],'2026-12-20T00:00Z','Migration'),
 ('gpt-6.1-terra',ARRAY[1000,50,1250,5000],'2026-12-20T00:00Z','Migration'),
 ('gpt-6.3-astra',ARRAY[8000,400,10000,40000],'2026-12-20T00:00Z','Migration'),
 ('gpt-4.1-mini',ARRAY[400,100,400,1600],'2026-12-20T00:00Z','Migration')
 ON CONFLICT DO NOTHING;
INSERT INTO ai_tasks VALUES ('intake','gpt-6.2-sol'),('extraction','gpt-6.1-terra'),
 ('review','gpt-6.3-astra'),('drafting','gpt-6.3-astra') ON CONFLICT DO NOTHING;
ALTER TABLE lease_ai_usage ADD COLUMN IF NOT EXISTS price_id integer REFERENCES ai_prices;
CREATE TABLE IF NOT EXISTS ai_admin_log (
 id serial PRIMARY KEY, at timestamptz NOT NULL DEFAULT clock_timestamp(), actor text NOT NULL,
 operation text NOT NULL, details jsonb NOT NULL
);

-- Commercial rates are immutable USD nanodollars, independent of provider estimates.
CREATE TABLE IF NOT EXISTS commercial_plans (
 id serial PRIMARY KEY, name text NOT NULL, channel text NOT NULL CHECK(channel IN ('web','mcp')),
 monthly bigint NOT NULL CHECK(monthly>=0), per_lease bigint NOT NULL CHECK(per_lease>=0),
 per_call bigint NOT NULL CHECK(per_call>=0), per_token bigint NOT NULL CHECK(per_token>=0),
 created timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE commercial_plans ADD COLUMN IF NOT EXISTS hourly integer CHECK(channel='web' AND hourly BETWEEN 0 AND 1000000 OR hourly IS NULL);
CREATE TABLE IF NOT EXISTS commercial_terms (
 id serial PRIMARY KEY, customer text NOT NULL, channel text NOT NULL, plan integer REFERENCES commercial_plans,
 starts timestamptz NOT NULL DEFAULT clock_timestamp(), ends timestamptz,
 key_hash text UNIQUE
);
CREATE UNIQUE INDEX IF NOT EXISTS one_current_contract ON commercial_terms(customer,channel) WHERE ends IS NULL;
CREATE TABLE IF NOT EXISTS commercial_mcp_reads (
 event uuid PRIMARY KEY, contract integer NOT NULL REFERENCES commercial_terms, occurred timestamptz NOT NULL DEFAULT clock_timestamp()
);
-- Assign a plan at event time. Later changes cannot reprice previous events.
CREATE OR REPLACE VIEW commercial_statement AS
WITH events AS (
 SELECT owner_id customer,'web' channel,ai_created occurred,1 leases,0 calls,0 tokens,0::bigint cost,0 missing FROM lease_interviews
 UNION ALL SELECT l.owner_id,'web',u.started_at,0,(u.status='completed')::int,
 CASE WHEN u.status='completed' THEN COALESCE((metrics->>'input')::int+(metrics->>'output')::int,0) ELSE 0 END,
 COALESCE((metrics->>'cost')::bigint,0),((metrics->>'cost') IS NULL)::int
 FROM lease_ai_usage u JOIN lease_interviews l ON l.id=u.lease_id
 UNION ALL SELECT t.customer,'mcp',r.occurred,0,1,0,0,0 FROM commercial_mcp_reads r JOIN commercial_terms t ON t.id=r.contract
), activity AS (
 SELECT e.*,date_trunc('month',occurred AT TIME ZONE 'UTC') period,t.plan FROM events e
 LEFT JOIN commercial_terms t ON t.customer=e.customer AND t.channel=e.channel AND e.occurred>=t.starts AND (t.ends IS NULL OR e.occurred<t.ends)
), subscriptions AS (
 SELECT DISTINCT ON(customer,channel,period) customer,channel,period,plan
 FROM commercial_terms t CROSS JOIN LATERAL generate_series(date_trunc('month',starts AT TIME ZONE 'UTC'),
 (coalesce(ends-interval '1 microsecond',now()) AT TIME ZONE 'UTC'),interval '1 month') period
 WHERE plan IS NOT NULL ORDER BY customer,channel,period,starts,id
), lines AS (
 SELECT customer,channel,period,plan,leases,calls,tokens,cost,missing,0 recurring FROM activity
 UNION ALL SELECT customer,channel,period,plan,0,0,0,0,0,1 FROM subscriptions
)
SELECT customer,lines.channel,to_char(period,'YYYY-MM') AS month,plan,p.name,
 sum(leases) leases,sum(calls) calls,sum(tokens) tokens,sum(cost) cost,sum(missing) missing,
 sum(recurring*p.monthly+leases*p.per_lease+calls*p.per_call+tokens*p.per_token) charge
 FROM lines LEFT JOIN commercial_plans p ON p.id=plan GROUP BY customer,lines.channel,period,plan,p.name;

-- Append-only catalog. Each document references the exact template used at creation.
CREATE TABLE IF NOT EXISTS document_template_versions (
  code text NOT NULL CHECK(code ~ '^[a-z][a-z0-9-]{0,63}$'),
  revision integer NOT NULL CHECK(revision>0),
  name text NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 120),
  description text NOT NULL CHECK(length(trim(description)) BETWEEN 1 AND 600),
  position integer NOT NULL CHECK(position BETWEEN 0 AND 99999),
  status text NOT NULL CHECK(status IN ('available','planned','hidden')),
  workflow text CHECK(workflow IN ('commercial-lease')),
  changed_by uuid REFERENCES standard_accounts(id),
  changed_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY(code,revision),
  CHECK(status<>'available' OR workflow IS NOT NULL)
);
INSERT INTO document_template_versions(code,revision,name,description,position,status,workflow) VALUES
 ('lease',1,'Commercial lease','Start with a conversation, upload a letter of intent or use the guided form.',10,'available','commercial-lease'),
 ('amendment',1,'Lease amendment','Change specific terms of an existing lease.',20,'planned',NULL),
 ('assignment',1,'Assignment and assumption','Transfer a tenant’s lease interest and obligations.',30,'planned',NULL),
 ('snda',1,'Subordination, nondisturbance and attornment agreement','Address the relationship between tenant, landlord and lender.',40,'planned',NULL)
 ON CONFLICT(code,revision) DO NOTHING;
CREATE OR REPLACE VIEW document_templates AS
 SELECT DISTINCT ON(code) code,revision,name,description,position,status,workflow,changed_at
 FROM document_template_versions ORDER BY code,revision DESC;

ALTER TABLE lease_interviews
 ADD COLUMN IF NOT EXISTS template_code text NOT NULL DEFAULT 'lease',
 ADD COLUMN IF NOT EXISTS template_revision integer NOT NULL DEFAULT 1;
DO $$
BEGIN
  IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conname='lease_template_version_fk' AND conrelid='lease_interviews'::regclass) THEN
    ALTER TABLE lease_interviews ADD CONSTRAINT lease_template_version_fk
      FOREIGN KEY(template_code,template_revision) REFERENCES document_template_versions(code,revision);
  END IF;
END $$;

-- User-private reusable party information, independent of lease snapshots.
CREATE TABLE IF NOT EXISTS party_profiles (
  id uuid PRIMARY KEY,
  owner_id text NOT NULL,
  revision uuid NOT NULL,
  profile jsonb NOT NULL CHECK (jsonb_typeof(profile)='object'),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS party_profiles_owner ON party_profiles(owner_id);

-- Immutable rule releases. The first 13 releases preserve pre-SQL lease pins.
CREATE TABLE IF NOT EXISTS standard_rule_versions (
  id text PRIMARY KEY,
  root text NOT NULL,
  number integer NOT NULL CHECK (number > 0),
  base_id text REFERENCES standard_rule_versions(id),
  definition jsonb NOT NULL CHECK (jsonb_typeof(definition)='object'),
  sha256 text NOT NULL CHECK (sha256 ~ '^[a-f0-9]{64}$'),
  published_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  revision uuid UNIQUE,
  approver uuid REFERENCES standard_accounts(id),
  evidence text NOT NULL,
  UNIQUE(root,number),
  CHECK (root ~ '^leaseforms[.]rule[.]hvac[.][a-z0-9-]+@1$'
    AND id=split_part(root,'@',1)||'@'||number::text),
  CHECK ((number=1 AND base_id IS NULL AND revision IS NULL AND approver IS NULL AND evidence='hvac-baseline-v1')
    OR (number>1 AND base_id IS NOT NULL AND base_id=split_part(root,'@',1)||'@'||(number-1)::text
        AND revision IS NOT NULL AND approver IS NOT NULL AND evidence='publication:'||revision::text))
);
CREATE TABLE IF NOT EXISTS standard_rule_drafts (
  root text PRIMARY KEY REFERENCES standard_rule_versions(id),
  base_id text NOT NULL REFERENCES standard_rule_versions(id),
  base_hash text NOT NULL,
  revision uuid NOT NULL UNIQUE,
  definition jsonb NOT NULL,
  editor uuid NOT NULL REFERENCES standard_accounts(id),
  saved_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE OR REPLACE FUNCTION protect_rule_publications() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Published rule revisions cannot be changed';
END $$;
-- Screening rules have an any-of test followed by a separate inventory check.
-- Keep them outside the pinned HVAC rule set and the all-conditions editor.
CREATE TABLE IF NOT EXISTS standard_applicability_rules (
  id text PRIMARY KEY,
  scope jsonb NOT NULL,
  definition jsonb NOT NULL,
  evidence text NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_trigger WHERE tgrelid='standard_applicability_rules'::regclass
                 AND tgname='immutable_applicability_rule') THEN
    CREATE TRIGGER immutable_applicability_rule BEFORE UPDATE OR DELETE ON standard_applicability_rules
      FOR EACH ROW EXECUTE FUNCTION protect_rule_publications();
  END IF;
  IF EXISTS (SELECT FROM pg_roles WHERE rolname='postgres') THEN
    GRANT ALL PRIVILEGES ON TABLE standard_applicability_rules TO postgres;
  END IF;
END $$;
INSERT INTO standard_applicability_rules(id,scope,definition,evidence) VALUES (
  'leaseforms.rule.applicability.shared-building-systems@1',
  '{"family":"Maintenance, Repairs and Services","topic":"Building Systems","name":"Shared Building Systems applicability"}',
  '{"anyOf":[
    {"key":"multiplePremises","label":"Does the property contain multiple tenant premises?"},
    {"key":"commonAreas","label":"Does the property have Common Areas?"},
    {"key":"sharedInfrastructure","label":"Are systems shared across buildings or properties?"}],
    "confirm":{"key":"confirmedSystems","label":"Has the inventory identified any systems serving multiple premises or Common Areas?"},
    "term":"leaseforms.term.shared-building-systems@1"}',
  'owner-2026-12-23-shared-building-systems-applicability'
) ON CONFLICT DO NOTHING;

-- Owner-authored catalog rules are separate from the executable HVAC snapshot.
-- Revision zero is the working draft. Positive revisions are immutable.
CREATE TABLE IF NOT EXISTS standard_library_rules (
  root text NOT NULL,
  number integer NOT NULL CHECK(number >= 0),
  base_number integer NOT NULL CHECK(base_number >= 0),
  scope jsonb NOT NULL,
  definition jsonb NOT NULL,
  bindings jsonb NOT NULL,
  sha256 text NOT NULL,
  revision uuid NOT NULL,
  actor uuid NOT NULL REFERENCES standard_accounts(id),
  recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY(root,number),
  CHECK(number=0 OR number=base_number+1)
);
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_trigger WHERE tgrelid='standard_library_rules'::regclass AND tgname='immutable_library_rule') THEN
    CREATE TRIGGER immutable_library_rule BEFORE UPDATE OR DELETE ON standard_library_rules
      FOR EACH ROW WHEN (OLD.number > 0) EXECUTE FUNCTION protect_rule_publications();
  END IF;
  IF EXISTS (SELECT FROM pg_roles WHERE rolname='postgres') THEN
    GRANT ALL PRIVILEGES ON TABLE standard_library_rules TO postgres;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_trigger WHERE tgrelid='standard_rule_versions'::regclass AND tgname='immutable_rule') THEN
    CREATE TRIGGER immutable_rule BEFORE UPDATE OR DELETE ON standard_rule_versions
      FOR EACH ROW EXECUTE FUNCTION protect_rule_publications();
  END IF;
  IF EXISTS (SELECT FROM pg_roles WHERE rolname='postgres') THEN
    GRANT ALL PRIVILEGES ON TABLE standard_rule_versions,standard_rule_drafts TO postgres;
  END IF;
END $$;

INSERT INTO standard_rule_versions(id,root,number,definition,sha256,published_at,evidence)
SELECT id,id,1,definition,sha256,'2026-12-23T00:00:00.000Z','hvac-baseline-v1'
FROM jsonb_to_recordset($seed$
[
{"id": "leaseforms.rule.hvac.allocation@1", "definition": {"when": {"present": true}, "require": {"allocationCount": 1, "priority": true}, "severity": "block", "message": "Provide one HVAC allocation and the equipment priority provision."}, "sha256": "f9b55ed109b05e1b805381146cd860de51bad92745c8dc746c43fcf7aad5069b"},
{"id": "leaseforms.rule.hvac.scope@1", "definition": {"when": {"present": false}, "require": {"allocationCount": 0, "filters": false, "serviceClause": false, "recoveryCount": 0}, "severity": "block", "message": "Resolve HVAC scope before including equipment duties."}, "sha256": "47a7a3329be6f1f8a61a5ca7636c17537e2f9df274dff94f4661bf87e8edb3a6"},
{"id": "leaseforms.rule.hvac.filters@1", "definition": {"when": {"maintain": "tenant"}, "require": {"filters": true}, "severity": "block", "message": "Include the tenant filter provision for tenant maintenance."}, "sha256": "27742849cd9a174c0064e77cf87ee380fe535b93798d528366056fe634196a67"},
{"id": "leaseforms.rule.hvac.service@1", "definition": {"when": {"service": true}, "require": {"present": true, "maintain": "tenant", "serviceClause": true}, "severity": "block", "message": "The elected HVAC service agreement requires confirmed equipment and tenant maintenance."}, "sha256": "ce524ba5d9430aa941c806a5bcfa2b59f415ceb573da55d7b2c5d6eedaee08a5"},
{"id": "leaseforms.rule.hvac.service-omitted@1", "definition": {"when": {"service": false}, "require": {"serviceClause": false}, "severity": "block", "message": "Remove the unelected service agreement."}, "sha256": "fa0a2d45a052a007111e747cacda758158a29258b166fdef2ef9cb7603a68552"},
{"id": "leaseforms.rule.hvac.neglect@1", "definition": {"when": {"present": true}, "require": {"neglect": true}, "severity": "block", "message": "Restore the referenced Tenant neglect provision."}, "sha256": "40a7c54252b2bd036b3af820cb7d267cc05418f14648908147996ea0a9aae6da"},
{"id": "leaseforms.rule.hvac.direct@1", "definition": {"when": {"method": "direct-amortized"}, "require": {"payer": "landlord", "recoveryCount": 1, "recoveryFamily": "direct-capital-recovery", "pool": null}, "severity": "block", "message": "Use only the direct amortization provision for landlord-funded reimbursement."}, "sha256": "35c48cc57d30ebfa5ee6728c1426cf7db6f5464f1b54b61ae142061b5c3e0551"},
{"id": "leaseforms.rule.hvac.pool@1", "definition": {"when": {"method": "expense-pool"}, "require": {"payer": "landlord", "recoveryCount": 1, "recoveryFamily": "expense-pool-capital-recovery", "poolMatches": true}, "severity": "block", "message": "Link the elected expense pool to exactly one recovery provision."}, "sha256": "70a65ae8be42edcab5ba70434643d54beb8837ba41ce966ba1ab3c27a45186e4"},
{"id": "leaseforms.rule.hvac.no-recovery@1", "definition": {"when": {"method": "none"}, "require": {"recoveryCount": 0}, "severity": "block", "message": "Remove ordinary reimbursement when no recovery is elected."}, "sha256": "f9b9690139ccd17018dedf61835a85d24654aa9244ff2f85bfeff0d486ff6255"},
{"id": "leaseforms.rule.hvac.pool-exception@1", "definition": {"when": {"method": "expense-pool", "restricted": true}, "require": {"exception": true}, "severity": "block", "message": "Confirm an HVAC-specific exception in the selected expense pool."}, "sha256": "0f544349d3e92e015ca0ca2add82b9132afff93f156941ce241758a79ddd6faa"},
{"id": "leaseforms.rule.hvac.pool-terms@1", "definition": {"when": {"poolKind": "operating-expenses"}, "require": {"operatingTerms": true}, "severity": "review", "message": "Verify the matching Operating Expenses provision before relying on this allocation."}, "sha256": "f2e76895535734851d261099c6228ce4121702633a9e019b399d71c368772103"},
{"id": "leaseforms.rule.hvac.bespoke@1", "definition": {"when": {"method": "bespoke"}, "require": null, "severity": "review", "message": "Review custom replacement terms for overlapping duties and duplicate recovery."}, "sha256": "4baef9c5ff3c05719b01d5f1ca48eb44c42e17b144003b788021dbd343646da0"},
{"id": "leaseforms.rule.hvac.deadline@1", "definition": {"when": {"recoveryId": ["direct-capital-recovery@5", "expense-pool-capital-recovery@4"]}, "require": {"receiptTrigger": true}, "severity": "block", "message": "The selected revision requires the 30-day period after receipt of all three documents."}, "sha256": "7799ada2f47b8679c17a2c027893f6dfa33dd5a5367e705376a04e9d2194de6b"}
]
$seed$::jsonb) AS seed(id text,definition jsonb,sha256 text)
ON CONFLICT(id) DO NOTHING;

DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname='postgres') AND (
    NOT has_schema_privilege('postgres','public','USAGE') OR EXISTS (
      SELECT FROM (VALUES ('public.standard_rule_versions'),('public.standard_rule_drafts')) AS tables(rel)
      CROSS JOIN unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) AS privs(priv)
      WHERE NOT has_table_privilege('postgres',rel,priv)
    )
  ) THEN
    RAISE EXCEPTION 'Missing postgres access to the Rule Library';
  END IF;
END $$;

-- Editorial progress is independent of legal approvals and publication.
-- Private editorial history. No draft enters the published clause snapshot.
CREATE TABLE IF NOT EXISTS standard_term_drafts (
  term_id text NOT NULL,
  revision integer NOT NULL CHECK (revision > 0),
  name text NOT NULL,
  wording text NOT NULL CHECK (length(trim(wording)) BETWEEN 1 AND 4000),
  topics text[] NOT NULL,
  editor uuid REFERENCES standard_accounts(id),
  saved_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (term_id, revision),
  CHECK (editor IS NOT NULL OR revision = 1)
);
INSERT INTO standard_term_drafts(term_id,revision,name,wording,topics)
SELECT 'leaseforms.term.' || lower(name),1,name,wording,
  ARRAY['leaseforms.maintenance.general-duties','leaseforms.maintenance.equipment',
        'leaseforms.maintenance.hvac','leaseforms.maintenance.landscaping']
FROM (VALUES
  ('Maintenance','Routine or preventive work performed to preserve the condition or function of an item, including inspection, cleaning, servicing and scheduled changes of consumables.'),
  ('Repair','Work that restores a damaged or malfunctioning item to working condition, including replacement of a component when the item as a whole remains in service.'),
  ('Replacement','Substitution of another item for the entire item identified in the applicable allocation of responsibility. The substitute must serve substantially the same function.')
) AS initial(name,wording)
ON CONFLICT DO NOTHING;

-- Review links identify relevant subjects, never duty or payment elections.
INSERT INTO standard_term_drafts(term_id,revision,name,wording,topics)
SELECT 'leaseforms.term.' || slug,1,name,wording,
  ARRAY['leaseforms.premises.description-and-boundaries','leaseforms.maintenance.building-systems']
FROM (VALUES
  ('property','Property','The land and improvements identified as the Property in this Lease, which may include multiple buildings, outdoor areas and Common Areas.'),
  ('building','Building','An individual structure on the Property. A Building may contain all, part or none of the Leased Premises.'),
  ('leased-premises','Leased Premises','The space and areas leased to Tenant as described in this Lease or its exhibits. The Leased Premises may include part or all of one or more Buildings and any separately identified outdoor areas leased to Tenant.')
) AS spaces(slug,name,wording)
ON CONFLICT DO NOTHING;

INSERT INTO standard_term_drafts(term_id,revision,name,wording,topics)
VALUES ('leaseforms.term.shared-building-systems',1,'Shared Building Systems',
  'Shared Building Systems means building systems, equipment and portions thereof that serve two or more premises, regardless of their physical location. These include electrical feeders and distribution equipment, water supply mains, sanitary sewer lines, gas supply lines, HVAC equipment and ductwork, fire suppression systems and other building systems to the extent they serve two or more premises. A branch or component serving a single premises is excluded, even if connected to a Shared Building System.',
  ARRAY['leaseforms.maintenance.building-systems','leaseforms.maintenance.general-duties',
        'leaseforms.maintenance.equipment','leaseforms.maintenance.hvac',
        'leaseforms.maintenance.cost-recovery','leaseforms.expenses.common-area-maintenance',
        'leaseforms.expenses.capital-expenditures','leaseforms.expenses.allocation-and-proportionate-share'])
ON CONFLICT DO NOTHING;

INSERT INTO standard_term_drafts(term_id,revision,name,wording,topics)
VALUES ('leaseforms.term.additional-rent',1,'Additional Rent',
  '“Additional Rent” means all amounts, other than Base Rent, that Tenant is obligated to pay to Landlord under this Lease, whether or not expressly designated as Additional Rent, except to the extent expressly excluded from Additional Rent under this Lease.',
  ARRAY['leaseforms.rent.additional-rent','leaseforms.rent.base-rent','leaseforms.rent.payment-and-acceptance'])
ON CONFLICT DO NOTHING;

INSERT INTO standard_term_drafts(term_id,revision,name,wording,topics)
VALUES ('leaseforms.term.rent',1,'Rent',
  '“Rent” means Base Rent and Additional Rent, collectively.',
  ARRAY['leaseforms.rent.base-rent','leaseforms.rent.additional-rent','leaseforms.rent.payment-and-acceptance'])
ON CONFLICT DO NOTHING;

INSERT INTO standard_term_drafts(term_id,revision,name,wording,topics)
VALUES ('leaseforms.term.business-day',1,'Business Day',
  '“Business Day” means any day other than a Saturday, Sunday or legal holiday on which national banking institutions are generally closed for business in the state in which the Leased Premises are located.',
  ARRAY['leaseforms.general.deadlines',
        'leaseforms.rent.late-charges',
        'leaseforms.rent.returned-payments',
        'leaseforms.options-and-preferential-rights.renewal-and-extension',
        'leaseforms.options-and-preferential-rights.first-refusal',
        'leaseforms.financing.estoppel-certificates',
        'leaseforms.financing.financing-documentation'])
ON CONFLICT DO NOTHING;

INSERT INTO standard_term_drafts(term_id,revision,name,wording,topics)
VALUES ('leaseforms.term.calendar-day',1,'Calendar Day',
  '“Calendar Day” means any day of the calendar year, including Saturdays, Sundays and legal holidays.',
  ARRAY['leaseforms.general.deadlines','leaseforms.rent.late-charges',
        'leaseforms.rent.payment-and-acceptance','leaseforms.notices.delivery'])
ON CONFLICT DO NOTHING;

-- Separate draft definitions. Remedy and cure consequences belong in operative clauses.
INSERT INTO standard_term_drafts(term_id,revision,name,wording,topics) VALUES
('leaseforms.term.breach',1,'Breach',
 '“Breach” means a party’s failure to perform any obligation under this Lease when and as required, including any obligation to refrain from a prohibited act. A failure is not a Breach to the extent excused by this Lease or applicable law.',
 ARRAY['leaseforms.defaults.tenant-default','leaseforms.defaults.landlord-default',
       'leaseforms.defaults.remedies','leaseforms.general.force-majeure']),
('leaseforms.term.event-of-default',1,'Event of Default',
 '“Event of Default” means a Breach or other event that this Lease designates as an event of default once all applicable conditions, including any notice and opportunity to cure required by this Lease, have been satisfied.',
 ARRAY['leaseforms.defaults.tenant-default','leaseforms.defaults.landlord-default',
       'leaseforms.defaults.remedies'])
ON CONFLICT DO NOTHING;

-- Append editorial revisions only to the matching unedited seed drafts.
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_constraint WHERE conrelid='standard_term_drafts'::regclass
                 AND conname='term_draft_editor_v7') THEN
    ALTER TABLE standard_term_drafts DROP CONSTRAINT IF EXISTS standard_term_drafts_check;
    ALTER TABLE standard_term_drafts DROP CONSTRAINT IF EXISTS term_draft_editor;
    ALTER TABLE standard_term_drafts DROP CONSTRAINT IF EXISTS term_draft_editor_v3;
    ALTER TABLE standard_term_drafts DROP CONSTRAINT IF EXISTS term_draft_editor_v4;
    ALTER TABLE standard_term_drafts DROP CONSTRAINT IF EXISTS term_draft_editor_v5;
    ALTER TABLE standard_term_drafts DROP CONSTRAINT IF EXISTS term_draft_editor_v6;
    ALTER TABLE standard_term_drafts ADD CONSTRAINT term_draft_editor_v7 CHECK (
      (term_id='leaseforms.term.shared-building-systems' AND revision=2) OR
      (term_id='leaseforms.term.maintenance' AND revision=2) OR
      editor IS NOT NULL OR revision=1 OR (term_id='leaseforms.term.replacement' AND revision IN (2,3,4))
      OR (term_id='leaseforms.term.repair' AND revision IN (2,3))
    );
  END IF;
END $$;
INSERT INTO standard_term_drafts(term_id,revision,name,wording,topics)
SELECT term_id,2,name,
  'Replacement means substituting another item for the entire item identified in the applicable allocation of responsibility. The substitute must be at least comparable in quality, capacity and functionality to the item being replaced.',
  topics
FROM standard_term_drafts
WHERE term_id='leaseforms.term.replacement' AND revision=1 AND editor IS NULL
  AND wording='Substitution of another item for the entire item identified in the applicable allocation of responsibility. The substitute must serve substantially the same function.'
ON CONFLICT DO NOTHING;

INSERT INTO standard_term_drafts(term_id,revision,name,wording,topics)
SELECT term_id,3,name,
  'Replacement means substituting another item for the entire item identified in the applicable allocation of responsibility. The substitute must be at least comparable in quality, capacity and functionality to the item being replaced, measured against that item’s original specifications when new.',
  topics
FROM standard_term_drafts
WHERE term_id='leaseforms.term.replacement' AND revision=2 AND editor IS NULL
  AND wording='Replacement means substituting another item for the entire item identified in the applicable allocation of responsibility. The substitute must be at least comparable in quality, capacity and functionality to the item being replaced.'
ON CONFLICT DO NOTHING;

INSERT INTO standard_term_drafts(term_id,revision,name,wording,topics)
SELECT term_id,4,name,
  wording || ' A refurbished or reconditioned item qualifies if it meets these requirements, unless an applicable provision of this Lease requires a new item.',
  topics
FROM standard_term_drafts
WHERE term_id='leaseforms.term.replacement' AND revision=3 AND editor IS NULL
  AND wording='Replacement means substituting another item for the entire item identified in the applicable allocation of responsibility. The substitute must be at least comparable in quality, capacity and functionality to the item being replaced, measured against that item’s original specifications when new.'
ON CONFLICT DO NOTHING;

INSERT INTO standard_term_drafts(term_id,revision,name,wording,topics)
SELECT term_id,2,name,
  'Repair means the work necessary to restore a damaged, deteriorated or malfunctioning item to good working order and condition, including the repair or replacement of its individual components, without replacing the item in its entirety. The cost of such work relative to the cost of Replacement shall not determine whether the work constitutes Repair or Replacement.',
  topics
FROM standard_term_drafts
WHERE term_id='leaseforms.term.repair' AND revision=1 AND editor IS NULL
  AND wording='Work that restores a damaged or malfunctioning item to working condition, including replacement of a component when the item as a whole remains in service.'
ON CONFLICT DO NOTHING;

INSERT INTO standard_term_drafts(term_id,revision,name,wording,topics)
SELECT term_id,3,name,
  'Repair means work necessary to restore a damaged, deteriorated or malfunctioning item to good working order and condition without replacing the entire item. Repair includes repairing or replacing individual components. Each replacement component must be at least comparable in quality, capacity and functionality to the component it replaces, measured against that component’s original specifications when new. A refurbished or reconditioned component qualifies if it meets these requirements. Neither the cost of the work nor its cost relative to Replacement determines whether the work constitutes Repair or Replacement.',
  topics
FROM standard_term_drafts
WHERE term_id='leaseforms.term.repair' AND revision=2 AND editor IS NULL
  AND wording='Repair means the work necessary to restore a damaged, deteriorated or malfunctioning item to good working order and condition, including the repair or replacement of its individual components, without replacing the item in its entirety. The cost of such work relative to the cost of Replacement shall not determine whether the work constitutes Repair or Replacement.'
ON CONFLICT DO NOTHING;

INSERT INTO standard_term_drafts(term_id,revision,name,wording,topics)
SELECT term_id,2,name,'Maintenance means routine, periodic or preventive work performed to preserve an item in good working order and condition, including inspection, cleaning, lubrication, adjustment, servicing and the replacement of consumable items ordinarily replaced in the course of such work. Maintenance does not include Repair or Replacement.',topics
FROM standard_term_drafts
WHERE term_id='leaseforms.term.maintenance' AND revision=1 AND editor IS NULL
  AND wording='Routine or preventive work performed to preserve the condition or function of an item, including inspection, cleaning, servicing and scheduled changes of consumables.'
ON CONFLICT DO NOTHING;

INSERT INTO standard_term_drafts(term_id,revision,name,wording,topics)
SELECT term_id,2,name,'Shared Building Systems are building systems, equipment and portions thereof that serve two or more individual premises or any part of the Common Areas, regardless of their physical location. They include electrical feeders and distribution equipment, water supply mains, sanitary sewer lines, gas supply lines, HVAC equipment and ductwork, fire suppression systems and other systems that meet either condition. A branch or component serving only a single premises and no part of the Common Areas is excluded, even if connected to a Shared Building System.',array_append(topics,'leaseforms.premises.common-areas')
FROM standard_term_drafts
WHERE term_id='leaseforms.term.shared-building-systems' AND revision=1 AND editor IS NULL
  AND wording='Shared Building Systems means building systems, equipment and portions thereof that serve two or more premises, regardless of their physical location. These include electrical feeders and distribution equipment, water supply mains, sanitary sewer lines, gas supply lines, HVAC equipment and ductwork, fire suppression systems and other building systems to the extent they serve two or more premises. A branch or component serving a single premises is excluded, even if connected to a Shared Building System.'
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS standard_topic_progress (
  topic text PRIMARY KEY,
  revision integer NOT NULL CHECK(revision>0),
  stages jsonb NOT NULL,
  evidence text NOT NULL,
  decision text NOT NULL,
  editor uuid NOT NULL REFERENCES standard_accounts(id),
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname='postgres') THEN
    GRANT ALL PRIVILEGES ON TABLE standard_topic_progress TO postgres;
    GRANT ALL PRIVILEGES ON TABLE standard_term_drafts TO postgres;
  END IF;
END $$;

-- Carry owner tracking forward once per destination without replacing later edits.
-- Source rows remain available for audit. Split decisions require independent review.
INSERT INTO standard_topic_progress(topic,revision,stages,evidence,decision,editor,updated_at)
SELECT m.destination, p.revision,
  CASE WHEN m.split THEN '["Owner review","Owner review","Owner review","Owner review"]'::jsonb ELSE p.stages END,
  p.evidence, CASE WHEN m.split AND p.decision='' THEN 'Review the prior combined topic for this separate provision.' ELSE p.decision END,
  p.editor,p.updated_at
FROM standard_topic_progress p JOIN (VALUES
  ('leaseforms.security-deposit.deposit-terms','leaseforms.rent.deposit-terms',false),
  ('leaseforms.disputes.jury-trial-waiver','leaseforms.defaults.jury-trial-waiver',false),
  ('leaseforms.execution.counterparts','leaseforms.general.counterparts',false),
  ('leaseforms.execution.signatures','leaseforms.parties.landlord-signatures',true),
  ('leaseforms.execution.signatures','leaseforms.parties.tenant-signatures',true),
  ('leaseforms.execution.preparer-and-representation','leaseforms.general.document-preparation',true),
  ('leaseforms.execution.preparer-and-representation','leaseforms.general.representation-and-conflicts',true)
) AS m(source,destination,split) ON p.topic=m.source
ON CONFLICT(topic) DO NOTHING;

-- Private editorial decisions are independent of clause approval and deployment.
CREATE TABLE IF NOT EXISTS standard_owner_decisions (
  id text PRIMARY KEY,
  entry jsonb NOT NULL CHECK(jsonb_typeof(entry)='object'),
  supersedes text UNIQUE REFERENCES standard_owner_decisions(id),
  recorded_by uuid REFERENCES standard_accounts(id),
  recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  CHECK (id <> supersedes)
);
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_trigger WHERE tgrelid='standard_owner_decisions'::regclass AND tgname='immutable_decision') THEN
    CREATE TRIGGER immutable_decision BEFORE UPDATE OR DELETE ON standard_owner_decisions
      FOR EACH ROW EXECUTE FUNCTION protect_rule_publications();
  END IF;
  IF EXISTS (SELECT FROM pg_roles WHERE rolname='postgres') THEN
    GRANT ALL PRIVILEGES ON TABLE standard_owner_decisions TO postgres;
  END IF;
END $$;
