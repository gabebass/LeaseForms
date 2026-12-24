-- Explicit release of the definition only. No performance or cost election.
DO $release$
DECLARE
  term constant text := 'leaseforms.term.additional-rent';
  version_key constant text := term || '@1';
  path_name constant text := 'rent/additional-rent.json';
  approval_ref constant text := 'owner-2026-12-24-additional-rent';
  approved_hash constant text := '14240aad46fc0fba35ec863e509edeaaa650e3dd4f1915b5bf13c142868a4ba2';
  approved_text constant text := '“Additional Rent” means all amounts, other than Base Rent, that Tenant is obligated to pay to Landlord under this Lease, whether or not expressly designated as Additional Rent, except to the extent expressly excluded from Additional Rent under this Lease.';
  details constant jsonb := '{"title":"Additional Rent","termId":"leaseforms.term.additional-rent","sourceDraft":1}';
BEGIN
  IF encode(sha256(convert_to(approved_text,'UTF8')),'hex') <> approved_hash OR NOT EXISTS (
    SELECT FROM standard_term_drafts WHERE term_id=term AND revision=1 AND wording=approved_text
  ) THEN RAISE EXCEPTION 'Additional Rent draft 1 does not match sign-off'; END IF;
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.rent.additional-rent"}')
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
