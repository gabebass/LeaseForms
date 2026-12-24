-- Preserve the historical combined payment clause for existing pins.
DO $release$
DECLARE
  version_key constant text := 'leaseforms.rent.deductions-and-offsets@1';
  path_name constant text := 'rent/deductions-and-offsets.json';
  approval_ref constant text := 'owner-2026-12-24-deductions-and-offsets';
  approved_hash constant text := 'd3d77f7e0f4615becfe334b6aff881221ff37d116ae30f470e10330c9f51dc44';
  approved_text constant text :=
    'Except as expressly provided in this Lease, authorized in writing by Landlord or otherwise required by applicable law, Tenant shall pay Rent without deduction, offset or withholding.' || E'\n\n' ||
    'Tenant’s obligation to pay Rent shall be independent of any claim Tenant may have against Landlord. Nothing in this provision shall limit Tenant’s right to pursue any claim or remedy otherwise available to Tenant.';
  details constant jsonb := '{"title":"Deductions and Offsets","requiresTerms":["leaseforms.term.rent"]}';
BEGIN
  IF encode(sha256(convert_to(approved_text,'UTF8')),'hex') <> approved_hash THEN
    RAISE EXCEPTION 'Approved wording mismatch for %',version_key;
  END IF;
  IF NOT EXISTS (
    SELECT FROM standard_clause_versions v JOIN standard_clause_approvals a ON a.version_id=v.id
    WHERE v.id='leaseforms.term.rent@1'
      AND a.text_sha256='f789ec3345ddd87073e703b194414416fd69e27991e9195536662ddd7349d63d'
      AND a.text_sha256=encode(sha256(convert_to(v.wording,'UTF8')),'hex')
  ) THEN RAISE EXCEPTION 'Release the approved Rent definition first'; END IF;
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.rent.deductions-and-offsets"}')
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
