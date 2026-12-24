-- Publish the three timing alternatives and their grace period companion atomically.
DO $release$
DECLARE
  path_name constant text := 'rent/late-fee-timing.json';
  approval_ref constant text := 'owner-2026-12-24-late-fee-timing';
  item record;
BEGIN
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.rent.late-fee-timing"}')
    ON CONFLICT DO NOTHING;
  FOR item IN SELECT * FROM (VALUES
    ('leaseforms.rent.late-fee-grace-none@1', 0, 'bd6822aa78fa1dc6835a4a61ef3b8c4faaa02e66a77f5dae3b01eb38a69b7c30',
     'A late fee shall become applicable if any portion of an installment of Base Rent remains unpaid at the end of the day on which the installment is due.',
     '{"title":"Late Fee Applicability — No Grace Period","election":"rent.lateFee.gracePeriod","value":"none","appliesTo":["leaseforms.rent.late-fee-fixed@1","leaseforms.rent.late-fee-percentage@1","leaseforms.rent.late-fee-greater-of@1","leaseforms.rent.late-fee-lesser-of@1"]}'::jsonb),
    ('leaseforms.rent.late-fee-grace-calendar-days@1', 1, '64ef1d8c0b4d6b165dce40744248540ccfeac2f3f8b049d0e7362adfe96b2805',
     'A late fee shall become applicable if any portion of an installment of Base Rent remains unpaid at the end of the grace period specified in the Payment Schedule, measured in calendar days beginning on the day following the date the installment is due.',
     '{"title":"Late Fee Applicability — Calendar-Day Grace Period","election":"rent.lateFee.gracePeriod","value":"calendar-days","appliesTo":["leaseforms.rent.late-fee-fixed@1","leaseforms.rent.late-fee-percentage@1","leaseforms.rent.late-fee-greater-of@1","leaseforms.rent.late-fee-lesser-of@1"],"requiresTerms":["leaseforms.term.calendar-day"],"requiresSchedule":"leaseforms.rent.payment-schedule","requiresElements":["rent.lateFee.graceDays"],"requiresClause":"leaseforms.rent.late-fee-grace-effect@1"}'::jsonb),
    ('leaseforms.rent.late-fee-grace-business-days@1', 2, '365b46f89670294a7b765af8dde8df4431801cbfb0f2b0755141da4838f651f0',
     'A late fee shall become applicable if any portion of an installment of Base Rent remains unpaid at the end of the grace period specified in the Payment Schedule, measured in business days beginning on the first business day following the date the installment is due.',
     '{"title":"Late Fee Applicability — Business-Day Grace Period","election":"rent.lateFee.gracePeriod","value":"business-days","appliesTo":["leaseforms.rent.late-fee-fixed@1","leaseforms.rent.late-fee-percentage@1","leaseforms.rent.late-fee-greater-of@1","leaseforms.rent.late-fee-lesser-of@1"],"requiresSchedule":"leaseforms.rent.payment-schedule","requiresElements":["rent.lateFee.graceDays"],"requiresClause":"leaseforms.rent.late-fee-grace-effect@1","requiresTerms":["leaseforms.term.business-day"]}'::jsonb),
    ('leaseforms.rent.late-fee-grace-effect@1', 3, 'baa70e508017ccc2ba201c00ba30f493f2a586a5122e6d6e5a15d1219545f259',
     'The grace period applies solely to the assessment of late fees and shall not extend the payment due date, postpone the accrual of interest or otherwise modify the provisions of this Lease governing default or cure.',
     '{"title":"Effect of Grace Period","appliesTo":["leaseforms.rent.late-fee-grace-calendar-days@1","leaseforms.rent.late-fee-grace-business-days@1"]}'::jsonb)
  ) AS provisions(id,ordinal,approved_hash,approved_text,details)
  LOOP
    IF encode(sha256(convert_to(item.approved_text,'UTF8')),'hex') <> item.approved_hash THEN
      RAISE EXCEPTION 'Approved wording mismatch for %',item.id;
    END IF;
    INSERT INTO standard_clause_versions(id,library_path,position,family_id,wording,metadata)
      VALUES(item.id,path_name,item.ordinal,'leaseforms.rent',item.approved_text,item.details::json)
      ON CONFLICT DO NOTHING;
    INSERT INTO standard_clause_approvals(version_id,reviewer,evidence,text_sha256)
      VALUES(item.id,'owner',approval_ref,item.approved_hash) ON CONFLICT DO NOTHING;
    IF NOT EXISTS (
      SELECT FROM standard_clause_versions v JOIN standard_clause_approvals a ON a.version_id=v.id
      WHERE v.id=item.id AND v.library_path=path_name AND v.position=item.ordinal
        AND v.family_id='leaseforms.rent' AND v.wording=item.approved_text
        AND v.metadata::jsonb=item.details AND a.evidence=approval_ref
        AND a.reviewer='owner' AND a.text_sha256=item.approved_hash
    ) THEN RAISE EXCEPTION 'Conflicting release record for %',item.id; END IF;
  END LOOP;
END $release$;
