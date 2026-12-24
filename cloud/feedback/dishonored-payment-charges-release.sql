-- Publish the three alternatives and their shared limitations atomically.
DO $release$
DECLARE
  path_name constant text := 'rent/dishonored-payment-charges.json';
  approval_ref constant text := 'owner-2026-12-24-dishonored-payment-charges';
  item record;
BEGIN
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.rent.dishonored-payment-charges"}')
    ON CONFLICT DO NOTHING;
  FOR item IN SELECT * FROM (VALUES
    ('leaseforms.rent.dishonored-payment-no-charge@1', 0, '5fc664d2e891265bf8ccd21e5201c03e1bc6489ed84cdbba00bc8b32484338fe',
     'Tenant shall not be obligated to pay Landlord any charge or fee solely as a result of a payment being dishonored, rejected, reversed or otherwise not successfully collected.',
     '{"title":"Dishonored Payment Charges — No Charge","election":"rent.dishonoredPaymentCharge.treatment","value":"none"}'::jsonb),
    ('leaseforms.rent.dishonored-payment-fixed@1', 1, '92dc87376c9dac602881d5b7c43a92dc5dcb042a839fc4ba7bcab259bcd1cce0',
     'Tenant shall pay Landlord the dishonored payment charge specified in the Payment Schedule for each payment that is dishonored, rejected, reversed or otherwise not successfully collected.',
     '{"title":"Dishonored Payment Charges — Fixed Charge","election":"rent.dishonoredPaymentCharge.treatment","value":"fixed","requiresSchedule":"leaseforms.rent.payment-schedule","requiresElements":["rent.dishonoredPaymentCharge.amount"],"requiresClause":"leaseforms.rent.dishonored-payment-limitations@1"}'::jsonb),
    ('leaseforms.rent.dishonored-payment-actual-cost@1', 2, 'fb553c64954af28f487d4ca5a6668dae215b045c9a14c22ef185cc48ac0bedd4',
     'Tenant shall reimburse Landlord for all reasonable and documented charges actually incurred by Landlord and imposed by a financial institution or payment processing service as a result of a payment being dishonored, rejected, reversed or otherwise not successfully collected.',
     '{"title":"Dishonored Payment Charges — Actual Cost Reimbursement","election":"rent.dishonoredPaymentCharge.treatment","value":"actual-cost","requiresClause":"leaseforms.rent.dishonored-payment-limitations@1"}'::jsonb),
    ('leaseforms.rent.dishonored-payment-limitations@1', 3, '1f0a7c76117197f9b5d110fca6e39a789b0c4120a2dba8308f2b6fd2106c2969',
     'Tenant shall not be responsible for any dishonored payment charge to the extent the unsuccessful payment results from Landlord’s acts or omissions.' || E'\n\n' ||
     'Landlord shall not impose more than one dishonored payment charge for the same payment, regardless of the number of attempts made to collect it.' || E'\n\n' ||
     'In no event shall any dishonored payment charge exceed the maximum amount permitted by applicable law.',
     '{"title":"Limitations on Dishonored Payment Charges","appliesTo":["leaseforms.rent.dishonored-payment-fixed@1","leaseforms.rent.dishonored-payment-actual-cost@1"]}'::jsonb)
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
