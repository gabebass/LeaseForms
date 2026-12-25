-- Release only Breach draft 1. Event of Default remains a separate draft.
DO $release$
DECLARE
  term constant text := 'leaseforms.term.breach';
  version_key constant text := term || '@1';
  path_name constant text := 'defaults/breach.json';
  approval_ref constant text := 'owner-2026-12-25-breach';
  approved_hash constant text := '1b72b8b38aa35dc2b946557ebac96908424fbb442913212b98d7dfd7c142ebea';
  approved_text constant text := '“Breach” means a party’s failure to perform any obligation under this Lease when and as required, including any obligation to refrain from a prohibited act. A failure is not a Breach to the extent excused by this Lease or applicable law.';
  details constant jsonb := '{"title":"Breach","termId":"leaseforms.term.breach","sourceDraft":1}';
BEGIN
  IF encode(sha256(convert_to(approved_text,'UTF8')),'hex') <> approved_hash OR NOT EXISTS (
    SELECT FROM standard_term_drafts WHERE term_id=term AND revision=1 AND wording=approved_text
  ) THEN RAISE EXCEPTION 'Breach draft 1 does not match sign-off'; END IF;
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.defaults.breach"}')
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
