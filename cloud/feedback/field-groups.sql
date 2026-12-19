CREATE TABLE standard_field_groups (
  group_id text NOT NULL CHECK (btrim(group_id) <> ''),
  revision integer NOT NULL CHECK (revision > 0),
  label text NOT NULL CHECK (btrim(label) <> ''),
  repeatable boolean NOT NULL,
  repeat_field text,
  PRIMARY KEY (group_id, revision),
  CHECK (repeatable OR repeat_field IS NULL)
);

CREATE TABLE standard_field_group_members (
  group_id text NOT NULL,
  group_revision integer NOT NULL,
  position integer NOT NULL CHECK (position > 0),
  field_id text NOT NULL,
  field_revision integer NOT NULL,
  PRIMARY KEY (group_id, group_revision, field_id),
  UNIQUE (group_id, group_revision, position),
  FOREIGN KEY (group_id, group_revision) REFERENCES standard_field_groups,
  FOREIGN KEY (field_id, field_revision) REFERENCES standard_field_definitions
);
ALTER TABLE standard_field_groups ADD FOREIGN KEY (group_id,revision,repeat_field)
  REFERENCES standard_field_group_members(group_id,group_revision,field_id) DEFERRABLE INITIALLY DEFERRED;

-- Each layout can place the same reusable definitions in its own tree.
CREATE TABLE standard_field_group_layout (
  layout_id text NOT NULL,
  group_id text NOT NULL,
  group_revision integer NOT NULL,
  parent_id text,
  position integer NOT NULL CHECK (position > 0),
  condition_field text,
  expected jsonb,
  PRIMARY KEY (layout_id,group_id),
  UNIQUE (layout_id,position),
  FOREIGN KEY (group_id,group_revision) REFERENCES standard_field_groups,
  FOREIGN KEY (layout_id,parent_id) REFERENCES standard_field_group_layout,
  CHECK ((condition_field IS NULL) = (expected IS NULL)),
  CHECK (condition_field IS NULL OR parent_id IS NOT NULL)
);

-- Parent-first insertion and immutable placement prevent cycles.
CREATE FUNCTION standard_check_group() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE parent_revision integer;
BEGIN
  IF NEW.parent_id IS NULL THEN RETURN NEW; END IF;
  SELECT group_revision INTO parent_revision FROM standard_field_group_layout
  WHERE layout_id=NEW.layout_id AND group_id=NEW.parent_id AND position < NEW.position;
  IF NOT FOUND THEN RAISE EXCEPTION 'Parent group must precede its child'; END IF;
  IF NEW.condition_field IS NOT NULL AND NOT EXISTS (
    SELECT FROM standard_field_group_members m JOIN standard_field_definitions f
    ON (f.field_id,f.revision)=(m.field_id,m.field_revision)
    WHERE (m.group_id,m.group_revision,m.field_id)=(NEW.parent_id,parent_revision,NEW.condition_field)
      AND ((f.field_type='trueFalse' AND jsonb_typeof(NEW.expected)='boolean') OR
           (f.field_type='multipleChoice' AND jsonb_typeof(NEW.expected)='string'
            AND f.options @> jsonb_build_array(NEW.expected)))
  ) THEN RAISE EXCEPTION 'Invalid parent field or answer for %', NEW.group_id; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER check_group BEFORE INSERT ON standard_field_group_layout
FOR EACH ROW EXECUTE FUNCTION standard_check_group();

CREATE FUNCTION standard_check_group_member() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  IF EXISTS (SELECT FROM standard_field_group_layout WHERE
      (group_id,group_revision)=(NEW.group_id,NEW.group_revision)) THEN
    RAISE EXCEPTION 'Group already published. Use a new revision';
  END IF;
  IF EXISTS (SELECT FROM standard_field_groups g, standard_field_definitions f
    WHERE (g.group_id,g.revision)=(NEW.group_id,NEW.group_revision)
      AND (f.field_id,f.revision)=(NEW.field_id,NEW.field_revision)
      AND ((g.repeat_field IS NOT DISTINCT FROM NEW.field_id) <> (f.field_type='dialog'))) THEN
    RAISE EXCEPTION 'Repeat field must match the group dialog';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER check_group_member BEFORE INSERT ON standard_field_group_members
