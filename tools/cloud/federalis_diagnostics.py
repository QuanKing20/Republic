"""Verify the seven Federalis reports and the already-published Office pilot previews."""
import argparse
import base64
import concurrent.futures
import datetime as dt
import hashlib
import io
import json
import os
import re
import time
import urllib.error
import urllib.request
from pathlib import Path

from PIL import Image

REPO = "QuanKing20/Federalis"
API = f"https://api.github.com/repos/{REPO}"
SOURCES = {
    "gameplay": ("qa-local-reports", "latest.json", 1, "updatedAt", 24),
    "artwork": ("qa-artwork-reports", "latest.json", 1, "updatedAt", 24),
    "infrastructure": ("qa-infrastructure-reports", "latest.json", 1, "endedAt", 24),
    "agent": ("qa-agent-reports", "monitor.json", 2, "observedAt", 2),
    "kaggle-monitor": ("qa-cloud-reports", "kaggle/latest.json", 1, "observedAt", 2),
    "kaggle-local": ("qa-cloud-reports", "kaggle/collector.json", 2, "observedAt", 2),
    "kaggle-hosted": ("qa-cloud-reports", "kaggle/hosted.json", 2, "observedAt", 2),
}
SOURCE_KINDS = {"agent": "monitor", "kaggle-monitor": "kaggle-monitor",
                "kaggle-local": "federalis-kaggle-collector",
                "kaggle-hosted": "federalis-kaggle-collector"}
PILOT_NAMES = {f"{scene}-{index}.webp" for scene in ("citizen-office", "campaign-hq") for index in (1, 2)}
SHA256 = re.compile(r"[a-f0-9]{64}")
PREVIEW_PATH = re.compile(r"kaggle/previews/([a-f0-9]{64})\.json")


def digest(data):
    return hashlib.sha256(data).hexdigest()


def read_api(route, *, raw=False, limit=1_000_000):
    headers = {"Accept": "application/vnd.github.raw+json" if raw else "application/vnd.github+json",
               "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "federalis-diagnostics"}
    if token := os.environ.get("GH_TOKEN"):
        headers["Authorization"] = f"Bearer {token}"
    for attempt in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(API + route, headers=headers),
                                        timeout=12) as response:
                data = response.read(limit + 1)
            if len(data) > limit:
                raise ValueError("response size")
            return data if raw else json.loads(data)
        except urllib.error.HTTPError as error:
            if error.code not in {429, 500, 502, 503, 504} or attempt == 2:
                raise
        except (urllib.error.URLError, TimeoutError):
            if attempt == 2:
                raise
        time.sleep(2 ** attempt)


def error_status(error):
    if isinstance(error, urllib.error.HTTPError):
        return f"http-{error.code}"
    if isinstance(error, (TimeoutError, urllib.error.URLError)):
        return "request-failed"
    return "invalid"


def read_pin(branch):
    try:
        sha = read_api(f"/git/ref/heads/{branch}")["object"]["sha"]
        if not re.fullmatch(r"[a-f0-9]{40}", sha):
            raise ValueError("branch commit")
        return sha, None
    except (OSError, ValueError, TypeError, KeyError) as error:
        return None, error_status(error)


def read_file(path, sha):
    return read_api(f"/contents/{path}?ref={sha}", raw=True)


def collect_source(label, spec, pins, now):
    branch, path, schema, timestamp, max_age = spec
    sha, failure = pins[branch]
    evidence = {"branch": branch, "path": path, "commitSha": sha}
    if failure:
        return {**evidence, "retrieval": failure}, None
    try:
        data = read_file(path, sha)
        report = json.loads(data)
        if type(report["schema"]) is not int or report["schema"] != schema:
            raise ValueError("schema")
        if label in SOURCE_KINDS and report.get("kind") != SOURCE_KINDS[label]:
            raise ValueError("kind")
        if label in {"kaggle-local", "kaggle-hosted"} and report.get("source") != label.split("-")[1]:
            raise ValueError("source")
        observed = dt.datetime.fromisoformat(report[timestamp])
        if observed.tzinfo is None or observed - now > dt.timedelta(minutes=5):
            raise ValueError("timestamp")
        return {**evidence, "retrieval": "verified", "sha256": digest(data),
                "observedAt": observed.astimezone(dt.UTC).isoformat(),
                "freshness": "stale" if now - observed > dt.timedelta(hours=max_age) else "fresh"}, report
    except (OSError, ValueError, TypeError, KeyError, OverflowError) as error:
        return {**evidence, "retrieval": error_status(error)}, None


def verify_preview(path, record):
    match = PREVIEW_PATH.fullmatch(path)
    if not match or record["sourceSha256"] != match[1] or record["name"] not in PILOT_NAMES:
        raise ValueError("preview identity")
    if not SHA256.fullmatch(record["previewSha256"]):
        raise ValueError("preview digest")
    data = base64.b64decode(record["pngBase64"], validate=True)
    if len(data) > 350_000 or digest(data) != record["previewSha256"]:
        raise ValueError("preview bytes")
    with Image.open(io.BytesIO(data), formats=["PNG"]) as image:
        if image.mode != "RGB" or image.size != (480, 267) or image.info:
            raise ValueError("preview format")
        image.load()
    return {"path": path, "name": record["name"], "sourceSha256": match[1],
            "previewSha256": record["previewSha256"], "width": 480, "height": 267}


