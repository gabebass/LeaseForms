"""Show an office intake guide with suggestions and confirmed answers kept separate."""

import argparse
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


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--clause', help='Approved clause version ID or slug for SQL-backed intake')
    parser.add_argument('--confirmed-answers', type=Path, help='JSON object keyed by question ID')
    args = parser.parse_args()
    try:
        answers = json.loads(args.confirmed_answers.read_text(encoding='utf-8')) if args.confirmed_answers else {}
        view = clause_intake(args.clause, answers) if args.clause else intake_view(
            json.loads(OFFICE_PRESET.read_text(encoding='utf-8')), answers)
        print(json.dumps(view, ensure_ascii=False, indent=2))
    except (OSError, ValueError, RuntimeError) as error:
        parser.exit(1, f'{error}\n')


if __name__ == '__main__':
    main()
