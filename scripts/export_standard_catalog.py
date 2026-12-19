"""Export a diagnostic snapshot of the live SQL catalog to stdout."""

from pathlib import Path
import json
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from leaseforms.assembly.library import fetch_snapshot

if __name__ == '__main__':
    print(json.dumps(fetch_snapshot('/catalog'), indent=2))
