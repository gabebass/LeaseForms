-- Release after the referenced definitions, shared maintenance duty and filter revision.
DO $release$
DECLARE
  version_key constant text := 'leaseforms.maintenance.hvac-responsibility-boundary@1';
  path_name constant text := 'maintenance/hvac-responsibility-boundary.json';
  approval_ref constant text := 'owner-2026-12-24-hvac-responsibility-boundary';
  approved_hash constant text := '74797ae293cc7f506ccd44093b8df0be3f4cc359ee8186f29483bef3fd2f4223';
  approved_text constant text := 'Tenant’s obligations concerning HVAC filters and HVAC Service Agreements shall apply only to HVAC systems, equipment and components serving exclusively the Leased Premises. Landlord shall remain responsible for the Maintenance of all HVAC systems, equipment and components constituting Shared Building Systems, regardless of their physical location.';
  details constant jsonb := '{
    "title":"HVAC Responsibility Boundary",
    "requiresTerms":["leaseforms.term.maintenance","leaseforms.term.shared-building-systems"],
    "scopeOf":["leaseforms.maintenance.hvac-filters","leaseforms.maintenance.hvac-service-agreement"]
  }';
BEGIN
  IF encode(sha256(convert_to(approved_text,'UTF8')),'hex') <> approved_hash THEN
    RAISE EXCEPTION 'Approved wording mismatch for %',version_key;
  END IF;
  -- Library prerequisites only. A service agreement is still an independent election.
  IF (SELECT count(*) FROM standard_clause_versions v JOIN standard_clause_approvals a ON a.version_id=v.id
      WHERE v.id IN ('leaseforms.term.maintenance@1','leaseforms.term.shared-building-systems@1',
        'leaseforms.maintenance.shared-building-systems-maintenance@1',
        'leaseforms.maintenance.hvac-filters@2','leaseforms.maintenance.hvac-service-agreement@1')
      AND a.text_sha256=encode(sha256(convert_to(v.wording,'UTF8')),'hex')) <> 5 THEN
    RAISE EXCEPTION 'Release the approved HVAC boundary prerequisites first';
  END IF;
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.maintenance.hvac-responsibility-boundary"}')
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