def verify_pilot(report, sha):
    if report is None:
        return {"state": "report-unavailable"}
    try:
        pilot = report["jobs"]["office-art-pilot"]
        if type(pilot["version"]) is not int or pilot["version"] != 1 or pilot["status"] != "complete":
            return {"state": "pilot-unavailable"}
        artifact = pilot["artifact"]
        if (artifact["integrity"] != "verified" or artifact["candidates"] != 4
                or artifact["uniqueHashes"] != 4 or (artifact["width"], artifact["height"]) != (1152, 640)
                or not SHA256.fullmatch(artifact["archiveSha256"])):
            raise ValueError("artifact")
        if pilot.get("previewState") != "available":
            return {"state": "previews-unavailable"}
        paths = pilot["previewPaths"]
        if not isinstance(paths, list) or len(paths) != 4 or len(set(paths)) != 4:
            raise ValueError("preview count")
        if any(not PREVIEW_PATH.fullmatch(path) for path in paths):
            raise ValueError("preview path")
        records = [verify_preview(path, json.loads(read_file(path, sha))) for path in sorted(paths)]
        if {record["name"] for record in records} != PILOT_NAMES:
            raise ValueError("preview names")
        return {"state": "verified", "archiveSha256": artifact["archiveSha256"], "previews": records}
    except (OSError, ValueError, TypeError, KeyError, SyntaxError) as error:
        return {"state": "preview-verification-failed", "reason": error_status(error)}


def scheduled_bridge(now):
    try:
        query = "/actions/workflows/kaggle-report-bridge.yml/runs?branch=main&event=schedule&per_page=1"
        runs = read_api(query)["workflow_runs"]
        if not runs:
            return {"state": "missing"}
        run = runs[0]
        if run["event"] != "schedule" or run["head_branch"] != "main":
            raise ValueError("scheduled run identity")
        if type(run["id"]) is not int or not re.fullmatch(r"[a-f0-9]{40}", run["head_sha"]):
            raise ValueError("scheduled run revision")
        started = dt.datetime.fromisoformat(run["created_at"])
        if started.tzinfo is None or started - now > dt.timedelta(minutes=5):
            raise ValueError("scheduled run timestamp")
        attempt = run["run_attempt"]
        if type(attempt) is not int or attempt < 1:
            raise ValueError("scheduled run attempt")
        if now - started > dt.timedelta(hours=2):
            state = "stale"
        elif run["status"] != "completed":
            state = "in-progress"
        else:
            state = "failed"
            if run["conclusion"] == "success":
                jobs = read_api(f"/actions/runs/{run['id']}/attempts/{attempt}/jobs")["jobs"]
                conclusions = {job["name"]: job["conclusion"] for job in jobs}
                if all(conclusions.get(name) == "success" for name in ("sync", "collector")):
                    state = "success"
        return {"state": state, "runId": run["id"], "runAttempt": attempt,
                "event": "schedule", "commitSha": run["head_sha"],
                "createdAt": started.astimezone(dt.UTC).isoformat()}
    except (OSError, ValueError, TypeError, KeyError) as error:
        return {"state": error_status(error)}



def triggered_bridge(run_id, attempt, now):
    """Verify the exact trusted upstream workflow attempt, not a newer or older run."""
    try:
        if type(run_id) is not int or run_id < 1 or type(attempt) is not int or attempt < 1:
            raise ValueError("upstream run identity")
        route = f"/actions/runs/{run_id}/attempts/{attempt}"
        run = read_api(route)
        if (run["id"] != run_id or run["run_attempt"] != attempt
                or run["head_branch"] != "main"
                or run["head_repository"]["full_name"] != REPO
                or run["event"] not in {"schedule", "workflow_dispatch", "issue_comment"}
                or run["path"].split("@", 1)[0] != ".github/workflows/kaggle-report-bridge.yml"
                or not re.fullmatch(r"[a-f0-9]{40}", run["head_sha"])):
            raise ValueError("upstream workflow identity")
        started = dt.datetime.fromisoformat(run["created_at"])
        if started.tzinfo is None or started - now > dt.timedelta(minutes=5):
            raise ValueError("upstream timestamp")
        state = "failed"
        if now - started > dt.timedelta(hours=2):
            state = "stale"
        elif run["status"] == "completed" and run["conclusion"] == "success":
            jobs = read_api(route + "/jobs?per_page=100")["jobs"]
            conclusions = {job["name"]: job["conclusion"] for job in jobs}
            if all(conclusions.get(name) == "success" for name in ("sync", "collector")):
                state = "success"
        return {"state": state, "runId": run_id, "runAttempt": attempt,
                "commitSha": run["head_sha"], "event": run["event"],
                "createdAt": started.astimezone(dt.UTC).isoformat()}
    except (OSError, ValueError, TypeError, KeyError, AttributeError) as error:
        return {"state": error_status(error)}



