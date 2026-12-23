"""Lease-scoped clause choices. An approval never edits an existing lease."""
from contextvars import ContextVar
from datetime import datetime, timezone
from hashlib import sha256
import json
from pathlib import Path
import sys
from tempfile import NamedTemporaryFile

from .identifiers import canonical, references
from .approval import approved_version


_active = ContextVar('lease_choices', default=None)


def digest(text):
    return sha256(text.encode('utf-8')).hexdigest()


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def write(path, data):
    with NamedTemporaryFile(mode='w', encoding='utf-8', newline='\n', dir=path.parent, delete=False) as tmp:
        tmp.write(data if isinstance(data, str) else json.dumps(data, ensure_ascii=False, indent=2) + '\n')
    Path(tmp.name).replace(path)


def options(parser):
    parser.add_argument('--baseline', type=Path, help='Prior draft manifest, including a pre-upgrade manifest')
    parser.add_argument('--decisions', type=Path, help='Version choices downloaded from /updates')
    parser.add_argument('--accept-version', action='append', default=[], help='Adopt this exact offered version ID')


def legacy_ids(manifest):
    items = list(manifest.get('instances', []))
    for section in [manifest, manifest.get('cam', {}), manifest.get('operatingExpenses', {})]:
        if section.get('instance'):
            items.append(section['instance'])
    return {canonical(i['clauseVersionId']) for i in items if i.get('clauseVersionId')}


def select_version(base, versions):
    """Only publications of this exact profile alternative can supersede it."""
    return select_revision(base, versions, approved_version, label="wording")


def select_revision(base, versions, approved, *, label="rule"):
    """Share lease pins and adoption history across independent publication types."""
    root = base['id']
    candidates = [v for v in versions if v.get('assemblyRoot') == root and v.get('publishedRevision')
                  and v['familyId'] == base['familyId'] and approved(v)]
    candidates.sort(key=lambda v: (v['publishedRevision'], v['id']), reverse=True)
    latest = candidates[0] if candidates else base
    state = _active.get()
    if state is None:
        if not approved(latest):
            raise ValueError(f'No approved {label} for ' + root)
        return latest
    if root in state['used']:
        return state['used'][root]
    pins = state['pins']
    valid = {v['id']: v for v in [base, *candidates]}
    if root not in pins:
        prior = state['legacy'].intersection(valid)
        if len(prior) > 1:
            raise ValueError('Ambiguous historical clause selection for ' + root)
        if prior:
            initial = valid[next(iter(prior))]
        elif state['new']:
            initial = latest
        else:
            initial = next((v for v in candidates if v['publishedRevision'] <= state['startedAt']), base)
        pins[root] = {'id': initial['id'], 'sha256': digest(initial['text'])}
    pin = pins[root]
    chosen = valid.get(pin['id'])
    if not chosen or digest(chosen['text']) != pin['sha256'] or not approved(chosen):
        raise ValueError(f'Pinned {label} unavailable or no longer approved: ' + pin['id'])
    if chosen['id'] != latest['id']:
        offer = {'from': chosen['id'], 'to': latest['id'], 'sha256': digest(latest['text'])}
        answer = state['answers'].pop(root, None)
        if answer is not None and (not isinstance(answer, dict) or answer != offer):
            raise ValueError('Stale update decision for ' + root)
        if answer is not None or latest['id'] in state['accept']:
            state['accept'].discard(latest['id'])
            chosen = latest
            pins[root] = {'id': chosen['id'], 'sha256': offer['sha256']}
            state['adopted'][root] = offer
        else:
            state['updates'][root] = offer
    state['used'][root] = chosen
    return chosen


