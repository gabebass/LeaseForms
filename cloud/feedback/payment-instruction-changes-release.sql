-- Companion to Payment Methods. Receipt and dishonor are separate issues.
DO $release$
DECLARE
  version_key constant text := 'leaseforms.rent.payment-instruction-changes@1';
  path_name constant text := 'rent/payment-instruction-changes.json';
  approval_ref constant text := 'owner-2026-12-24-payment-instruction-changes';
  approved_hash constant text := 'fd20dab302bfc58110103e11cbf01f1b4a0418a9a3fda32fce411b97024fbb3d';
  approved_text constant text :=
    'Landlord may change the payment address, account information or other payment instructions applicable to any designated payment method by providing Tenant with at least ten (10) days’ prior written notice in accordance with the notice provisions of this Lease.' || E'\n\n' ||
    'Tenant shall be entitled to independently verify any change in payment instructions using previously established contact information for Landlord. Landlord shall reasonably cooperate with such verification.' || E'\n\n' ||
    'Tenant shall not be in default for making payment in accordance with previously effective payment instructions before the effective date of the change or while awaiting verification of the revised instructions, provided Tenant has promptly requested and diligently pursued such verification.' || E'\n\n' ||
    'No change in payment instructions shall add, eliminate or require a change in any designated payment method without the written agreement of Landlord and Tenant, except as otherwise expressly provided in this Lease.';
  details constant jsonb := '{"title":"Changes to Payment Instructions","requiresClause":"leaseforms.rent.payment-methods@1","noticeProvision":"leaseforms.notices.notice-delivery"}';
BEGIN
  IF encode(sha256(convert_to(approved_text,'UTF8')),'hex') <> approved_hash THEN
    RAISE EXCEPTION 'Approved wording mismatch for %',version_key;
  END IF;
  IF NOT EXISTS (
    SELECT FROM standard_clause_versions v JOIN standard_clause_approvals a ON a.version_id=v.id
    WHERE v.id=details->>'requiresClause'
      AND a.text_sha256='e94f3330310f6fe4c0ef4502f459a06785ebf09d8baf9412eeef3b9181a6de5a'
      AND a.text_sha256=encode(sha256(convert_to(v.wording,'UTF8')),'hex')
  ) THEN RAISE EXCEPTION 'Release the approved Payment Methods provision first'; END IF;
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.rent.payment-instruction-changes"}')
    ON CONFLICT DO NOTHING;
  INSERT INTO standard_clause_versions(id,library_path,position,family_id,wording,metadata)
    VALUES(version_key,path_name,0,'leaseforms.rent',approved_text,details::json)
    ON CONFLICT DO NOTHING;
  INSERT INTO standard_clause_approvals(version_id,reviewer,evidence,text_sha256)
    VALUES(version_key,'owner',approval_ref,approved_hash) ON CONFLICT DO NOTHING;
  IF NOT EXISTS (
    SELECT FROM standard_clause_versions v JOIN standard_clause_approvals a ON a.version_id=v.id
    WHERE v.id=version_key AND v.library_path=path_name AND v.position=0
      AND v.family_id='leaseforms.rent' AND v.wording=approved_text
      AND v.metadata::jsonb=details AND a.evidence=approval_ref
      AND a.reviewer='owner' AND a.text_sha256=approved_hash
  ) THEN RAISE EXCEPTION 'Conflicting release record for %',version_key; END IF;
END $release$;
