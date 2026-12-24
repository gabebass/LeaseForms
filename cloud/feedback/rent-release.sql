-- Explicit release of the definition only. No performance or cost election.
DO $release$
DECLARE
  term constant text := 'leaseforms.term.rent';
  version_key constant text := term || '@1';
  path_name constant text := 'rent/rent.json';
  approval_ref constant text := 'owner-2026-12-24-rent';
  approved_hash constant text := 'f789ec3345ddd87073e703b194414416fd69e27991e9195536662ddd7349d63d';
  approved_text constant text := '“Rent” means Base Rent and Additional Rent, collectively.';
  details constant jsonb := '{"title":"Rent","termId":"leaseforms.term.rent","sourceDraft":1,"requiresTerms":["leaseforms.term.additional-rent"]}';
BEGIN
  IF encode(sha256(convert_to(approved_text,'UTF8')),'hex') <> approved_hash OR NOT EXISTS (
    SELECT FROM standard_term_drafts WHERE term_id=term AND revision=1 AND wording=approved_text
  ) THEN RAISE EXCEPTION 'Rent draft 1 does not match sign-off'; END IF;
  -- Base Rent is still defined by the selected fixed or scheduled provision.
  IF NOT EXISTS (
    SELECT FROM standard_clause_versions v JOIN standard_clause_approvals a ON a.version_id=v.id
    WHERE v.id='leaseforms.term.additional-rent@1'
      AND a.text_sha256='14240aad46fc0fba35ec863e509edeaaa650e3dd4f1915b5bf13c142868a4ba2'
      AND a.text_sha256=encode(sha256(convert_to(v.wording,'UTF8')),'hex')
  ) THEN RAISE EXCEPTION 'Release the approved Additional Rent definition first'; END IF;
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.rent.rent"}')
    ON CONFLICT DO NOTHING;
  INSERT INTO standard_clause_versions(id,library_path,position,family_id,wording,metadata)
    VALUES(version_key,path_name,0,'leaseforms.rent',approved_text,details::json)
    ON CONFLICT DO NOTHING;
  INSERT INTO standard_clause_approvals(version_id,reviewer,evidence,text_sha256)
    VALUES(version_key,'owner',approval_ref,approved_hash) ON CONFLICT DO NOTHING;
  IF NOT EXISTS (
    SELECT FROM standard_clause_versions v JOIN standard_clause_approvals a ON a.version_id=v.id
    WHERE v.id=version_key AND v.library_path=path_name AND v.position=0
      AND v.family_id='leaseforms.rent' AND v.wording=approved_text
      AND v.metadata::jsonb=details AND a.evidence=approval_ref
      AND a.reviewer='owner' AND a.text_sha256=approved_hash
  ) THEN RAISE EXCEPTION 'Conflicting release record for %',version_key; END IF;
END $release$;
