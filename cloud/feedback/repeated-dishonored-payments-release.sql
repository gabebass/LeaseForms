-- Independent of the dishonored payment charge election.
DO $release$
DECLARE
  version_key constant text := 'leaseforms.rent.repeated-dishonored-payments@1';
  path_name constant text := 'rent/repeated-dishonored-payments.json';
  approval_ref constant text := 'owner-2026-12-24-repeated-dishonored-payments';
  approved_hash constant text := '6066404c0a4a2c5fc33a2dfdc11b4bfe53e4ac4d9ed7c33a521e9234a6585f8b';
  approved_text constant text :=
    'If two (2) or more payments made by Tenant are dishonored, rejected, reversed or otherwise not successfully collected within any consecutive twelve (12) month period, Landlord may, upon written notice to Tenant, require that all subsequent payments of Rent be made in certified or immediately available funds for a period of twelve (12) months following such notice.' || E'\n\n' ||
    'Multiple unsuccessful attempts to collect the same payment shall constitute a single unsuccessful payment for purposes of this provision. Any unsuccessful payment attributable to Landlord’s acts or omissions shall be disregarded.' || E'\n\n' ||
    'Upon expiration of the restriction, Tenant may resume using any payment method otherwise permitted under this Lease.';
  details constant jsonb := '{"title":"Restrictions Following Repeated Dishonored Payments","requiresClause":"leaseforms.rent.receipt-of-payment@1","noticeProvision":"leaseforms.notices.notice-delivery","requiresTerms":["leaseforms.term.rent"]}';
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
    VALUES(path_name,'{"id":"leaseforms.rent.repeated-dishonored-payments"}')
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
