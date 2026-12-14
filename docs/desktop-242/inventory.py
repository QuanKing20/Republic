"""Recheck a pinned GitHub snapshot from a full clone with the PR objects fetched."""
import json
from pathlib import Path
from subprocess import check_output

root = Path(__file__).resolve().parent
snapshot = json.loads((root / "backlog.json").read_text())
head = snapshot["candidate"]


def git(*args):
    return check_output(["git", *args], cwd=root.parents[1], text=True).strip()


def changed(a, b):
    return set(git("diff", "--no-renames", "--name-only", a, b).splitlines())


def action(r):
    n = r["number"]
    if n == 242:
        return "Review this candidate"
    if r["ancestor"]:
        return "Ancestor. Do not replay. Check downstream bases before archival."
    if r["different"] == 0:
        return "Net patch already present. Archive after review."
    if n == 237:
        return "Keep active. Only the e496023 input was adopted. Review later law attribution separately."
    if n in (234, 235):
        return "Reconciled by file. Retain evidence, retire stack after acceptance."
    if n == 231:
        return "Retain existing credibility changes. Keep election weighting off."
    if n in (236, 238, 239, 240):
        return "Hold Claude experiment. Require independent balance and migration tests."
    if n == 241:
        return "Keep separate Freebuff art lane. No asset replacement."
    if n in (222, 226):
        return "Preserve local AI tooling separately. No production adoption."
    if n in (224, 228):
        return "Obligations superseded by #229 lineage. Review remaining tests separately."
    if n in (189, 193, 194, 195, 202, 206):
        return "Superseded design or subsystem. Compare remaining tests against #216 descendants."
    if n in (165, 170, 188):
        return "Hold tooling pilot. Verify provenance and invalidation before any reuse."
    if not r["runtime"]:
        return "Non-runtime delta. Review unique tools or evidence separately."
    return "Divergent changes. Compare remaining paths individually before any adoption."


def check():
    for r in snapshot["rows"]:
        tip = r["head"]
        common = git("merge-base", tip, head)
        delta = changed(common, tip)
        remaining = sorted(delta & changed(tip, head))
        runtime = [p for p in remaining if p.startswith(("src/", "assets/")) or p == "index.html"]
        observed = dict(common=common, ancestor=common == tip, net_paths=len(delta),
                        different=len(remaining), runtime=len(runtime), examples=runtime[:4] or remaining[:4])
        if any(r[k] != v for k, v in observed.items()):
            raise ValueError(f"Unreconciled #{r['number']}")
    print("Verified", len(snapshot["rows"]), "pinned heads")


if __name__ == "__main__":
    check()
    lines = ["# Open PR snapshot", "", "Only the indicated heads were compared. Remaining paths count net changes since the common ancestor whose current blob or mode differs from the candidate. This includes subsequent edits and excludes reverted changes. Ancestry alone cannot prove behavioral equivalence. No automatic closure.", "", "| PR | Compared SHA | Remaining paths | Runtime paths | Action |", "|---|---|---:|---:|---|"]
    for r in snapshot["rows"]:
        n = r["number"]
        lines.append(f"| [#{n}](https://github.com/QuanKing20/Republic/pull/{n}) | {r['head'][:10]} | {r['different']} | {r['runtime']} | {action(r)} |")
    (root / "backlog.md").write_text("\n".join(lines) + "\n")
