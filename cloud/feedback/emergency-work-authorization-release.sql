-- Publish after Emergency Notification. Expense reimbursement remains separate.
DO $release$
DECLARE
  version_key constant text := 'leaseforms.maintenance.emergency-work-authorization@1';
  path_name constant text := 'maintenance/emergency-work-authorization.json';
  approval_ref constant text := 'owner-2026-12-24-emergency-work-authorization';
  approved_hash constant text := '067327adb5e2273f09b8d1aa1660698e836c4667502cf99a6f056cb0e0d9cab1';
  approved_text constant text :=
    'Tenant may take reasonable measures necessary to protect persons or property from imminent harm arising from an emergency. Except for such protective measures, Tenant shall not perform or arrange for the performance of any Maintenance, Repair or Replacement that is Landlord’s responsibility under this Lease without Landlord’s prior authorization.' || E'\n\n' ||
    'Landlord may provide such authorization orally in an emergency, subject to subsequent written confirmation. Any work authorized by Landlord shall be performed by appropriately qualified persons in accordance with applicable laws and the scope of Landlord’s authorization.' || E'\n\n' ||
    'Nothing in this provision shall obligate Tenant to perform or arrange for any work that is Landlord’s responsibility under this Lease.';
  details constant jsonb := '{"title":"Emergency Work Authorization","requiresClause":"leaseforms.maintenance.emergency-notification@1","requiresTerms":["leaseforms.term.maintenance","leaseforms.term.repair","leaseforms.term.replacement"]}';
BEGIN
  IF encode(sha256(convert_to(approved_text,'UTF8')),'hex') <> approved_hash THEN
    RAISE EXCEPTION 'Approved wording mismatch for %',version_key;
  END IF;
  IF (SELECT count(*) FROM standard_clause_versions v JOIN standard_clause_approvals a ON a.version_id=v.id
      WHERE v.id IN ('leaseforms.maintenance.emergency-notification@1',
        'leaseforms.term.maintenance@1','leaseforms.term.repair@1','leaseforms.term.replacement@1')
      AND a.text_sha256=encode(sha256(convert_to(v.wording,'UTF8')),'hex')) <> 4 THEN
    RAISE EXCEPTION 'Release the approved emergency notification and work definitions first';
  END IF;
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.maintenance.emergency-work-authorization"}')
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
