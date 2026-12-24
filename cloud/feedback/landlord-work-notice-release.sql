-- Applicable to all Landlord work, independent of shared systems. Preserve historical notice and liability pins.
DO $release$
DECLARE
  version_key constant text := 'leaseforms.maintenance.landlord-work-notice@1';
  path_name constant text := 'maintenance/landlord-work-notice.json';
  approval_ref constant text := 'owner-2026-12-24-landlord-work-notice';
  approved_hash constant text := 'eba9774832a7c630319bda6655ee213522ffaec334d3364ffae9ba97b66b313d';
  approved_text constant text :=
    'Tenant shall promptly notify Landlord in writing of any condition of which Tenant becomes aware that requires Maintenance, Repair or Replacement by Landlord under this Lease.' || E'\n\n' ||
    'Landlord shall perform or cause to be performed all Maintenance, Repair and Replacement for which Landlord is responsible under this Lease with reasonable diligence after receiving notice from Tenant or otherwise obtaining actual knowledge of the condition requiring such work, whichever occurs first.' || E'\n\n' ||
    'Landlord’s obligation to perform scheduled, routine or preventive Maintenance shall not be conditioned upon notice from Tenant. Tenant’s failure to provide notice shall not relieve Landlord of any obligation concerning a condition of which Landlord has actual knowledge.';
  details constant jsonb := '{"title":"Notice of Required Maintenance, Repair and Replacement","requiresTerms":["leaseforms.term.maintenance","leaseforms.term.repair","leaseforms.term.replacement"],"scope":"all-landlord-work"}';
BEGIN
  IF encode(sha256(convert_to(approved_text,'UTF8')),'hex') <> approved_hash THEN
    RAISE EXCEPTION 'Approved wording mismatch for %',version_key;
  END IF;
  IF (SELECT count(*) FROM standard_clause_versions v JOIN standard_clause_approvals a ON a.version_id=v.id
      WHERE v.id IN ('leaseforms.term.maintenance@1','leaseforms.term.repair@1','leaseforms.term.replacement@1')
      AND a.text_sha256=encode(sha256(convert_to(v.wording,'UTF8')),'hex')) <> 3 THEN
    RAISE EXCEPTION 'Release the approved landlord work notice definitions first';
  END IF;
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.maintenance.landlord-work-notice"}')
    ON CONFLICT DO NOTHING;
  INSERT INTO standard_clause_versions(id,library_path,position,family_id,wording,metadata)
    VALUES(version_key,path_name,0,'leaseforms.maintenance',approved_text,details::json)
    ON CONFLICT DO NOTHING;
  INSERT INTO standard_clause_approvals(version_id,reviewer,evidence,text_sha256)
    VALUES(version_key,'owner',approval_ref,approved_hash) ON CONFLICT DO NOTHING;
  IF NOT EXISTS (
    SELECT FROM standard_clause_versions v JOIN standard_clause_approvals a ON a.version_id=v.id
    WHERE v.id=version_key AND v.library_path=path_name AND v.position=0
      AND v.family_id='leaseforms.maintenance' AND v.wording=approved_text
      AND v.metadata::jsonb=details AND a.evidence=approval_ref
      AND a.reviewer='owner' AND a.text_sha256=approved_hash
  ) THEN RAISE EXCEPTION 'Conflicting release record for %',version_key; END IF;
END $release$;
