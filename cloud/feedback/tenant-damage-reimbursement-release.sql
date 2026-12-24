-- Reusable procedure. The underlying basis for liability comes from other provisions.
DO $release$
DECLARE
  version_key constant text := 'leaseforms.maintenance.tenant-damage-reimbursement@1';
  path_name constant text := 'maintenance/tenant-damage-reimbursement.json';
  approval_ref constant text := 'owner-2026-12-24-tenant-damage-reimbursement';
  approved_hash constant text := '49218c571180137997caceb5900cb0ff5d099fdbeffd11577874bba4609b170a';
  approved_text constant text :=
    'Except as otherwise expressly provided in this Lease, whenever Tenant is responsible under this Lease for damage or expenses for which Landlord has paid, Tenant shall reimburse Landlord for the reasonable and necessary costs actually paid by Landlord to the extent attributable to Tenant’s responsibility.' || E'\n\n' ||
    'Landlord shall deduct insurance proceeds, warranty payments, rebates and other credits or reimbursements attributable to the same costs and shall credit Tenant for any amounts previously paid by Tenant. Landlord shall make any corresponding adjustments necessary to prevent duplicate recovery.' || E'\n\n' ||
    'Landlord shall provide Tenant with copies of applicable invoices, evidence of Landlord’s payment and an itemized statement identifying the basis for Tenant’s responsibility and showing the calculation of the amount due.' || E'\n\n' ||
    'Tenant shall reimburse Landlord within thirty (30) days after receiving such documentation.';
  details constant jsonb := '{"title":"Reimbursement of Tenant-Caused Damage"}';
BEGIN
  IF encode(sha256(convert_to(approved_text,'UTF8')),'hex') <> approved_hash THEN
    RAISE EXCEPTION 'Approved wording mismatch for %',version_key;
  END IF;
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.maintenance.tenant-damage-reimbursement"}')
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
