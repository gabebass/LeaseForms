-- Release the definition independently of deadline extensions and time computation.
DO $release$
DECLARE
  term constant text := 'leaseforms.term.business-day';
  version_key constant text := term || '@1';
  path_name constant text := 'general/business-day.json';
  approval_ref constant text := 'owner-2026-12-24-business-day';
  approved_hash constant text := 'd2d0d5e0b90cf29540ea33b11f183a7f6f66074773b41b0d2c4ab570b8c86c9a';
  approved_text constant text := '“Business Day” means any day other than a Saturday, Sunday or legal holiday on which national banking institutions are generally closed for business in the state in which the Leased Premises are located.';
  details constant jsonb := '{"title":"Business Day","termId":"leaseforms.term.business-day","sourceDraft":1}';
BEGIN
  IF encode(sha256(convert_to(approved_text,'UTF8')),'hex') <> approved_hash OR NOT EXISTS (
    SELECT FROM standard_term_drafts WHERE term_id=term AND revision=1 AND wording=approved_text
  ) THEN RAISE EXCEPTION 'Business Day draft 1 does not match sign-off'; END IF;
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.general.business-day"}')
    ON CONFLICT DO NOTHING;
  INSERT INTO standard_clause_versions(id,library_path,position,family_id,wording,metadata)
    VALUES(version_key,path_name,0,'leaseforms.general',approved_text,details::json)
    ON CONFLICT DO NOTHING;
  INSERT INTO standard_clause_approvals(version_id,reviewer,evidence,text_sha256)
    VALUES(version_key,'owner',approval_ref,approved_hash) ON CONFLICT DO NOTHING;
  IF NOT EXISTS (
    SELECT FROM standard_clause_versions v JOIN standard_clause_approvals a ON a.version_id=v.id
    WHERE v.id=version_key AND v.library_path=path_name AND v.position=0
      AND v.family_id='leaseforms.general' AND v.wording=approved_text
      AND v.metadata::jsonb=details AND a.evidence=approval_ref
      AND a.reviewer='owner' AND a.text_sha256=approved_hash
  ) THEN RAISE EXCEPTION 'Conflicting release record for %',version_key; END IF;
END $release$;
