"""Group aliases in saved PyPI release metadata without asserting reachability."""
from pathlib import Path
import json
for pin, records in json.loads(Path(__file__).with_name("pypi.json").read_text()).copy():
    if not isinstance(records, list):
        raise ValueError(pin)
    groups = []
    for advisory, aliases, fixed in records:
        ids = set([advisory] + aliases)
        linked = [g for g in groups if g & ids]
        groups = [g for g in groups if g not in linked] + [ids.union(*linked)]
    print(pin, len(records), len(groups))
    for group in groups:
        print("  ", ", ".join(sorted(group)))
