"""Read one consistent SQL-backed library snapshot per assembly operation."""

from contextlib import contextmanager
from contextvars import ContextVar
import json
import os
import shutil
import subprocess
from urllib.parse import urlsplit
from urllib.request import build_opener, HTTPRedirectHandler, Request


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


PRODUCTION = 'https://leaseforms-standard-feedback-558705298234.us-central1.run.app'


def fetch_snapshot(path, *, meter=None):
    base = os.environ.get('LEASEFORMS_CLAUSE_API') or os.environ.get('FEEDBACK_API_URL')
    if not base:
        base = 'http://127.0.0.1:8791' if os.environ.get('LEASEFORMS_LOCAL_SQL') == '1' else PRODUCTION
    url = urlsplit(base)
    headers = {}
    if url.scheme == 'https' and url.hostname and not url.username:
        token = os.environ.get('LEASEFORMS_ID_TOKEN')
        if not token and base == PRODUCTION and shutil.which('gcloud'):
            try:
                token = subprocess.check_output(
                    [shutil.which('gcloud'), 'auth', 'print-identity-token', '--quiet'],
                    stdin=subprocess.DEVNULL, text=True, timeout=30).strip()
            except subprocess.SubprocessError as exc:
                raise ValueError('Google Cloud sign-in required for the clause service') from exc
        if not token:
            raise ValueError('Supply a short-lived Cloud Run identity token in LEASEFORMS_ID_TOKEN')
        headers['Authorization'] = 'Bearer ' + token
    elif base != 'http://127.0.0.1:8791':
        raise ValueError('The hosted clause API requires HTTPS')
    if meter:
        from uuid import uuid4
        if base != PRODUCTION or path != '/catalog':
            raise ValueError('Metering requires the production catalog')
        headers['X-LeaseForms-Meter'] = meter
        headers['X-LeaseForms-Event'] = str(uuid4())
    req = Request(base.rstrip('/') + path, headers=headers)
    with build_opener(NoRedirect).open(req, timeout=15) as response:
        return json.load(response)


def fetch_libraries():
    libraries = fetch_snapshot('/clauses')
    if not isinstance(libraries, dict) or not libraries:
        raise ValueError('Empty or invalid SQL clause snapshot')
    return libraries


_rules = ContextVar('rule_snapshot', default=None)


def rule_versions():
    cache = _rules.get()
    if cache is None or 'versions' not in cache:
        rows = fetch_snapshot('/rules')
        if not isinstance(rows, list) or not rows:
            raise ValueError('Empty or invalid SQL rule snapshot')
        if cache is None:
            return rows
        cache['versions'] = rows
    return cache['versions']


_current = ContextVar('clause_snapshot', default=None)


@contextmanager
def snapshot():
    token = _current.set({})
    rules_token = _rules.set({})
    try:
        yield
    finally:
        _rules.reset(rules_token)
        _current.reset(token)


def library(path):
    cache = _current.get()
    if cache is None:
        cache = {}
    if not cache:
        cache.update(fetch_libraries())
    if path not in cache:
        raise ValueError(f'Missing SQL clause library: {path}')
    return cache[path]
