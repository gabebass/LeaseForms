-- Publish the five alternatives and their shared limitations atomically.
DO $release$
DECLARE
  path_name constant text := 'rent/late-fee-calculation.json';
  approval_ref constant text := 'owner-2026-12-24-late-fee-calculation';
  item record;
BEGIN
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.rent.late-fee-calculation"}')
    ON CONFLICT DO NOTHING;
  FOR item IN SELECT * FROM (VALUES
    ('leaseforms.rent.late-fee-none@1', 0, 'dd9047be0a0d6a0f36d9b8aa25d1f8d86e2127855b066d094b6d47eb5aa36afd',
     'Tenant shall not be obligated to pay a late fee for the late payment of Base Rent.',
     '{"title":"Late Fees — No Late Fee","election":"rent.lateFee.method","value":"none"}'::jsonb),
    ('leaseforms.rent.late-fee-fixed@1', 1, '5715789b3686d9945fb401bd709a23683e7014d0d22d34b3eeeecb8902eeb2b9',
     'Tenant shall pay Landlord a late fee in the amount specified in the Payment Schedule for each delinquent installment of Base Rent.',
     '{"title":"Late Fees — Fixed Amount","election":"rent.lateFee.method","value":"fixed","requiresSchedule":"leaseforms.rent.payment-schedule","requiresElements":["rent.lateFee.amount"],"requiresClause":"leaseforms.rent.late-fee-limitations@1"}'::jsonb),
    ('leaseforms.rent.late-fee-percentage@1', 2, 'b213951ab6cffe0f3a05a1c9290cff658e1a4d5b23c029ac5a274418497fa9d6',
     'Tenant shall pay Landlord a late fee equal to the percentage specified in the Payment Schedule of the unpaid balance of each delinquent installment of Base Rent.',
     '{"title":"Late Fees — Percentage","election":"rent.lateFee.method","value":"percentage","requiresSchedule":"leaseforms.rent.payment-schedule","requiresElements":["rent.lateFee.percentage"],"requiresClause":"leaseforms.rent.late-fee-limitations@1"}'::jsonb),
    ('leaseforms.rent.late-fee-greater-of@1', 3, 'a13e4f7d61de68a5ae67e1769c2a259e995467839e3b238392978b9683a24b60',
     'Tenant shall pay Landlord a late fee for each delinquent installment of Base Rent equal to the greater of (i) the fixed amount specified in the Payment Schedule or (ii) the percentage specified in the Payment Schedule of the unpaid balance of such installment.',
     '{"title":"Late Fees — Greater of Fixed Amount or Percentage","election":"rent.lateFee.method","value":"greater-of","requiresSchedule":"leaseforms.rent.payment-schedule","requiresElements":["rent.lateFee.amount","rent.lateFee.percentage"],"requiresClause":"leaseforms.rent.late-fee-limitations@1"}'::jsonb),
    ('leaseforms.rent.late-fee-lesser-of@1', 4, '73a34f0ccc9da6e9af14d4c6bf667223cc0ad2019a29126f76b676f40e903993',
     'Tenant shall pay Landlord a late fee for each delinquent installment of Base Rent equal to the lesser of (i) the fixed amount specified in the Payment Schedule or (ii) the percentage specified in the Payment Schedule of the unpaid balance of such installment.',
     '{"title":"Late Fees — Lesser of Fixed Amount or Percentage","election":"rent.lateFee.method","value":"lesser-of","requiresSchedule":"leaseforms.rent.payment-schedule","requiresElements":["rent.lateFee.amount","rent.lateFee.percentage"],"requiresClause":"leaseforms.rent.late-fee-limitations@1"}'::jsonb),
    ('leaseforms.rent.late-fee-limitations@1', 5, 'cc35e02796705c5e3efcdf0af68834fdda550e89c52e668fbcebb9cafe5dd8ae',
     'Any percentage-based calculation of a late fee shall be based on the unpaid balance of the applicable installment of Base Rent at the time the late fee first becomes applicable, after giving effect to all payments and credits properly applied to such installment.' || E'\n\n' ||
     'No more than one late fee shall be assessed against any installment of Base Rent, regardless of the length of time such installment remains unpaid.' || E'\n\n' ||
     'In no event shall any late fee exceed the maximum amount permitted by applicable law.',
     '{"title":"Calculation and Limitations on Late Fees","appliesTo":["leaseforms.rent.late-fee-fixed@1","leaseforms.rent.late-fee-percentage@1","leaseforms.rent.late-fee-greater-of@1","leaseforms.rent.late-fee-lesser-of@1"]}'::jsonb)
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
