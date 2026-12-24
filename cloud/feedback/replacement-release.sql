-- Explicit release only. Decision recorded in docs/crelease/maintenance-inventory.md.
-- The clause heading is metadata. Only the owner-reviewed body is signed.
DO $release$
DECLARE
  entry record;
  path_name constant text := 'maintenance/replacement-standard.json';
  approval_ref constant text := 'owner-2026-12-23-replacement-and-new-items';
BEGIN
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.maintenance.replacement-standard"}')
    ON CONFLICT DO NOTHING;
  FOR entry IN SELECT * FROM (VALUES
    ('leaseforms.term.replacement@1',0,'Replacement means substituting another item for the entire item identified in the applicable allocation of responsibility. The substitute must be at least comparable in quality, capacity and functionality to the item being replaced, measured against that item’s original specifications when new. A refurbished or reconditioned item qualifies if it meets these requirements, unless an applicable provision of this Lease requires a new item.',
     '{"title":"Replacement","termId":"leaseforms.term.replacement","sourceDraft":4}'::json,
     'c2a34d2cfa36cd951f90f8abb16a2d609906f7631faefd042e510f49ec56384b'),
    ('leaseforms.maintenance.new-items-for-replacement@1',1,'Each Replacement of {coveredItems} must use a new item that meets all requirements in the definition of Replacement. Refurbished or reconditioned items do not qualify for these Replacements.',
     '{"title":"New Items for Replacement","requiresTerm":"leaseforms.term.replacement","optional":true}'::json,
     'fdbd35cd7fe6fa826646420e47ead0b7268b38016ce15ac51eec8ed895898383')
  ) AS approved(id,position,wording,metadata,hash)
  LOOP
    IF encode(sha256(convert_to(entry.wording,'UTF8')),'hex') <> entry.hash THEN
      RAISE EXCEPTION 'Approved wording mismatch for %',entry.id;
    END IF;
    IF entry.position=0 AND NOT EXISTS (
      SELECT FROM standard_term_drafts WHERE term_id='leaseforms.term.replacement'
        AND revision=4 AND wording=entry.wording
    ) THEN RAISE EXCEPTION 'Replacement draft 4 does not match sign-off'; END IF;
    INSERT INTO standard_clause_versions(id,library_path,position,family_id,wording,metadata)
      VALUES(entry.id,path_name,entry.position,'leaseforms.maintenance',entry.wording,entry.metadata)
      ON CONFLICT DO NOTHING;
    INSERT INTO standard_clause_approvals(version_id,reviewer,evidence,text_sha256)
      VALUES(entry.id,'owner',approval_ref,entry.hash) ON CONFLICT DO NOTHING;
    IF NOT EXISTS (
      SELECT FROM standard_clause_versions v JOIN standard_clause_approvals a ON a.version_id=v.id
      WHERE v.id=entry.id AND v.library_path=path_name AND v.position=entry.position
        AND v.family_id='leaseforms.maintenance' AND v.wording=entry.wording
        AND v.metadata::jsonb=entry.metadata::jsonb AND a.evidence=approval_ref
        AND a.reviewer='owner' AND a.text_sha256=entry.hash
    ) THEN RAISE EXCEPTION 'Conflicting release record for %',entry.id; END IF;
  END LOOP;
END $release$;
