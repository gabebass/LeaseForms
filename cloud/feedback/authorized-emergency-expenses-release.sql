-- Reimbursement for authorized work only.
DO $release$
DECLARE
  version_key constant text := 'leaseforms.maintenance.authorized-emergency-expenses@1';
  path_name constant text := 'maintenance/authorized-emergency-expenses.json';
  approval_ref constant text := 'owner-2026-12-24-authorized-emergency-expenses';
  approved_hash constant text := '2a54381c2e9fe45c2285297e269f109983d3734ef835bd79b27e9278c00f58ad';
  approved_text constant text :=
    'Landlord shall reimburse Tenant for all reasonable and necessary expenses actually paid by Tenant for emergency work performed or arranged by Tenant within the scope of Landlord’s authorization.' || E'\n\n' ||
    'Tenant shall provide Landlord with copies of applicable invoices, evidence of payment and a description of the work performed. Landlord shall reimburse Tenant within thirty (30) days after receiving such documentation.' || E'\n\n' ||
    'Tenant shall credit Landlord for any insurance proceeds, warranty payments, rebates or other reimbursements received by Tenant for the same expenses. Neither party shall be entitled to duplicate recovery of any expense.' || E'\n\n' ||
    'Landlord’s reimbursement of Tenant shall not relieve Tenant of any independent obligation under this Lease to reimburse Landlord for expenses otherwise recoverable from Tenant.';
  details constant jsonb := '{"title":"Reimbursement of Authorized Emergency Expenses","requiresClause":"leaseforms.maintenance.emergency-work-authorization@1"}';
BEGIN
  IF encode(sha256(convert_to(approved_text,'UTF8')),'hex') <> approved_hash THEN
    RAISE EXCEPTION 'Approved wording mismatch for %',version_key;
  END IF;
  IF (SELECT count(*) FROM standard_clause_versions v JOIN standard_clause_approvals a ON a.version_id=v.id
      WHERE v.id='leaseforms.maintenance.emergency-work-authorization@1'
      AND a.text_sha256=encode(sha256(convert_to(v.wording,'UTF8')),'hex')) <> 1 THEN
    RAISE EXCEPTION 'Release the approved emergency work authorization first';
  END IF;
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.maintenance.authorized-emergency-expenses"}')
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
