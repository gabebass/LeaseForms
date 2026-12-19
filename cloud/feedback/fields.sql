-- Applied once, after the canonical clause ID and visibility migrations.
CREATE TABLE standard_field_definitions (
  field_id text NOT NULL CHECK (btrim(field_id) <> ''),
  revision integer NOT NULL CHECK (revision > 0),
  field_type text NOT NULL CHECK (field_type IN ('text','date','dialog','trueFalse','multipleChoice')),
  options jsonb NOT NULL DEFAULT '[]',
  PRIMARY KEY (field_id, revision),
  CHECK (jsonb_typeof(options) = 'array' AND
         (field_type = 'multipleChoice') = (jsonb_array_length(options) > 0)
         AND NOT jsonb_path_exists(options, '$[*] ? (@.type() != "string" || @ == "")'))
);

CREATE TABLE standard_clause_fields (
  version_id text NOT NULL REFERENCES standard_clause_versions(id),
  position integer NOT NULL CHECK (position > 0),
  field_id text NOT NULL,
  field_revision integer NOT NULL,
  PRIMARY KEY (version_id, field_id),
  UNIQUE (version_id, position),
  FOREIGN KEY (field_id, field_revision) REFERENCES standard_field_definitions(field_id, revision)
);
CREATE INDEX standard_clause_fields_by_field ON standard_clause_fields(field_id, field_revision);

-- The primary key rejects divergent definitions for the same ID in the import.
INSERT INTO standard_field_definitions(field_id,revision,field_type,options)
SELECT DISTINCT f.key, 1, f.value->>'type', (f.value->'options')::jsonb
FROM standard_clause_versions v,
     LATERAL json_each(v.metadata #> '{hotdocs,fields}') f;

INSERT INTO standard_clause_fields(version_id,position,field_id,field_revision)
SELECT v.id, f.ordinality, f.key, 1
FROM standard_clause_versions v,
     LATERAL json_each(v.metadata #> '{hotdocs,fields}') WITH ORDINALITY f;

-- Build the existing reader contract from ordered ID/revision pairs.
CREATE FUNCTION standard_resolve_fields(refs json) RETURNS json
LANGUAGE plpgsql STABLE STRICT SET search_path = pg_catalog, public AS $$
DECLARE result json;
BEGIN
  SELECT json_object_agg(d.field_id, json_build_object('type',d.field_type,'options',d.options)
                         ORDER BY r.ordinality)
  INTO result FROM json_each_text(refs) WITH ORDINALITY r
  JOIN standard_field_definitions d ON (d.field_id,d.revision)=(r.key,r.value::integer);
  IF (SELECT count(*) FROM json_each_text(refs)) <>
     (SELECT count(DISTINCT key) FROM json_each(COALESCE(result,'{}'::json))) THEN
    RAISE EXCEPTION 'Unknown or duplicate field revision';
  END IF;
  RETURN COALESCE(result,'{}'::json);
END $$;

CREATE VIEW standard_clause_field_sets AS
SELECT version_id, json_object_agg(field_id,field_revision ORDER BY position) AS refs
FROM standard_clause_fields GROUP BY version_id;

-- Existing clients read frozen fields in metadata. New publications supply only
-- fieldRefs or inherit the exact references pinned by the parent version.
CREATE FUNCTION standard_bind_fields() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE refs json; resolved json; source json; parent text;
BEGIN
  source := NEW.metadata->'hotdocs';
  IF TG_OP = 'UPDATE' THEN
    IF (OLD.metadata #> '{hotdocs,fields}')::jsonb IS DISTINCT FROM (source->'fields')::jsonb
       OR (OLD.metadata #> '{hotdocs,fieldRefs}')::jsonb IS DISTINCT FROM (source->'fieldRefs')::jsonb THEN
      RAISE EXCEPTION 'Field changes require a new clause version';
    END IF;
    RETURN NEW;
  END IF;
  IF source IS NULL THEN RETURN NEW; END IF;
  parent := NEW.metadata->>'parentVersionId';
  refs := source->'fieldRefs';
  IF refs IS NULL AND parent IS NOT NULL THEN
    SELECT s.refs INTO refs FROM standard_clause_field_sets s WHERE s.version_id=parent;
  END IF;
  refs := COALESCE(refs,'{}'::json);
  IF TG_WHEN = 'AFTER' THEN
    INSERT INTO standard_clause_fields(version_id,position,field_id,field_revision)
    SELECT NEW.id, r.ordinality, r.key, r.value::integer FROM json_each_text(refs) WITH ORDINALITY r;
    RETURN NEW;
  END IF;
  resolved := standard_resolve_fields(refs);
  IF source->'fields' IS NOT NULL AND (source->'fields')::jsonb <> resolved::jsonb THEN
    RAISE EXCEPTION 'Field definitions disagree with shared field revisions';
  END IF;
  -- Preserve the source question order. jsonb_set would sort object keys.
  SELECT json_object_agg(key, CASE WHEN key='hotdocs' THEN
    (SELECT json_object_agg(k,v) FROM (
      SELECT key AS k,value AS v FROM json_each(source) WHERE key <> 'fields'
      UNION ALL SELECT 'fields',resolved
    ) nested) ELSE value END)
  INTO NEW.metadata FROM json_each(NEW.metadata);
  RETURN NEW;
END $$;

CREATE TRIGGER standard_fields_resolve BEFORE INSERT OR UPDATE OF metadata ON standard_clause_versions
FOR EACH ROW EXECUTE FUNCTION standard_bind_fields();
CREATE TRIGGER standard_fields_link AFTER INSERT ON standard_clause_versions
FOR EACH ROW EXECUTE FUNCTION standard_bind_fields();

CREATE FUNCTION standard_preserve_fields() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Create a new field or clause revision instead of changing history';
END $$;
CREATE TRIGGER standard_fields_frozen BEFORE UPDATE OR DELETE ON standard_field_definitions
FOR EACH ROW EXECUTE FUNCTION standard_preserve_fields();
CREATE TRIGGER standard_bindings_frozen BEFORE UPDATE OR DELETE ON standard_clause_fields
FOR EACH ROW EXECUTE FUNCTION standard_preserve_fields();
