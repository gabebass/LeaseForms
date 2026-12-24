-- Run after the approved Tenant-Caused Damage release.
DO $release$
DECLARE
  version_key constant text := 'leaseforms.maintenance.shared-building-systems-tenant-damage-priority@1';
  path_name constant text := 'maintenance/shared-building-systems-tenant-damage-priority.json';
  approval_ref constant text := 'owner-2026-12-24-shared-building-systems-tenant-damage-priority';
  approved_hash constant text := '1faa0e2f00ba5db8b3cb99aeba77245cde76e618993a21950a8a5214361f409f';
  approved_text constant text := 'No limitation on ordinary expense recovery under this Lease limits Tenant’s reimbursement obligation under the Tenant-Caused Damage to Shared Building Systems provision. This exception applies even if the expense is included in Base Rent, excluded from recovery or subject to a cap, proportionate share or amortization requirement. All other costs remain subject to the ordinary expense recovery provisions of this Lease.';
  details constant jsonb := '{"title":"Priority of Tenant-Caused Damage to Shared Building Systems","requiresClause":"leaseforms.maintenance.shared-building-systems-tenant-damage@1"}';
BEGIN
  IF encode(sha256(convert_to(approved_text,'UTF8')),'hex') <> approved_hash THEN
    RAISE EXCEPTION 'Approved wording mismatch for %',version_key;
  END IF;
  IF NOT EXISTS (
    SELECT FROM standard_clause_versions v JOIN standard_clause_approvals a ON a.version_id=v.id
    WHERE v.id=details->>'requiresClause'
      AND a.text_sha256='59b3d195e452f7e75ad5aa99357886dcccb326c435966bad37e0c67d6dd7875f'
      AND a.text_sha256=encode(sha256(convert_to(v.wording,'UTF8')),'hex')
  ) THEN RAISE EXCEPTION 'Release the approved tenant damage provision before its priority clause'; END IF;
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.maintenance.shared-building-systems-tenant-damage-priority"}')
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
