-- Run after the Maintenance, Repair, Replacement and Shared Building Systems definitions.
DO $release$
DECLARE
  version_key constant text := 'leaseforms.maintenance.shared-building-systems-initial-payment@1';
  path_name constant text := 'maintenance/shared-building-systems-initial-payment.json';
  approval_ref constant text := 'owner-2026-12-24-shared-building-systems-initial-payment';
  approved_hash constant text := '2b187f97ba41b8fd5db62f218cf773dad35294835eca822c4c3093bfbd7fdc32';
  approved_text constant text := 'Landlord shall pay all amounts due to contractors, suppliers and other service providers for the Maintenance, Repair and Replacement of the Shared Building Systems. Tenant shall reimburse Landlord only to the extent expressly provided in this Lease.';
  details constant jsonb := '{"title":"Initial Payment of Shared Building Systems Expenses","requiresTerms":["leaseforms.term.maintenance","leaseforms.term.repair","leaseforms.term.replacement","leaseforms.term.shared-building-systems"],"invoicePayer":"landlord"}';
BEGIN
  IF encode(sha256(convert_to(approved_text,'UTF8')),'hex') <> approved_hash THEN
    RAISE EXCEPTION 'Approved wording mismatch for %',version_key;
  END IF;
  IF (SELECT count(*) FROM standard_clause_versions v JOIN standard_clause_approvals a ON a.version_id=v.id
      WHERE v.id IN ('leaseforms.term.maintenance@1','leaseforms.term.repair@1','leaseforms.term.replacement@1','leaseforms.term.shared-building-systems@1')
        AND a.text_sha256=encode(sha256(convert_to(v.wording,'UTF8')),'hex')) <> 4 THEN
    RAISE EXCEPTION 'Release all four approved definitions before initial payment';
  END IF;
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.maintenance.shared-building-systems-initial-payment"}')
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
