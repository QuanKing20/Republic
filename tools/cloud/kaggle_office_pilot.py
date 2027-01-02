"""Submit one fixed private Office artwork pilot with the official Kaggle API."""

import contextlib
import io
import json
import os
from pathlib import Path
import sys
import tempfile
import time

from kaggle_collect_local import JOBS, PILOT_JOB


TIMEOUT_SECONDS = 1200
ACCELERATOR = "NvidiaTeslaT4"
TITLE = "Federalis Office Art Pilot"
SOURCE = Path(__file__).with_name("kaggle_office_art.py")
PILOT = PILOT_JOB[1]
ORIGINAL = JOBS[0][1]
TERMINAL = {"COMPLETE", "ERROR", "ERRORED", "FAILED", "CANCEL_ACKNOWLEDGED", "CANCELLED", "CANCELED"}
SESSION_STATES = TERMINAL | {"QUEUED", "RUNNING", "CANCEL_REQUESTED"}


class Blocked(Exception):
    """A fixed reason suitable for the public workflow log."""


def prepare(path):
    source = SOURCE.read_text(encoding="utf-8")
    # Set the mode in the submitted source so a default Kaggle invocation is
    # bounded. Workers inherit the same default in the copied script.
    setting = 'p.add_argument("--pilot", action="store_true",'
    if source.count(setting) != 1:
        raise Blocked("Pilot source could not be pinned to four images")
    source = source.replace(setting, setting + " default=True,")
    compile(source, "kaggle_office_art.py", "exec")
    (path / SOURCE.name).write_text(source, encoding="utf-8")
    metadata = {
        "id": PILOT, "title": TITLE, "code_file": SOURCE.name, "language": "python",
        "kernel_type": "script", "is_private": True, "enable_gpu": True,
        "enable_tpu": False, "enable_internet": True,
        "dataset_sources": [], "competition_sources": [], "kernel_sources": [],
    }
    (path / "kernel-metadata.json").write_text(json.dumps(metadata), encoding="utf-8")


def checked(stage, operation):
    try:
        return operation()
    except Blocked:
        raise
    except (Exception, SystemExit) as error:
        code = getattr(getattr(error, "response", None), "status_code", None)
        status = f" (HTTP {code})" if type(code) is int and 400 <= code < 600 else ""
        raise Blocked(f"Kaggle {stage} request failed{status}") from None


def pilot_exists(api):
    # The get/pull endpoint can return a permission error for a nonexistent
    # notebook. Use the authenticated, unfiltered owned catalog to verify
    # absence, and use the original private notebook as a positive control.
    cursor = None
    seen = set()
    found_original = False
    for _ in range(20):
        listing = api.kernels_list_with_response(mine=True, page_size=100, page_token=cursor)
        if listing is None:
            break
        refs = {row.ref for row in listing.kernels if row is not None}
        if PILOT in refs:
            return True
        found_original = found_original or ORIGINAL in refs
        cursor = listing.next_page_token
        if not cursor:
            if found_original:
                return False
            break
        if cursor in seen:
            break
        seen.add(cursor)
    raise Blocked("Could not verify a complete private notebook inventory")


def submit(api):
    if api.config_values.get("username", "").lower() != PILOT.split("/")[0]:
        raise Blocked("The protected token did not authenticate as the notebook owner")
    if any(checked("preflight status", lambda: api.kernels_status(ref)).status.name not in TERMINAL
           for ref in (f"{ORIGINAL}/1", ORIGINAL)):
        raise Blocked("Office artwork version 1 or its latest run is not terminal")
    quota = checked("preflight quota", api.quota_view).gpu_quota
    if not quota or (quota.total_time_allowed-quota.time_used).total_seconds() < 2*TIMEOUT_SECONDS:
        raise Blocked("Could not verify enough weekly GPU quota for two T4 devices")
    if checked("preflight inventory", lambda: pilot_exists(api)):
        raise Blocked("Pilot notebook already exists; inspect its status and outputs")
    with tempfile.TemporaryDirectory() as tmp:
        prepare(Path(tmp))
        issue = None
        try:
            result = checked("submission", lambda: api.kernels_push(
                tmp, timeout=str(TIMEOUT_SECONDS), acc=ACCELERATOR))
        except Blocked as error:
            result, issue = None, str(error)
    if result is not None and not result.error and result.version_number == 1 and result.ref == PILOT:
        return
    # Kaggle can queue the exact notebook while returning an incomplete receipt.
    # Reconcile with read-only checks. This path never issues another save.
    for attempt in range(3):
        if attempt:
            time.sleep(4)
        try:
            if pilot_exists(api) and api.kernels_status(f"{PILOT}/1").status.name in SESSION_STATES:
                return
        except (Exception, SystemExit):
            continue
    detail = issue or "Kaggle did not return a complete submission receipt"
    raise Blocked(f"{detail}; inspect the private notebook before any retry")


