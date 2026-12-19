"""Normalize references in historical evidence without changing signed artifacts."""
import json
from pathlib import Path

_NAMES = json.loads((Path(__file__).resolve().parents[2] / 'cloud/feedback/clause-ids.json').read_text(encoding='utf8'))


def canonical(key):
    stem, _, number = key.partition('@')
    if stem not in _NAMES or not number:
        return key
    return _NAMES[stem] + '@' + number.removeprefix('source-')


def references(entries):
    result = {}
    for key, value in entries.items():
        root = canonical(key)
        if root in result:
            raise ValueError('Duplicate clause revision reference')
        result[root] = {field: canonical(v) if field in ('id', 'from', 'to') and isinstance(v, str) else v
                        for field, v in value.items()} if isinstance(value, dict) else value
    return result
