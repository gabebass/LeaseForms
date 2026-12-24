-- Release after the four definitions and three shared duties.
DO $release$
DECLARE
  version_key constant text := 'leaseforms.maintenance.shared-building-systems-responsibility-boundary@1';
  path_name constant text := 'maintenance/shared-building-systems-responsibility-boundary.json';
  approval_ref constant text := 'owner-2026-12-24-shared-building-systems-responsibility-boundary';
  approved_hash constant text := '3097f3f78db25f8fe252459376c2ccaa3374633fddbe373c9818e7c3e68afbcc';
  approved_text constant text :=
    'Notwithstanding any contrary provision of this Lease, Tenant shall have no obligation to perform or arrange for the Maintenance, Repair or Replacement of Shared Building Systems. Landlord’s responsibility for such work shall remain unaffected by the location of any Shared Building System or by any general or specific allocation of maintenance, repair or replacement responsibilities to Tenant.' || E'\n\n' ||
    'Nothing in this provision shall relieve Tenant of any obligation expressly imposed under this Lease to reimburse Landlord for expenses relating to Shared Building Systems.';
  details constant jsonb := '{"title":"Shared Building Systems Responsibility Boundary","requiresTerms":["leaseforms.term.maintenance","leaseforms.term.repair","leaseforms.term.replacement","leaseforms.term.shared-building-systems"],"requiresClauses":["leaseforms.maintenance.shared-building-systems-maintenance@1","leaseforms.maintenance.shared-building-systems-repair@1","leaseforms.maintenance.shared-building-systems-replacement@1"]}';
BEGIN
  IF encode(sha256(convert_to(approved_text,'UTF8')),'hex') <> approved_hash THEN
    RAISE EXCEPTION 'Approved wording mismatch for %',version_key;
  END IF;
  IF (SELECT count(*) FROM standard_clause_versions v JOIN standard_clause_approvals a ON a.version_id=v.id
      WHERE v.id IN ('leaseforms.term.maintenance@1',
        'leaseforms.term.repair@1',
        'leaseforms.term.replacement@1',
        'leaseforms.term.shared-building-systems@1',
        'leaseforms.maintenance.shared-building-systems-maintenance@1',
        'leaseforms.maintenance.shared-building-systems-repair@1',
        'leaseforms.maintenance.shared-building-systems-replacement@1')
      AND a.text_sha256=encode(sha256(convert_to(v.wording,'UTF8')),'hex')) <> 7 THEN
    RAISE EXCEPTION 'Release the approved shared systems boundary prerequisites first';
  END IF;
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.maintenance.shared-building-systems-responsibility-boundary"}')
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