def hosted_provenance(report):
    """Expose only bounded publication identity, never arbitrary report fields."""
    if not isinstance(report, dict):
        return None
    p = report.get("provenance")
    if not isinstance(p, dict):
        return None
    if (type(p.get("runId")) is not int or p["runId"] < 1
            or type(p.get("runAttempt")) is not int or p["runAttempt"] < 1
            or not isinstance(p.get("commitSha"), str)
            or not re.fullmatch(r"[a-f0-9]{40}", p["commitSha"])
            or p.get("event") not in {"schedule", "workflow_dispatch", "issue_comment"}):
        return None
    return {key: p[key] for key in ("runId", "runAttempt", "commitSha", "event")}


def publication_matches(trigger, provenance, freshness):
    if trigger.get("state") != "success":
        return "upstream-unverified"
    if freshness != "fresh":
        return "hosted-not-fresh"
    if provenance is None:
        return "provenance-unavailable"
    if any(trigger.get(key) != provenance.get(key)
           for key in ("runId", "runAttempt", "commitSha", "event")):
        return "different-publication"
    return "verified"


def collect(now):
    branches = sorted({spec[0] for spec in SOURCES.values()})
    with concurrent.futures.ThreadPoolExecutor(max_workers=len(SOURCES)) as workers:
        pins = dict(zip(branches, workers.map(read_pin, branches)))
        checks = {label: workers.submit(collect_source, label, spec, pins, now)
                  for label, spec in SOURCES.items()}
        schedule = workers.submit(scheduled_bridge, now)
        sources = {}
        hosted = None
        for label, check in checks.items():
            sources[label], report = check.result()
            if label == "kaggle-hosted":
                hosted = report
        pilot = verify_pilot(hosted, pins["qa-cloud-reports"][0])
    bridge = schedule.result()
    provenance = hosted_provenance(hosted)
    return {"schema": 1, "checkedAt": now.isoformat(), "sources": sources,
            "scheduledBridge": bridge, "officePilot": pilot, "hostedProvenance": provenance,
            "scheduledPublication": publication_matches(bridge, provenance,
                                                        sources["kaggle-hosted"].get("freshness"))}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--require-current-schedule", action="store_true")
    parser.add_argument("--bridge-run-id", type=int)
    parser.add_argument("--bridge-run-attempt", type=int)
    args = parser.parse_args()
    if (args.bridge_run_id is None) != (args.bridge_run_attempt is None):
        parser.error("upstream run ID and attempt must be provided together")
    now = dt.datetime.now(dt.UTC)
    evidence = collect(now)
    if args.bridge_run_id is not None:
        evidence["triggeredBridge"] = triggered_bridge(args.bridge_run_id, args.bridge_run_attempt, now)
        evidence["triggeredPublication"] = publication_matches(
            evidence["triggeredBridge"], evidence["hostedProvenance"],
            evidence["sources"]["kaggle-hosted"].get("freshness"))
    args.output.write_text(json.dumps(evidence, indent=2) + "\n", encoding="utf-8")
    verified = sum(row["retrieval"] == "verified" for row in evidence["sources"].values())
    stale = [name for name, row in evidence["sources"].items() if row.get("freshness") == "stale"]
    pilot = evidence["officePilot"]["state"]
    schedule = evidence["scheduledBridge"]["state"]
    lines = ["## Federalis diagnostics", "", f"- Reports retrieved and verified: {verified}/{len(SOURCES)}",
             f"- Stale reports: {', '.join(stale) or 'none'}", f"- Office pilot pixels: {pilot}",
             f"- Latest scheduled Kaggle bridge: {schedule}"]
    if run_id := evidence["scheduledBridge"].get("runId"):
        lines[-1] += f" ([run {run_id}](https://github.com/{REPO}/actions/runs/{run_id}))"
    lines.append(f"- Hosted publication matches schedule: {evidence['scheduledPublication']}")
    if trigger := evidence.get("triggeredBridge"):
        lines.append(f"- Exact triggering bridge attempt: {trigger['state']}")
        lines.append(f"- Hosted publication matches trigger: {evidence['triggeredPublication']}")
    lines.extend(["", "| Source | Retrieval | Freshness |", "| --- | --- | --- |"])
    lines.extend(f"| {name} | {row['retrieval']} | {row.get('freshness', 'unknown')} |"
                 for name, row in evidence["sources"].items())
    summary = "\n".join(lines)
    print(summary)
    if path := os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(path, "a", encoding="utf-8") as stream:
            stream.write(summary + "\n")
    if verified != len(SOURCES) or pilot != "verified":
        return 1
    if args.bridge_run_id is not None and evidence["triggeredPublication"] != "verified":
        return 1
    if args.require_current_schedule and evidence["scheduledPublication"] != "verified":
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
