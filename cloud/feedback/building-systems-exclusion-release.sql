-- Publish the standalone exclusion after the shared responsibility boundary. Preserve all source pins.
DO $release$
DECLARE
  version_key constant text := 'leaseforms.maintenance.building-systems-exclusion@1';
  path_name constant text := 'maintenance/building-systems-exclusion.json';
  approval_ref constant text := 'owner-2026-12-24-building-systems-exclusion';
  approved_hash constant text := 'cea2f4ce2c6a96df6d7d6350cf40a02717710e146ac78c6830af5db3accff97e';
  approved_text constant text := 'The foregoing allocation excludes Shared Building Systems. A branch or component otherwise covered by this allocation is not excluded solely because it is connected to a Shared Building System.';
  details constant jsonb := '{"title":"Building Systems Exclusion","requiresTerms":["leaseforms.term.shared-building-systems"],"requiresClause":"leaseforms.maintenance.shared-building-systems-responsibility-boundary@1","allocationSources":["leaseforms.maintenance.systems-landlord@1","leaseforms.maintenance.systems-landlord@feature-1","leaseforms.maintenance.systems-tenant-single@1","leaseforms.maintenance.systems-tenant-single@feature-1","leaseforms.maintenance.systems-tenant-multi@1","leaseforms.maintenance.systems-tenant-multi@feature-1","leaseforms.maintenance.shared-feed-boundary@1"]}';
BEGIN
  IF encode(sha256(convert_to(approved_text,'UTF8')),'hex') <> approved_hash THEN
    RAISE EXCEPTION 'Approved wording mismatch for %',version_key;
  END IF;
  IF (SELECT count(*) FROM standard_clause_versions v JOIN standard_clause_approvals a ON a.version_id=v.id
      WHERE v.id IN ('leaseforms.term.shared-building-systems@1','leaseforms.maintenance.shared-building-systems-responsibility-boundary@1')
      AND a.text_sha256=encode(sha256(convert_to(v.wording,'UTF8')),'hex')) <> 2 THEN
    RAISE EXCEPTION 'Release the approved shared responsibility boundary first';
  END IF;
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.maintenance.building-systems-exclusion"}')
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