FOR EACH ROW EXECUTE FUNCTION standard_check_group_member();

CREATE TRIGGER freeze_groups BEFORE UPDATE OR DELETE ON standard_field_groups
FOR EACH ROW EXECUTE FUNCTION standard_preserve_fields();
CREATE TRIGGER freeze_members BEFORE UPDATE OR DELETE ON standard_field_group_members
FOR EACH ROW EXECUTE FUNCTION standard_preserve_fields();
CREATE TRIGGER freeze_layout BEFORE UPDATE OR DELETE ON standard_field_group_layout
FOR EACH ROW EXECUTE FUNCTION standard_preserve_fields();

CREATE VIEW standard_grouped_fields AS
WITH RECURSIVE tree AS (
  SELECT l.*,ARRAY[g.label] AS group_path,ARRAY[l.position] AS sort_path
  FROM standard_field_group_layout l JOIN standard_field_groups g
    ON (g.group_id,g.revision)=(l.group_id,l.group_revision) WHERE l.parent_id IS NULL
  UNION ALL
  SELECT l.*,t.group_path || g.label,t.sort_path || l.position
  FROM tree t JOIN standard_field_group_layout l ON (l.layout_id,l.parent_id)=(t.layout_id,t.group_id)
  JOIN standard_field_groups g ON (g.group_id,g.revision)=(l.group_id,l.group_revision)
)
SELECT t.*,g.label,g.repeatable,g.repeat_field,m.position AS field_position,
       m.field_id,m.field_revision,f.field_type,f.options
FROM tree t JOIN standard_field_groups g ON (g.group_id,g.revision)=(t.group_id,t.group_revision)
LEFT JOIN standard_field_group_members m ON (m.group_id,m.group_revision)=(t.group_id,t.group_revision)
LEFT JOIN standard_field_definitions f ON (f.field_id,f.revision)=(m.field_id,m.field_revision);

-- Evaluate group gates against one parent occurrence at a time. No answers are stored.
CREATE FUNCTION standard_active_groups(layout text, answers jsonb)
RETURNS TABLE(group_id text, occurrence bigint[], needs_rows boolean)
LANGUAGE sql STABLE SET search_path = pg_catalog, public AS $$
WITH RECURSIVE walk(id,scope,indices,ordering,empty) AS (
  VALUES (NULL::text, answers, ARRAY[]::bigint[], ARRAY[]::integer[], false)
  UNION ALL
  SELECT l.group_id, CASE WHEN g.repeatable THEN r.item ELSE w.scope END,
    CASE WHEN r.n IS NULL THEN w.indices ELSE w.indices || r.n END,
    w.ordering || l.position, g.repeatable AND r.n IS NULL
  FROM walk w JOIN standard_field_group_layout l
    ON l.layout_id=layout AND l.parent_id IS NOT DISTINCT FROM w.id
  JOIN standard_field_groups g ON (g.group_id,g.revision)=(l.group_id,l.group_revision)
  LEFT JOIN LATERAL jsonb_array_elements(CASE WHEN g.repeatable THEN w.scope->g.repeat_field END)
    WITH ORDINALITY r(item,n) ON true
  WHERE NOT w.empty AND (l.condition_field IS NULL OR w.scope->l.condition_field=l.expected)
    AND (g.repeat_field IS NOT NULL OR EXISTS (SELECT FROM standard_field_group_members m
         WHERE (m.group_id,m.group_revision)=(g.group_id,g.revision)))
)
SELECT id,indices,empty FROM walk WHERE id IS NOT NULL ORDER BY ordering,indices
$$;
