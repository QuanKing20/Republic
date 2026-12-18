"""Materialize the CHAMBER 07 (V6) pinned lane transfers from released Git blobs.

The only change made to the released People/Courts (#288) and Stories/Laws (CH05) CSS is the deterministic
scope prefix replacement body.chm -> body: V6 exposes the treatments through the unified Designs dialog, so
they must work under every chamber theme (Original, Foundation, Chamber 01 A/B). The Chamber tokens they need
are supplied by comparison-v6.css for those subtrees. The #291 Legislature/Executive refinement CSS and JS are
copied byte-exact. Run from the repository root or any worktree with the pinned commits reachable.
"""
from pathlib import Path
import subprocess as sp
import hashlib

HERE = Path(__file__).parent
PINS = {
    '288': 'eed83de2ff525ec22c005cbb52bfbbb640afafc2',
    'ch05': 'b488f1a9bb71e36896d1a9832631f3ab3c63ddbf',
    '291': '86cba824b1a40a801fd003c285edb5bb4aa4e2c1',
}
SOURCE_HASHES = {
    '288:chamber/pj.css': '7d2cedeba1c5d742d65fb7d03ddded3bc9e8446a8d796f13a2e008d34a2b993e',
    'ch05:chamber/sl.css': '6695ff441cd84ca7cd93e421df9985aaaaae0ba840e7bdf1d4f739f21d96ca27',
    '291:tools/qa/chamber-institutional-refinement/chamber-institutional.css': '841510e4cc81da96e1afddd9c77cee69e67dc7ba99c4ab3d2b43074256b68725',
    '291:tools/qa/chamber-institutional-refinement/chamber-institutional.js': '843ddaaf4ce6204ac849cd464c7a9c4d3874b5d9e213a1df9c5772a704595b4b',
}


def blob(pin, name):
    return sp.check_output(['git', 'show', PINS[pin] + ':' + name])


def sha(data):
    return hashlib.sha256(data).hexdigest()


def write(name, data):
    (HERE / name).write_bytes(data)
    return sha(data)


def main():
    pj = blob('288', 'chamber/pj.css')
    assert b'body.chm' in pj and b'#pj-sw' in pj
    people = pj.replace(b'body.chm', b'body')
    assert b'body.chm' not in people
    print('people-courts.css', write('people-courts.css', people))
    sl = blob('ch05', 'chamber/sl.css')
    assert b'body.chm' in sl and b'#sl-sw' in sl
    stories = sl.replace(b'body.chm', b'body')
    assert b'body.chm' not in stories
    print('stories-laws.css', write('stories-laws.css', stories))
    for name in ('chamber-institutional.css', 'chamber-institutional.js'):
        data = blob('291', 'tools/qa/chamber-institutional-refinement/' + name)
        print(name, write(name, data))
    for key, path in SOURCE_HASHES.items():
        pin, source = key.split(':', 1)
        print('source', key, sha(blob(pin, source)), 'expected', path)


if __name__ == '__main__':
    main()
