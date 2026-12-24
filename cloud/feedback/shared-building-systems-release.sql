-- Explicit release of the definition only. No performance or cost election.
DO $release$
DECLARE
  term constant text := 'leaseforms.term.shared-building-systems';
  version_key constant text := term || '@1';
  path_name constant text := 'maintenance/shared-building-systems.json';
  approval_ref constant text := 'owner-2026-12-23-shared-building-systems';
  approved_hash constant text := '7ec298fcc08924d23803d25ac344ce2f64a89312c59debf0605ea32b8b31ed04';
  approved_text constant text := 'Shared Building Systems are building systems, equipment and portions thereof that serve two or more individual premises or any part of the Common Areas, regardless of their physical location. They include electrical feeders and distribution equipment, water supply mains, sanitary sewer lines, gas supply lines, HVAC equipment and ductwork, fire suppression systems and other systems that meet either condition. A branch or component serving only a single premises and no part of the Common Areas is excluded, even if connected to a Shared Building System.';
  details constant jsonb := '{"title":"Shared Building Systems","termId":"leaseforms.term.shared-building-systems","sourceDraft":2}';
BEGIN
  IF encode(sha256(convert_to(approved_text,'UTF8')),'hex') <> approved_hash OR NOT EXISTS (
    SELECT FROM standard_term_drafts WHERE term_id=term AND revision=2 AND wording=approved_text
  ) THEN RAISE EXCEPTION 'Shared Building Systems draft 2 does not match sign-off'; END IF;
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.maintenance.shared-building-systems"}')
    ON CONFLICT DO NOTHING;
  INSERT INTO standard_clause_versions(id,library_path,position,family_id,wording,metadata)
    VALUES(version_key,path_name,0,'leaseforms.maintenance',approved_text,details::json)
    ON CONFLICT DO NOTHING;
  INSERT INTO standard_clause_approvals(version_id,reviewer,evidence,text_sha256)
    VALUES(version_key,'owner',approval_ref,approved_hash) ON CONFLICT DO NOTHING;
  IF NOT EXISTS (
    SELECT FROM standard_clause_versions v JOIN standard_clause_approvals a ON a.version_id=v.id
    WHERE v.id=version_key AND v.library_path=path_name AND v.position=0
      AND v.family_id='leaseforms.maintenance' AND v.wording=approved_text
      AND v.metadata::jsonb=details AND a.evidence=approval_ref
      AND a.reviewer='owner' AND a.text_sha256=approved_hash
  ) THEN RAISE EXCEPTION 'Conflicting release record for %',version_key; END IF;
END $release$;
