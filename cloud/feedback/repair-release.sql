-- Explicit release only. Decision recorded in docs/crelease/maintenance-inventory.md.
-- The clause heading is metadata. Only the owner-reviewed body is signed.
DO $release$
DECLARE
  entry record;
  path_name constant text := 'maintenance/repair-standard.json';
  approval_ref constant text := 'owner-2026-12-23-repair-and-new-components';
BEGIN
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.maintenance.repair-standard"}')
    ON CONFLICT DO NOTHING;
  FOR entry IN SELECT * FROM (VALUES
    ('leaseforms.term.repair@1',0,'Repair means work necessary to restore a damaged, deteriorated or malfunctioning item to good working order and condition without replacing the entire item. Repair includes repairing or replacing individual components. Each replacement component must be at least comparable in quality, capacity and functionality to the component it replaces, measured against that component’s original specifications when new. A refurbished or reconditioned component qualifies if it meets these requirements. Neither the cost of the work nor its cost relative to Replacement determines whether the work constitutes Repair or Replacement.',
     '{"title":"Repair","termId":"leaseforms.term.repair","sourceDraft":3}'::json,
     'd6e394926b62e041c503b60d80e9ee9f7c79ecb1971510f400f2552e3b8e4117'),
    ('leaseforms.maintenance.new-components-for-repair@1',1,'Each component replaced in connection with the Repair of {coveredItems} must be new and satisfy all requirements in the definition of Repair. Refurbished or reconditioned components do not qualify.',
     '{"title":"New Components for Repair","requiresTerm":"leaseforms.term.repair","optional":true}'::json,
     'cac52af69b144562e7d8ad5e2fe2bf6aa6332522306d4d6b37334c5f86bddea7')
  ) AS approved(id,position,wording,metadata,hash)
  LOOP
    IF encode(sha256(convert_to(entry.wording,'UTF8')),'hex') <> entry.hash THEN
      RAISE EXCEPTION 'Approved wording mismatch for %',entry.id;
    END IF;
    IF entry.position=0 AND NOT EXISTS (
      SELECT FROM standard_term_drafts WHERE term_id='leaseforms.term.repair'
        AND revision=3 AND wording=entry.wording
    ) THEN RAISE EXCEPTION 'Repair draft 3 does not match sign-off'; END IF;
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
