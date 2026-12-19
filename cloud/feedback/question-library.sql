-- Prompt history is independent of the field type, answer choices and clause wording.
CREATE TABLE standard_question_versions (
  field_id text NOT NULL,
  field_revision integer NOT NULL,
  revision integer NOT NULL CHECK (revision > 0),
  label text NOT NULL CHECK (length(btrim(label)) BETWEEN 1 AND 160),
  help text NOT NULL DEFAULT '' CHECK (length(help) <= 320),
  published_at timestamptz NOT NULL DEFAULT now(),
  approver uuid REFERENCES standard_accounts(id),
  draft_id uuid UNIQUE,
  PRIMARY KEY (field_id,field_revision,revision),
  FOREIGN KEY (field_id,field_revision) REFERENCES standard_field_definitions(field_id,revision),
  CHECK ((revision=1 AND approver IS NULL AND draft_id IS NULL AND label=field_id AND help='')
      OR (revision>1 AND approver IS NOT NULL AND draft_id IS NOT NULL))
);
CREATE TRIGGER question_history_frozen BEFORE UPDATE OR DELETE ON standard_question_versions
FOR EACH ROW EXECUTE FUNCTION standard_preserve_fields();

CREATE TABLE standard_question_drafts (
  field_id text NOT NULL,
  field_revision integer NOT NULL,
  base_revision integer NOT NULL,
  draft_id uuid NOT NULL UNIQUE,
  editor uuid NOT NULL REFERENCES standard_accounts(id),
  saved_at timestamptz NOT NULL DEFAULT now(),
  label text NOT NULL CHECK (length(btrim(label)) BETWEEN 1 AND 160),
  help text NOT NULL CHECK (length(help) <= 320),
  PRIMARY KEY (field_id,field_revision),
  FOREIGN KEY (field_id,field_revision,base_revision)
    REFERENCES standard_question_versions(field_id,field_revision,revision)
);

INSERT INTO standard_question_versions(field_id,field_revision,revision,label)
SELECT field_id,revision,1,field_id FROM standard_field_definitions;
CREATE FUNCTION standard_initial_question() RETURNS trigger LANGUAGE plpgsql
SET search_path = pg_catalog,public AS $$
BEGIN
  INSERT INTO standard_question_versions(field_id,field_revision,revision,label)
  VALUES(NEW.field_id,NEW.revision,1,NEW.field_id);
  RETURN NEW;
END $$;
CREATE TRIGGER initial_question AFTER INSERT ON standard_field_definitions
FOR EACH ROW EXECUTE FUNCTION standard_initial_question();

-- The binding order preserves the template key for renamed repeating fields.
CREATE VIEW standard_clause_questions AS
SELECT c.version_id,c.field_id,c.field_revision,f.key AS template_key,
       (v.metadata #> ARRAY['hotdocs','visibility','prompts',f.key]) IS NOT NULL AS overridden,
       q.revision,q.label,q.help
FROM standard_clause_fields c
JOIN standard_clause_versions v ON v.id=c.version_id
JOIN LATERAL json_object_keys(v.metadata #> '{hotdocs,fields}') WITH ORDINALITY f(key,pos)
  ON f.pos=c.position
JOIN (SELECT DISTINCT ON (field_id,field_revision) * FROM standard_question_versions
      ORDER BY field_id,field_revision,revision DESC) q USING(field_id,field_revision);