def produce(args, bundle, document, manifest, render):
    transaction = bundle['transaction']
    lease_id = transaction['id']
    if not isinstance(lease_id, str) or not lease_id.strip():
        raise ValueError('A stable transaction ID is required')
    if transaction.get('status', 'draft') != 'draft' or transaction.get('signedDate'):
        raise ValueError('Agreed, signed and existing leases are read-only. Use review with the original manifest.')
    directory = args.input.parent / '.leaseforms'
    directory.mkdir(exist_ok=True)
    path = directory / (digest(lease_id) + '.json')
    lock = path.with_suffix('.lock')
    if len({p.resolve() for p in (args.input, document, manifest, path)}) != 4:
        raise ValueError('Use distinct paths for the lease, output, manifest and version record')
    if args.decisions and args.decisions.resolve() in (manifest.resolve(), document.resolve(), path.resolve()):
        raise ValueError('Do not overwrite the decision file')
    if args.baseline and args.baseline.resolve() in (manifest.resolve(), document.resolve()):
        raise ValueError('Preserve the baseline and choose new output paths')
    if args.decisions or args.accept_version:
        if document.exists() or manifest.exists():
            raise ValueError('Use fresh output paths when adopting updates to preserve the original draft')
    with lock.open('x'):
        pass
    try:
        previous = read(manifest) if manifest.exists() else {}
        baseline = read(args.baseline) if args.baseline else previous
        if document.exists() and (not previous or previous.get('documentSha256') != digest(document.read_text(encoding='utf-8'))):
            raise ValueError('Existing output is untracked or edited. Choose a new file.')
        for record in (previous, baseline):
            if not record:
                continue
            if record.get('mode') == 'final' or record.get('leaseVersions', {}).get('final'):
                raise ValueError('Final leases are read-only')
            if record.get('transactionId', lease_id) != lease_id or (
                    'transactionId' not in record and record.get('transactionRevisionId') != transaction['revisionId']):
                raise ValueError('Manifest belongs to another lease')
        saved = read(path) if path.exists() else baseline.get('leaseVersions', {})
        if saved:
            saved['pins'] = references(saved['pins'])
        if saved.get('final') or saved.get('transactionId', lease_id) != lease_id:
            raise ValueError('Final or unrelated lease version record')
        earlier = references(baseline.get('leaseVersions', {}).get('pins', {}))
        if saved and any(saved['pins'].get(k) != pin for k, pin in earlier.items()):
            raise ValueError('This baseline is older than the saved lease choices')
        if previous and saved and not earlier and not legacy_ids(previous).issubset(
                {pin['id'] for pin in saved['pins'].values()}):
            raise ValueError('Preserve historical output and use new filenames')
        if args.baseline and not baseline:
            raise ValueError('Supply a valid baseline manifest')
        choices = read(args.decisions) if args.decisions else {}
        if args.decisions and (not isinstance(choices, dict) or choices.get('transactionId') != lease_id or
                               choices.get('transactionRevisionId') != transaction['revisionId'] or
                               not isinstance(choices.get('accept'), dict)):
            raise ValueError('Decisions do not match this lease revision')
        if not saved and not baseline and (args.accept_version or args.decisions):
            raise ValueError('Updates require an existing draft or --baseline manifest')
        state = dict(pins=saved.get('pins', {}), used={}, updates={}, adopted={}, new=not saved and not baseline,
                     startedAt=saved.get('startedAt', '0001' if baseline else
                                         datetime.now(timezone.utc).isoformat(timespec='milliseconds').replace('+00:00', 'Z')),
                     legacy=legacy_ids(baseline), answers=references(choices.get('accept', {})),
                     accept=set(map(canonical, args.accept_version)))
        token = _active.set(state)
        try:
            text, result = render()
        finally:
            _active.reset(token)
        if state['answers'] or state['accept']:
            raise ValueError('Requested update is stale, inapplicable or already applied')
        history = list(saved.get('history', []))
        if state['adopted']:
            history.append({'revisionId': transaction['revisionId'], 'changes': state['adopted']})
        record = {'transactionId': lease_id, 'history': history, 'startedAt': state['startedAt'], 'pins': state['pins'],
                  'final': bool(getattr(args, 'final', False))}
        rule_roots = [key for key in state['used'] if key.startswith('leaseforms.rule.')]
        clause_roots = [key for key in state['used'] if key not in rule_roots]
        if rule_roots:
            missing = {k for k in state['pins'] if k.startswith('leaseforms.rule.hvac.')} - set(rule_roots)
            if missing:
                raise ValueError('Pinned HVAC rules unavailable: ' + ', '.join(sorted(missing)))
            result['selectedRuleRoots'] = rule_roots
        result.update(transactionId=lease_id, documentSha256=digest(text), leaseVersions=record,
                      profileVersions={state['used'][k]['id']: k for k in clause_roots},
                      selectedRoots=clause_roots, availableUpdates=state['updates'], adoptedUpdates=state['adopted'])
        for update in state['updates'].values():
            print(f"Update available: {update['from']} -> {update['to']} (kept existing)", file=sys.stderr)
        write(document, text)
        write(manifest, result)
        write(path, record)
    finally:
        lock.unlink()
