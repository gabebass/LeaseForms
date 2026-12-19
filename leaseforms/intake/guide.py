"""Show an office intake guide with suggestions and confirmed answers kept separate."""

import argparse
import subprocess
from copy import deepcopy
import json
from pathlib import Path


OFFICE_PRESET = Path(__file__).resolve().parent / 'presets' / 'office.json'


def intake_view(preset, confirmed_answers):
    if not isinstance(confirmed_answers, dict) or not all(isinstance(answer, dict) for answer in confirmed_answers.values()):
        raise ValueError('Confirmed answers must be an object of answer records')
    questions = preset['questions']
    by_id = {question['id']: question for question in questions}
    for question_id, answer in confirmed_answers.items():
        if question_id not in by_id:
            raise ValueError(f'Unknown intake question: {question_id}')
        evidence = answer.get('evidenceRef')
        if not isinstance(evidence, str) or not evidence.strip():
            raise ValueError(f'A confirmed answer requires evidence: {question_id}')
        value = answer.get('value')
        if not any(type(value) is type(option) and value == option for option in by_id[question_id]['options']):
            raise ValueError(f'Invalid answer for {question_id}: {value!r}')

    visible = [
        question for question in questions
        if all(key in confirmed_answers and confirmed_answers[key]['value'] == value
               for key, value in question.get('askWhen', {}).items())
    ]
    suggestions = preset['suggestedDefaults']
    return deepcopy({
        'presetId': preset['id'],
        'questions': visible,
        'suggestedDefaults': {q['id']: suggestions[q['id']] for q in visible
                              if q['id'] in suggestions and q['id'] not in confirmed_answers},
        'confirmedAnswers': confirmed_answers,
    })


def clause_intake(ref, confirmed_answers, standard=None):
    """Return unresolved questions for one clause using confirmed, evidenced answers."""
    from leaseforms.standard import Standard, clause_questions, fields
    _, version = (standard or Standard.load()).resolve(ref)
    if not isinstance(confirmed_answers, dict):
        raise ValueError('Expected confirmed answer records')
    values = {}
    for name, record in confirmed_answers.items():
        field = fields(version).get(name)
        if not field or not isinstance(record, dict):
            raise ValueError(f'Invalid question record for {name}')
        evidence = record.get('evidenceRef')
        if not isinstance(evidence, str) or not evidence.strip():
            raise ValueError(f'Missing evidence for {name}')
        value = record.get('value')
        if field['type'] == 'dialog':
            valid = type(value) is int and value > 0
        elif field['type'] == 'trueFalse':
            valid = type(value) is bool
        else:
            valid = isinstance(value, str) and value.strip() and (not field['options'] or value in field['options'])
        if not valid:
            raise ValueError(f'Invalid answer for {name}')
        values[name] = value
    questions = clause_questions(version, values)
    return dict(versionId=version['id'], questions=[q for q in questions if q['id'] not in values],
                confirmedAnswers={q['id']: confirmed_answers[q['id']] for q in questions if q['id'] in values})


def lease_intake(confirmed_answers, snapshot=None):
    """Collect evidenced values once per transaction or nested party record."""
    from leaseforms.assembly.library import fetch_snapshot
    if snapshot is None:
        snapshot = fetch_snapshot('/interview')
    def unpack(records):
        if not isinstance(records, dict):
            raise ValueError('Expected confirmed answer records')
        result = {}
        for key, record in records.items():
            if key == '_recordId':
                result[key] = record
                continue
            if not isinstance(record, dict) or 'value' not in record:
                raise ValueError(f'Invalid record for {key}')
            evidence = record.get('evidenceRef')
            if not isinstance(evidence, str) or not evidence.strip():
                raise ValueError(f'Missing evidence for {key}')
            value = record['value']
            if isinstance(value, str) and not value.strip():
                raise ValueError(f'Blank answer for {key}')
            result[key] = [unpack(row) for row in value] if isinstance(value, list) else value
        return result

    def active_records(records, values):
        active = {}
        for key, value in values.items():
            entry = deepcopy(records[key])
            if isinstance(value, list):
                entry['value'] = [active_records(r, v) for r, v in zip(entry['value'], value, strict=True)]
            active[key] = entry
        return active

    engine = Path(__file__).resolve().parents[2] / 'scripts/interview.mjs'
    data = json.dumps(dict(snapshot=snapshot, answers=unpack(confirmed_answers)))
    result = subprocess.run(['node', str(engine)], input=data, encoding='utf8', capture_output=True)
    if result.returncode:
        raise ValueError('Check answer types, field IDs and party records against the published layout.')
    view = json.loads(result.stdout)
    view['confirmedAnswers'] = active_records(confirmed_answers, view['answers'])
    return view


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--lease', action='store_true', help='Group unresolved questions across approved clauses')
    mode.add_argument('--clause', help='Approved clause version ID or slug for SQL-backed intake')
    parser.add_argument('--confirmed-answers', type=Path, help='JSON object keyed by question ID')
    args = parser.parse_args()
    try:
        answers = json.loads(args.confirmed_answers.read_text(encoding='utf-8')) if args.confirmed_answers else {}
        if args.lease:
            view = lease_intake(answers)
        elif args.clause:
            view = clause_intake(args.clause, answers)
        else:
            view = intake_view(json.loads(OFFICE_PRESET.read_text(encoding='utf-8')), answers)
        print(json.dumps(view, ensure_ascii=False, indent=2))
    except (OSError, ValueError, RuntimeError) as error:
        parser.exit(1, f'{error}\n')


if __name__ == '__main__':
    main()
