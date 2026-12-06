"""Submit one fixed private Office artwork pilot with the official Kaggle API."""

import contextlib
import io
import json
import os
from pathlib import Path
import sys
import tempfile

from kaggle_collect_local import JOBS, PILOT_JOB


TIMEOUT_SECONDS = 1200
ACCELERATOR = "NvidiaTeslaT4"
TITLE = "Republic Office Art Pilot"
SOURCE = Path(__file__).with_name("kaggle_office_art.py")
PILOT = PILOT_JOB[1]
ORIGINAL = JOBS[0][1]
TERMINAL = {"COMPLETE", "ERROR", "ERRORED", "FAILED", "CANCELLED", "CANCELED"}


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


def submit(api, pilot_exists):
    if api.config_values.get("username", "").lower() != PILOT.split("/")[0]:
        raise Blocked("The protected token did not authenticate as the notebook owner")
    if any(api.kernels_status(ref).status.name not in TERMINAL
           for ref in (f"{ORIGINAL}/1", ORIGINAL)):
        raise Blocked("Office artwork version 1 or its latest run is not terminal")
    quota = api.quota_view().gpu_quota
    if not quota or (quota.total_time_allowed-quota.time_used).total_seconds() < 2*TIMEOUT_SECONDS:
        raise Blocked("Could not verify enough weekly GPU quota for two T4 devices")
    if pilot_exists():
        raise Blocked("Pilot notebook already exists; inspect its status and outputs")
    with tempfile.TemporaryDirectory() as tmp:
        prepare(Path(tmp))
        result = api.kernels_push(tmp, timeout=str(TIMEOUT_SECONDS), acc=ACCELERATOR)
    if result is None or result.error or result.version_number != 1 or result.ref != PILOT:
        raise Blocked("Pilot submission was not confirmed; check Kaggle before any retry")


def live():
    if not os.environ.get("KAGGLE_API_TOKEN"):
        raise Blocked("Protected KAGGLE_API_TOKEN is unavailable")
    from kaggle import api
    from kagglesdk.kernels.types.kernels_api_service import ApiGetKernelRequest
    from requests.exceptions import HTTPError

    def pilot_exists():
        request = ApiGetKernelRequest()
        request.user_name, request.kernel_slug = PILOT.split("/")
        with api.build_kaggle_client() as client:
            try:
                client.kernels.kernels_api_client.get_kernel(request)
            except HTTPError as error:
                if error.response is not None and error.response.status_code == 404:
                    return False
                raise
        return True

    submit(api, pilot_exists)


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
    for exists, status, used in [(True, "ERROR", 29), (False, "RUNNING", 29), (False, "ERROR", 30)]:
        api.kernels_status.return_value.status.name = status
        quota.time_used = timedelta(hours=used)
        try:
            submit(api, lambda: exists)
        except Blocked:
            pass
        else:
            raise AssertionError("Submission should have been blocked")
    api.kernels_push.assert_not_called()
    quota.time_used = timedelta(hours=29)
    submit(api, lambda: False)
    api.kernels_push.assert_called_once()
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
