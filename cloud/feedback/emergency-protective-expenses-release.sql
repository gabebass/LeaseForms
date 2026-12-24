-- Apply after reimbursement of authorized work to preserve the referenced payment terms.
DO $release$
DECLARE
  version_key constant text := 'leaseforms.maintenance.emergency-protective-expenses@1';
  path_name constant text := 'maintenance/emergency-protective-expenses.json';
  approval_ref constant text := 'owner-2026-12-24-emergency-protective-expenses';
  approved_hash constant text := '99984f5342f2e4ada2c6f062376eb6da65fd4935b3f61fffe20010c4b861182e';
  approved_text constant text :=
    'Landlord shall reimburse Tenant for reasonable and necessary expenses actually paid by Tenant in taking immediate protective measures to prevent or mitigate imminent injury to persons or damage to property arising from a condition for which Landlord is responsible under this Lease, provided that obtaining Landlord’s prior authorization was not reasonably practicable under the circumstances.' || E'\n\n' ||
    'Such protective measures shall be limited to those reasonably necessary to address the immediate threat and shall not include permanent repairs or replacements unless separately authorized by Landlord.' || E'\n\n' ||
    'Tenant shall notify Landlord of the protective measures taken as soon as reasonably practicable. Reimbursement shall be subject to the same documentation, payment, credit and recovery provisions applicable to authorized emergency work.';
  details constant jsonb := '{"title":"Reimbursement of Emergency Protective Measures Without Prior Authorization","requiresClause":"leaseforms.maintenance.authorized-emergency-expenses@1"}';
BEGIN
  IF encode(sha256(convert_to(approved_text,'UTF8')),'hex') <> approved_hash THEN
    RAISE EXCEPTION 'Approved wording mismatch for %',version_key;
  END IF;
  IF (SELECT count(*) FROM standard_clause_versions v JOIN standard_clause_approvals a ON a.version_id=v.id
      WHERE v.id='leaseforms.maintenance.authorized-emergency-expenses@1'
      AND a.text_sha256=encode(sha256(convert_to(v.wording,'UTF8')),'hex')) <> 1 THEN
    RAISE EXCEPTION 'Release the approved authorized emergency expenses provision first';
  END IF;
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.maintenance.emergency-protective-expenses"}')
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
