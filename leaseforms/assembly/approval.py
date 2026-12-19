"""Owner approval records for native clause templates."""

from .identifiers import references
from hashlib import sha256
import json
from pathlib import Path


BASELINE = json.loads((Path(__file__).resolve().parents[1] / 'r107-baseline.json').read_text(encoding='utf-8'))


SOURCE_HASHES = json.loads((Path(__file__).resolve().parents[2] / 'cloud/feedback/r107-hashes.json').read_text(encoding='utf-8'))


OWNER_BATCH = json.loads((Path(__file__).resolve().parents[1] / 'owner-2026-12-18-all-26.json').read_text(encoding='utf-8'))


BASELINE['versions'] = references(BASELINE['versions'])
SOURCE_HASHES = references(SOURCE_HASHES)
OWNER_BATCH['entries'] = references(OWNER_BATCH['entries'])


def approved_version(version):
    if version['status'] != 'approved':
        return False
    digest = sha256(version['text'].encode('utf-8')).hexdigest()
    reference = version.get('approvalRef')
    if reference == 'owner-r107-baseline':
        authorized = BASELINE['versions'].get(version['id'], {}).get('sha256', SOURCE_HASHES.get(version['id'])) == digest
    elif reference == OWNER_BATCH['id']:
        entry = OWNER_BATCH['entries'].get(version['id'], {})
        authorized = (version.get('reviewerId') == 'owner' and 'draftSha256' not in entry
                      and entry.get('sha256') == digest)
    else:
        authorized = (version.get('reviewerId') == 'owner' and
                      isinstance(reference, str) and reference.strip())
    if not authorized or version.get('approvedTextSha256') != digest:
        raise ValueError(f"Approval evidence or text digest mismatch for {version['id']}")
    return True
