-- Preserve the entire operative table and paragraph breaks on every platform.
DO $release$
DECLARE
  version_key constant text := 'leaseforms.rent.receipt-of-payment@1';
  path_name constant text := 'rent/receipt-of-payment.json';
  approval_ref constant text := 'owner-2026-12-24-receipt-of-payment';
  approved_hash constant text := '35ae04aeb18ea67e726e82aabcce93ae8664180e05bfd767b3f1e4cf4ba84c8f';
  approved_text constant text :=
    'Except as otherwise expressly provided in this Lease, payment shall be deemed received as follows:' || E'\n\n' ||
    '| Payment method | Date of receipt |' || E'\n' ||
    '|---|---|' || E'\n' ||
    '| Cash | When delivered to Landlord or its authorized representative. |' || E'\n' ||
    '| Check or certified funds | When delivered to Landlord or its authorized representative, subject to collection. |' || E'\n' ||
    '| ACH or wire transfer | When funds are credited to Landlord’s designated account. |' || E'\n' ||
    '| Electronic payment portal | When the designated portal confirms acceptance of the payment, subject to successful processing. |' || E'\n' ||
    '| Other authorized method | As specified in the Payment Schedule. |' || E'\n\n' ||
    'The mailing or initiation of a payment shall not, by itself, constitute receipt of payment.' || E'\n\n' ||
    'Any payment subsequently dishonored, rejected, reversed or otherwise not successfully collected shall be deemed not to have been received, except to the extent such failure results from Landlord’s acts or omissions.';
  details constant jsonb := '{"title":"Receipt of Payment","requiresClause":"leaseforms.rent.payment-methods@1","requiresSchedule":"leaseforms.rent.payment-schedule","operativeTable":{"format":"markdown","rowMethods":[["cash"],["check","certified-funds"],["ach","wire"],["portal"],["other"]]}}';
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
    VALUES(path_name,'{"id":"leaseforms.rent.receipt-of-payment"}')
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
