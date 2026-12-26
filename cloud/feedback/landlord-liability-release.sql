-- Independent standard clause. Preserve both conditional R107 P0233 renders for historical pins.
DO $release$
DECLARE
  version_key constant text := 'leaseforms.insurance.landlord-liability@1';
  path_name constant text := 'insurance/landlord-liability.json';
  approval_ref constant text := 'owner-2026-12-25-landlord-liability';
  approved_hash constant text := '430347cd7f7d292769014b085173ef8796e1677aec0611d43c2b04aae95c9236';
  approved_text constant text := $body$Except as otherwise expressly provided in this Lease, Landlord shall be liable to Tenant for loss, damage or injury arising out of the condition, use, occupancy or operation of the Property only to the extent caused by Landlord’s Breach or by the negligence or willful misconduct of Landlord or any person for whose conduct Landlord is legally responsible.$body$ || E'\n\n' ||
    $body$This limitation applies only to Tenant’s claims for damages against Landlord. It does not limit either party’s indemnification obligations or any right to reimbursement or abatement of Rent expressly provided in this Lease.$body$;
  details constant jsonb := '{
    "title":"Limitation of Landlord’s Liability","sourceDraft":1,
    "requiresTerms":["leaseforms.term.breach@1","leaseforms.term.rent@1","leaseforms.term.property"],
    "conflictsWith":["leaseforms.landlord-liability@1"]
  }';
BEGIN
  IF encode(sha256(convert_to(approved_text,'UTF8')),'hex') <> approved_hash THEN
    RAISE EXCEPTION 'Approved wording mismatch for %',version_key;
  END IF;
  IF (SELECT count(*) FROM standard_clause_versions v JOIN standard_clause_approvals a ON a.version_id=v.id
      WHERE v.id IN ('leaseforms.term.breach@1','leaseforms.term.rent@1')
        AND a.reviewer='owner' AND a.text_sha256=encode(sha256(convert_to(v.wording,'UTF8')),'hex')) <> 2 THEN
    RAISE EXCEPTION 'Release approved Breach and Rent definitions first';
  END IF;
  -- Property is an unresolved assembly dependency until its definition is approved.
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.insurance.landlord-liability"}')
    ON CONFLICT DO NOTHING;
  INSERT INTO standard_clause_versions(id,library_path,position,family_id,wording,metadata)
    VALUES(version_key,path_name,0,'leaseforms.insurance',approved_text,details::json)
    ON CONFLICT DO NOTHING;
  INSERT INTO standard_clause_approvals(version_id,reviewer,evidence,text_sha256)
    VALUES(version_key,'owner',approval_ref,approved_hash) ON CONFLICT DO NOTHING;
  IF NOT EXISTS (
    SELECT FROM standard_clause_versions v JOIN standard_clause_approvals a ON a.version_id=v.id
    WHERE v.id=version_key AND v.library_path=path_name AND v.position=0
      AND v.family_id='leaseforms.insurance' AND v.wording=approved_text
      AND v.metadata::jsonb=details AND a.evidence=approval_ref
      AND a.reviewer='owner' AND a.text_sha256=approved_hash
  ) THEN RAISE EXCEPTION 'Conflicting release record for %',version_key; END IF;
END $release$;
