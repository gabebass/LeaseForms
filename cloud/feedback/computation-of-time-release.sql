-- Sole standard timing provision. Preserve the original combined Deadlines version.
DO $release$
DECLARE
  version_key constant text := 'leaseforms.general.computation-of-time@1';
  path_name constant text := 'general/computation-of-time.json';
  approval_ref constant text := 'owner-2026-12-24-computation-of-time-draft-2';
  approved_hash constant text := 'c87ac8152e7527caa68ac0ee2dc85f05e142f38593b8a42c3aa946e93f7deae7';
  approved_text constant text :=
    'Unless otherwise expressly provided in this Lease, the following rules shall apply to the computation of time and the performance of obligations under this Lease.' || E'\n\n' ||
    'Computation of Periods. In computing any period of time expressed in days, the day on which the event giving rise to the period occurs shall be excluded and the last day of the period shall be included.' || E'\n\n' ||
    'Extension of Deadlines. If the last day of any period or the date on which any obligation is due to be performed, including the payment of Base Rent, falls on a day other than a Business Day, the deadline for performance shall be extended through the next succeeding Business Day.' || E'\n\n' ||
    'Advance Notice and Other Advance Requirements. If an act is required to be performed a specified number of days before an event or date, the period shall be computed backward from that event or date, excluding the day of the event or date. If the resulting deadline falls on a day other than a Business Day, the deadline shall be the immediately preceding Business Day.' || E'\n\n' ||
    'Time of Expiration. All deadlines shall expire at 11:59 p.m. local time at the location of the Leased Premises.';
  details constant jsonb := '{"title":"Computation of Time","sourceDraft":2,"requiresTerms":["leaseforms.term.business-day","leaseforms.term.calendar-day"],"requiresClause":"leaseforms.general.references-to-days@1"}';
BEGIN
  IF encode(sha256(convert_to(approved_text,'UTF8')),'hex') <> approved_hash THEN
    RAISE EXCEPTION 'Approved wording mismatch for %',version_key;
  END IF;
  IF (SELECT count(*) FROM standard_clause_versions v
      JOIN standard_clause_approvals a ON a.version_id=v.id
      WHERE v.id IN ('leaseforms.term.business-day@1','leaseforms.term.calendar-day@1',details->>'requiresClause')
        AND a.text_sha256=encode(sha256(convert_to(v.wording,'UTF8')),'hex')) <> 3 THEN
    RAISE EXCEPTION 'Release both day definitions and References to Days first';
  END IF;
  INSERT INTO standard_clause_libraries(path,metadata)
    VALUES(path_name,'{"id":"leaseforms.general.computation-of-time"}')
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
