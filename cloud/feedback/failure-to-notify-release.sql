-- Ordinary and emergency work notices. Reimbursement procedures are separate.
DO $release$
DECLARE
  version_key constant text := 'leaseforms.maintenance.failure-to-notify@1';
  path_name constant text := 'maintenance/failure-to-notify.json';
  approval_ref constant text := 'owner-2026-12-24-failure-to-notify';
  approved_hash constant text := '10e1305f7ea4703c621b813126f22afde60c5c933be285583a654fca94f663eb';
  approved_text constant text :=
    'If Tenant fails to provide any notice required under the provisions of this Lease concerning Maintenance, Repair or Replacement, Tenant shall be responsible for any additional damage and reasonable expenses to the extent caused by Tenant’s failure to provide timely notice.' || E'\n\n' ||
    'Tenant shall not be responsible under this provision for the original condition requiring Maintenance, Repair or Replacement or for any damage or expense that would have occurred or been incurred had Tenant provided timely notice.' || E'\n\n' ||
    'Tenant’s failure to provide notice shall not relieve Landlord of its obligations under this Lease or transfer responsibility for the performance of any Maintenance, Repair or Replacement from Landlord to Tenant.';
  details constant jsonb := '{"title":"Failure to Notify","requiresClauses":["leaseforms.maintenance.landlord-work-notice@1","leaseforms.maintenance.emergency-notification@1"],"requiresTerms":["leaseforms.term.maintenance","leaseforms.term.repair","leaseforms.term.replacement"]}';
BEGIN
  IF encode(sha256(convert_to(approved_text,'UTF8')),'hex') <> approved_hash THEN
    RAISE EXCEPTION 'Approved wording mismatch for %',version_key;
  END IF;
  IF (SELECT count(*) FROM standard_clause_versions v JOIN standard_clause_approvals a ON a.version_id=v.id
      WHERE v.id IN ('leaseforms.maintenance.landlord-work-notice@1','leaseforms.maintenance.emergency-notification@1',
        'leaseforms.term.maintenance@1','leaseforms.term.repair@1','leaseforms.term.replacement@1')
      AND a.text_sha256=encode(sha256(convert_to(v.wording,'UTF8')),'hex')) <> 5 THEN
    RAISE EXCEPTION 'Release the approved ordinary and emergency notices and work definitions first';
  END IF;
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.maintenance.failure-to-notify"}')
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
