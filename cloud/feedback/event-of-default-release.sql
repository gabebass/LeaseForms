-- Release Event of Default draft 1 after the approved Breach definition.
DO $release$
DECLARE
  term constant text := 'leaseforms.term.event-of-default';
  version_key constant text := term || '@1';
  path_name constant text := 'defaults/event-of-default.json';
  approval_ref constant text := 'owner-2026-12-25-event-of-default';
  approved_hash constant text := '364cbc8e12b6ae6e8d76eae480f875800eee9b98ecdc4cc16ea926b964463f7c';
  approved_text constant text := '“Event of Default” means a Breach or other event that this Lease designates as an event of default once all applicable conditions, including any notice and opportunity to cure required by this Lease, have been satisfied.';
  details constant jsonb := '{"title":"Event of Default","termId":"leaseforms.term.event-of-default","sourceDraft":1,"requiresTerm":"leaseforms.term.breach@1"}';
BEGIN
  IF NOT EXISTS (
    SELECT FROM standard_clause_versions v JOIN standard_clause_approvals a ON a.version_id=v.id
    WHERE v.id=details->>'requiresTerm' AND a.reviewer='owner'
      AND a.text_sha256='1b72b8b38aa35dc2b946557ebac96908424fbb442913212b98d7dfd7c142ebea'
      AND a.text_sha256=encode(sha256(convert_to(v.wording,'UTF8')),'hex')
  ) THEN RAISE EXCEPTION 'Release approved Breach draft 1 first'; END IF;
  IF encode(sha256(convert_to(approved_text,'UTF8')),'hex') <> approved_hash OR NOT EXISTS (
    SELECT FROM standard_term_drafts WHERE term_id=term AND revision=1 AND wording=approved_text
  ) THEN RAISE EXCEPTION 'Event of Default draft 1 does not match sign-off'; END IF;
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.defaults.event-of-default"}')
    ON CONFLICT DO NOTHING;
  INSERT INTO standard_clause_versions(id,library_path,position,family_id,wording,metadata)
    VALUES(version_key,path_name,0,'leaseforms.defaults',approved_text,details::json)
    ON CONFLICT DO NOTHING;
  INSERT INTO standard_clause_approvals(version_id,reviewer,evidence,text_sha256)
    VALUES(version_key,'owner',approval_ref,approved_hash) ON CONFLICT DO NOTHING;
  IF NOT EXISTS (
    SELECT FROM standard_clause_versions v JOIN standard_clause_approvals a ON a.version_id=v.id
    WHERE v.id=version_key AND v.library_path=path_name AND v.position=0
      AND v.family_id='leaseforms.defaults' AND v.wording=approved_text
      AND v.metadata::jsonb=details AND a.evidence=approval_ref
      AND a.reviewer='owner' AND a.text_sha256=approved_hash
  ) THEN RAISE EXCEPTION 'Conflicting release record for %',version_key; END IF;
END $release$;
