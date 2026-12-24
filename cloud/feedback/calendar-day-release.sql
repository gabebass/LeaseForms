-- Release the definition independently of deadline extensions and time computation.
DO $release$
DECLARE
  term constant text := 'leaseforms.term.calendar-day';
  version_key constant text := term || '@1';
  path_name constant text := 'general/calendar-day.json';
  approval_ref constant text := 'owner-2026-12-24-calendar-day';
  approved_hash constant text := 'c61fb9b152609ca60ffb54089c6fff6e68d957cf53502f96bf2056bbf6a8cc97';
  approved_text constant text := '“Calendar Day” means any day of the calendar year, including Saturdays, Sundays and legal holidays.';
  details constant jsonb := '{"title":"Calendar Day","termId":"leaseforms.term.calendar-day","sourceDraft":1}';
BEGIN
  IF encode(sha256(convert_to(approved_text,'UTF8')),'hex') <> approved_hash OR NOT EXISTS (
    SELECT FROM standard_term_drafts WHERE term_id=term AND revision=1 AND wording=approved_text
  ) THEN RAISE EXCEPTION 'Calendar Day draft 1 does not match sign-off'; END IF;
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.general.calendar-day"}')
    ON CONFLICT DO NOTHING;
  INSERT INTO standard_clause_versions(id,library_path,position,family_id,wording,metadata)
    VALUES(version_key,path_name,0,'leaseforms.general',approved_text,details::json)
    ON CONFLICT DO NOTHING;
  INSERT INTO standard_clause_approvals(version_id,reviewer,evidence,text_sha256)
    VALUES(version_key,'owner',approval_ref,approved_hash) ON CONFLICT DO NOTHING;
  IF NOT EXISTS (
    SELECT FROM standard_clause_versions v JOIN standard_clause_approvals a ON a.version_id=v.id
    WHERE v.id=version_key AND v.library_path=path_name AND v.position=0
      AND v.family_id='leaseforms.general' AND v.wording=approved_text
      AND v.metadata::jsonb=details AND a.evidence=approval_ref
      AND a.reviewer='owner' AND a.text_sha256=approved_hash
  ) THEN RAISE EXCEPTION 'Conflicting release record for %',version_key; END IF;
END $release$;
