-- Run after the shared systems definitions and Initial Payment release.
DO $release$
DECLARE
  version_key constant text := 'leaseforms.maintenance.shared-building-systems-tenant-damage@1';
  path_name constant text := 'maintenance/shared-building-systems-tenant-damage.json';
  approval_ref constant text := 'owner-2026-12-24-shared-building-systems-tenant-damage';
  approved_hash constant text := '59b3d195e452f7e75ad5aa99357886dcccb326c435966bad37e0c67d6dd7875f';
  approved_text constant text :=
    'Landlord shall remain responsible for arranging and paying for all Maintenance, Repair and Replacement of Shared Building Systems. Tenant shall reimburse Landlord for the documented net costs of that work only to the extent the damage was caused by Tenant’s breach of this Lease or by the negligence or willful misconduct of Tenant or Tenant’s agents, employees, invitees, licensees or visitors.' || E'\n\n' ||
    'Landlord shall deduct insurance proceeds, warranty payments, rebates and other reimbursements for the same costs, credit amounts Tenant has already paid and adjust charges to all affected tenants to prevent duplicate recovery.' || E'\n\n' ||
    'Tenant shall pay the amount due within thirty (30) days after receiving copies of the applicable invoices, evidence of Landlord’s payment and an itemized statement identifying the conduct giving rise to Tenant’s responsibility and showing the calculation of the amount due.';
  details constant jsonb := '{"title":"Tenant-Caused Damage to Shared Building Systems","requiresTerms":["leaseforms.term.maintenance","leaseforms.term.repair","leaseforms.term.replacement","leaseforms.term.shared-building-systems"],"requiresClause":"leaseforms.maintenance.shared-building-systems-initial-payment@1"}';
BEGIN
  IF encode(sha256(convert_to(approved_text,'UTF8')),'hex') <> approved_hash THEN
    RAISE EXCEPTION 'Approved wording mismatch for %',version_key;
  END IF;
  IF (SELECT count(*) FROM standard_clause_versions v JOIN standard_clause_approvals a ON a.version_id=v.id
      WHERE v.id IN ('leaseforms.term.maintenance@1','leaseforms.term.repair@1','leaseforms.term.replacement@1','leaseforms.term.shared-building-systems@1','leaseforms.maintenance.shared-building-systems-initial-payment@1')
        AND a.text_sha256=encode(sha256(convert_to(v.wording,'UTF8')),'hex')) <> 5 THEN
    RAISE EXCEPTION 'Release the four definitions and Initial Payment before tenant damage';
  END IF;
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.maintenance.shared-building-systems-tenant-damage"}')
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