def live():
    if not os.environ.get("KAGGLE_API_TOKEN"):
        raise Blocked("Protected KAGGLE_API_TOKEN is unavailable")
    from kaggle import api
    submit(api)


def self_test():
    from datetime import timedelta
    from types import SimpleNamespace
    from unittest.mock import Mock

    api = Mock()
    api.config_values = {"username": "dquannking"}
    api.kernels_status.return_value.status.name = "ERROR"
    quota = SimpleNamespace(total_time_allowed=timedelta(hours=30), time_used=timedelta(hours=29))
    api.quota_view.return_value.gpu_quota = quota

    def push(tmp, *, timeout, acc):
        assert timeout == "1200" and acc == ACCELERATOR
        path = Path(tmp)
        meta = json.loads((path / "kernel-metadata.json").read_text())
        assert meta["is_private"] and meta["enable_gpu"] and not meta["enable_tpu"]
        assert meta["id"] == PILOT and "default=True" in (path / SOURCE.name).read_text()
        return SimpleNamespace(error="", version_number=1, ref=PILOT)

    api.kernels_push.side_effect = push
    listing = SimpleNamespace(kernels=[], next_page_token=None)
    api.kernels_list_with_response.return_value = listing
    for exists, status, used in [(True, "ERROR", 29), (False, "RUNNING", 29), (False, "ERROR", 30)]:
        api.kernels_status.return_value.status.name = status
        quota.time_used = timedelta(hours=used)
        listing.kernels = [SimpleNamespace(ref=ORIGINAL), *([SimpleNamespace(ref=PILOT)] if exists else [])]
        try:
            submit(api)
        except Blocked:
            pass
        else:
            raise AssertionError("Submission should have been blocked")
    api.kernels_push.assert_not_called()
    listing.kernels = []
    try:
        pilot_exists(api)
    except Blocked:
        pass
    else:
        raise AssertionError("Incomplete inventory must not prove absence")
    quota.time_used = timedelta(hours=29)
    listing.kernels = [SimpleNamespace(ref=ORIGINAL)]
    submit(api)
    api.kernels_push.assert_called_once()

    api.reset_mock()
    accepting = SimpleNamespace(kernels=[SimpleNamespace(ref=ORIGINAL), SimpleNamespace(ref=PILOT)],
                                next_page_token=None)
    api.kernels_list_with_response.side_effect = [listing, accepting]
    api.kernels_push.side_effect = None
    api.kernels_push.return_value = SimpleNamespace(error="", version_number=0, ref="")
    submit(api)
    api.kernels_push.assert_called_once()
    api.kernels_status.assert_called_with(f"{PILOT}/1")
    print("Office pilot submission self-test passed")


if __name__ == "__main__":
    if sys.argv[1:] == ["--self-test"]:
        self_test()
    elif not sys.argv[1:]:
        try:
            with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
                live()
        except Blocked as error:
            raise SystemExit(str(error)) from None
        except (Exception, SystemExit):
            raise SystemExit("Kaggle request failed or was ambiguous; inspect the pilot before retrying") from None
        print(f"Kaggle confirmed private pilot {PILOT}/1")
    else:
        raise SystemExit("Unexpected pilot arguments")
