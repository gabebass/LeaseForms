-- Explicit release only. Decision recorded in docs/crelease/maintenance-inventory.md.
-- The clause heading is metadata. Only the owner-reviewed body is signed.
DO $release$
DECLARE
  entry record;
  path_name constant text := 'maintenance/maintenance-standard.json';
  approval_ref constant text := 'owner-2026-12-23-maintenance-and-manufacturer-recommendations';
BEGIN
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.maintenance.maintenance-standard"}')
    ON CONFLICT DO NOTHING;
  FOR entry IN SELECT * FROM (VALUES
    ('leaseforms.term.maintenance@1',0,'Maintenance means routine, periodic or preventive work performed to preserve an item in good working order and condition, including inspection, cleaning, lubrication, adjustment, servicing and the replacement of consumable items ordinarily replaced in the course of such work. Maintenance does not include Repair or Replacement.',
     '{"title":"Maintenance","termId":"leaseforms.term.maintenance","sourceDraft":2}'::json,
     '9f146fa04fe27e5a73840d5b37e617f1e0c95f0e76e7f036a363176edae4de3d'),
    ('leaseforms.maintenance.manufacturer-recommendations@1',1,'This provision applies to {coveredItems}. For each covered item, the party responsible for Maintenance shall perform or cause to be performed all Maintenance recommended by the manufacturer in accordance with the manufacturer’s recommended methods and service intervals.',
     '{"title":"Compliance with Manufacturer’s Recommendations","requiresTerm":"leaseforms.term.maintenance","optional":true}'::json,
     'f7b6c18a7e625814ecc12dab179d6d85d225208f4325119a8162427394d24aa1')
  ) AS approved(id,position,wording,metadata,hash)
  LOOP
    IF encode(sha256(convert_to(entry.wording,'UTF8')),'hex') <> entry.hash THEN
      RAISE EXCEPTION 'Approved wording mismatch for %',entry.id;
    END IF;
    IF entry.position=0 AND NOT EXISTS (
      SELECT FROM standard_term_drafts WHERE term_id='leaseforms.term.maintenance'
        AND revision=2 AND wording=entry.wording
    ) THEN RAISE EXCEPTION 'Maintenance draft 2 does not match sign-off'; END IF;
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
