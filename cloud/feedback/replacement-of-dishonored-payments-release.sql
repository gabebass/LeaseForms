-- Replacement only. Fees and restrictions for repeated failures remain separate.
DO $release$
DECLARE
  version_key constant text := 'leaseforms.rent.replacement-of-dishonored-payments@1';
  path_name constant text := 'rent/replacement-of-dishonored-payments.json';
  approval_ref constant text := 'owner-2026-12-24-replacement-of-dishonored-payments';
  approved_hash constant text := '02e931bcb559343db0f9123b5207643c627f9e9bbf85d5974f68dc68e6257f05';
  approved_text constant text :=
    'If any payment made by Tenant is dishonored, rejected, reversed or otherwise not successfully collected, Tenant shall replace the payment with certified or immediately available funds within three (3) business days after receiving notice from Landlord of the unsuccessful payment.' || E'\n\n' ||
    'Landlord shall not resubmit or redeposit the unsuccessful payment without Tenant’s consent.' || E'\n\n' ||
    'Tenant’s obligation to replace an unsuccessful payment shall not apply to the extent the payment failure results from Landlord’s acts or omissions. Tenant shall reasonably cooperate with Landlord in correcting any such payment failure.' || E'\n\n' ||
    'Replacement of an unsuccessful payment shall not extend the original payment deadline or relieve Tenant of any otherwise applicable obligation under this Lease.';
  details constant jsonb := '{"title":"Replacement of Dishonored Payments","requiresClause":"leaseforms.rent.receipt-of-payment@1","noticeProvision":"leaseforms.notices.notice-delivery"}';
BEGIN
  IF encode(sha256(convert_to(approved_text,'UTF8')),'hex') <> approved_hash THEN
    RAISE EXCEPTION 'Approved wording mismatch for %',version_key;
  END IF;
  IF NOT EXISTS (
    SELECT FROM standard_clause_versions v JOIN standard_clause_approvals a ON a.version_id=v.id
    WHERE v.id=details->>'requiresClause'
      AND a.text_sha256='35ae04aeb18ea67e726e82aabcce93ae8664180e05bfd767b3f1e4cf4ba84c8f'
      AND a.text_sha256=encode(sha256(convert_to(v.wording,'UTF8')),'hex')
  ) THEN RAISE EXCEPTION 'Release the approved Receipt of Payment provision first'; END IF;
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.rent.replacement-of-dishonored-payments"}')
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
