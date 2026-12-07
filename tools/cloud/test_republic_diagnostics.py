import base64
import datetime as dt
import io
import json
import unittest
from unittest.mock import patch

from PIL import Image

import republic_diagnostics as diagnostics


class DiagnosticsTests(unittest.TestCase):
    def setUp(self):
        self.sha = "a" * 40
        self.records = {}
        for index, name in enumerate(sorted(diagnostics.PILOT_NAMES)):
            source = diagnostics.digest(name.encode())
            png = io.BytesIO()
            Image.new("RGB", (480, 267), (index * 50, 0, 0)).save(png, format="PNG")
            self.records[f"kaggle/previews/{source}.json"] = {
                "name": name, "sourceSha256": source, "previewSha256": diagnostics.digest(png.getvalue()),
                "pngBase64": base64.b64encode(png.getvalue()).decode(),
            }
        self.pilot = {"version": 1, "status": "complete", "previewState": "available",
                      "artifact": {"integrity": "verified", "candidates": 4, "uniqueHashes": 4,
                                   "width": 1152, "height": 640, "archiveSha256": "b" * 64},
                      "previewPaths": list(self.records)}
        self.report = {"jobs": {"office-art-pilot": self.pilot}}

    def read(self, path, sha):
        self.assertEqual(sha, self.sha)
        return json.dumps(self.records[path]).encode()

    def test_exact_preview_manifest(self):
        with patch.object(diagnostics, "read_file", side_effect=self.read) as fetch:
            result = diagnostics.verify_pilot(self.report, self.sha)
            self.assertEqual(result["state"], "verified")
            self.assertEqual(fetch.call_count, 4)
            self.pilot["previewPaths"][0] = self.pilot["previewPaths"][1]
            self.assertEqual(diagnostics.verify_pilot(self.report, self.sha)["state"],
                             "preview-verification-failed")
            self.assertEqual(fetch.call_count, 4)

    def test_bad_preview_hash(self):
        self.records[self.pilot["previewPaths"][0]]["previewSha256"] = "0" * 64
        with patch.object(diagnostics, "read_file", side_effect=self.read):
            self.assertEqual(diagnostics.verify_pilot(self.report, self.sha)["state"],
                             "preview-verification-failed")

    def test_missing_source_does_not_hide_other_sources(self):
        now = dt.datetime.now(dt.UTC)
        spec = diagnostics.SOURCES["gameplay"]
        pins = {spec[0]: (self.sha, None)}
        with patch.object(diagnostics, "read_file", side_effect=TimeoutError):
            status, report = diagnostics.collect_source("gameplay", spec, pins, now)
            self.assertEqual((status["retrieval"], report), ("request-failed", None))
        with patch.object(diagnostics, "read_file", return_value=json.dumps(
                {"schema": 1, "updatedAt": (now - dt.timedelta(days=2)).isoformat()}).encode()):
            status, _ = diagnostics.collect_source("gameplay", spec, pins, now)
            self.assertEqual((status["retrieval"], status["freshness"]), ("verified", "stale"))

    def test_scheduled_green_requires_both_live_jobs(self):
        now = dt.datetime.now(dt.UTC)
        run = {"id": 123, "created_at": now.isoformat(), "event": "schedule", "head_branch": "main",
               "head_sha": self.sha, "run_attempt": 1, "status": "completed", "conclusion": "success"}
        sync = {"name": "sync", "conclusion": "success"}
        collector = {"name": "collector", "conclusion": "skipped"}
        with patch.object(diagnostics, "read_api", side_effect=[{"workflow_runs": [run]},
                                                                {"jobs": [sync, collector]}]):
            self.assertEqual(diagnostics.scheduled_bridge(now)["state"], "failed")
        collector["conclusion"] = "success"
        with patch.object(diagnostics, "read_api", side_effect=[{"workflow_runs": [run]},
                                                                {"jobs": [sync, collector]}]):
            self.assertEqual(diagnostics.scheduled_bridge(now)["state"], "success")


    def test_exact_triggered_bridge_attempt(self):
        now = dt.datetime.now(dt.UTC)
        run = {"id": 123, "run_attempt": 2, "head_branch": "main",
               "head_repository": {"full_name": diagnostics.REPO}, "event": "workflow_dispatch",
               "path": ".github/workflows/kaggle-report-bridge.yml", "head_sha": self.sha,
               "created_at": now.isoformat(), "status": "completed", "conclusion": "success"}
        jobs = {"jobs": [{"name": "sync", "conclusion": "success"},
                         {"name": "collector", "conclusion": "success"}]}
        with patch.object(diagnostics, "read_api", side_effect=[run, jobs]) as api:
            result = diagnostics.triggered_bridge(123, 2, now)
            self.assertEqual(result["state"], "success")
            self.assertEqual(result["runAttempt"], 2)
            self.assertEqual([call.args[0] for call in api.call_args_list],
                             ["/actions/runs/123/attempts/2", "/actions/runs/123/attempts/2/jobs?per_page=100"])
        jobs["jobs"][1]["conclusion"] = "skipped"
        with patch.object(diagnostics, "read_api", side_effect=[run, jobs]):
            self.assertEqual(diagnostics.triggered_bridge(123, 2, now)["state"], "failed")
        for change in ({"run_attempt": 1}, {"event": "pull_request"}, {"head_branch": "other"},
                       {"head_repository": {"full_name": "someone/else"}}, {"path": "other.yml"}):
            with self.subTest(change=change):
                with patch.object(diagnostics, "read_api", return_value={**run, **change}) as api:
                    self.assertEqual(diagnostics.triggered_bridge(123, 2, now)["state"], "invalid")
                    self.assertEqual(api.call_count, 1)
        with patch.object(diagnostics, "read_api", return_value={**run, "conclusion": "failure"}):
            self.assertEqual(diagnostics.triggered_bridge(123, 2, now)["state"], "failed")
        with patch.object(diagnostics, "read_api", return_value={**run,
                "created_at": (now - dt.timedelta(hours=3)).isoformat()}):
            self.assertEqual(diagnostics.triggered_bridge(123, 2, now)["state"], "stale")
        with patch.object(diagnostics, "read_api", return_value={**run,
                "created_at": (now + dt.timedelta(minutes=6)).isoformat()}) as api:
            self.assertEqual(diagnostics.triggered_bridge(123, 2, now)["state"], "invalid",
                             "an upstream run claiming to start in the future is not trusted")
            self.assertEqual(api.call_count, 1)
        with patch.object(diagnostics, "read_api", side_effect=[{**run,
                "created_at": (now + dt.timedelta(minutes=4)).isoformat()}, jobs]):
            jobs["jobs"][1]["conclusion"] = "success"
            self.assertEqual(diagnostics.triggered_bridge(123, 2, now)["state"], "success",
                             "ordinary clock skew of a few minutes is tolerated")


    def test_publication_provenance_must_match_exact_attempt(self):
        provenance = {"runId": 123, "runAttempt": 2, "commitSha": self.sha,
                      "event": "workflow_dispatch"}
        trigger = {**provenance, "state": "success"}
        self.assertEqual(diagnostics.hosted_provenance(
            {"provenance": {**provenance, "untrustedExtra": "ignored"}}), provenance)
        self.assertEqual(diagnostics.publication_matches(trigger, provenance, "fresh"), "verified")
        for change in ({"runId": 124}, {"runAttempt": 1},
                       {"commitSha": "b" * 40}, {"event": "schedule"}):
            with self.subTest(change=change):
                self.assertEqual(diagnostics.publication_matches(
                    trigger, {**provenance, **change}, "fresh"), "different-publication")
        self.assertEqual(diagnostics.publication_matches(trigger, provenance, "stale"),
                         "hosted-not-fresh")
        self.assertEqual(diagnostics.publication_matches(trigger, None, "fresh"),
                         "provenance-unavailable")
        self.assertEqual(diagnostics.publication_matches(
            {**trigger, "state": "failed"}, provenance, "fresh"), "upstream-unverified")
        for malformed in (None, [], {}, {"runId": True}, {**provenance, "commitSha": "invalid"}):
            self.assertIsNone(diagnostics.hosted_provenance({"provenance": malformed}))


if __name__ == "__main__":
    unittest.main()
