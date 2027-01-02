"""Dispatch one read-only bridge refresh if hosted evidence is overdue."""
import datetime as dt
import json
import os
import urllib.request

from federalis_diagnostics import API, SOURCES, collect_source, hosted_provenance, read_api, read_pin

BRIDGE = "/actions/workflows/kaggle-report-bridge.yml"
MAIN_RUNS = BRIDGE + "/runs?branch=main&per_page=1"
ACTIVE_STATES = ("queued", "requested", "waiting", "pending", "in_progress")
HOSTED = "kaggle-hosted"
COOLDOWN = dt.timedelta(hours=SOURCES[HOSTED][-1])


def recovery_decision(now):
    spec = SOURCES[HOSTED]
    branch = spec[0]
    pin = read_pin(branch)
    status, report = collect_source(HOSTED, spec, {branch: pin}, now)
    if status["retrieval"] == "verified":
        if status["freshness"] == "fresh" and hosted_provenance(report):
            return "hosted-evidence-fresh"
    elif pin[1] is not None or status["retrieval"] != "http-404":
        raise RuntimeError("Could not establish hosted report freshness")

    # The cooldown includes failed and cancelled attempts so an outage cannot
    # trigger a dispatch on every delayed or overlapping diagnostic run.
    recent = read_api(MAIN_RUNS + "&event=workflow_dispatch")["workflow_runs"]
    if recent and now - dt.datetime.fromisoformat(recent[0]["created_at"]) < COOLDOWN:
        return "dispatch-cooldown"
    for state in ACTIVE_STATES:
        if read_api(MAIN_RUNS + "&status=" + state)["workflow_runs"]:
            return "bridge-active"
    return "refresh-needed"


def dispatch_bridge():
    request = urllib.request.Request(
        API + BRIDGE + "/dispatches",
        data=json.dumps({"ref": "main", "inputs": {"office_art_pilot": False}}).encode(),
        headers={"Authorization": "Bearer " + os.environ["GH_TOKEN"],
                 "Accept": "application/vnd.github+json",
                 "Content-Type": "application/json",
                 "X-GitHub-Api-Version": "2022-11-28"},
        method="POST",
    )
    # Do not retry a POST whose outcome could be ambiguous. The next
    # scheduled check will read GitHub state before attempting another one.
    with urllib.request.urlopen(request, timeout=12) as response:
        if response.status not in (200, 204):
            raise RuntimeError("GitHub did not accept the bridge dispatch")


def main():
    decision = recovery_decision(dt.datetime.now(dt.UTC))
    if decision == "refresh-needed":
        dispatch_bridge()
        decision = "dispatched (workflow_dispatch, Office GPU pilot disabled)"
    summary = f"Kaggle bridge recovery: {decision}"
    print(summary)
    if path := os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(path, "a", encoding="utf-8") as stream:
            stream.write(summary + "\n")


if __name__ == "__main__":
    main()
