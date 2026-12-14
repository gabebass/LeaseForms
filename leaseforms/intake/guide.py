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


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--confirmed-answers', type=Path, help='JSON object keyed by question ID')
    args = parser.parse_args()
    try:
        preset = json.loads(OFFICE_PRESET.read_text(encoding='utf-8'))
        answers = json.loads(args.confirmed_answers.read_text(encoding='utf-8')) if args.confirmed_answers else {}
        print(json.dumps(intake_view(preset, answers), ensure_ascii=False, indent=2))
    except (OSError, ValueError) as error:
        parser.exit(1, f'{error}\n')


if __name__ == '__main__':
    main()
