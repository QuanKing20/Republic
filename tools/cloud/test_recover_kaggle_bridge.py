import datetime as dt
import json
import unittest
from unittest.mock import patch

import recover_kaggle_bridge as recovery


class RecoveryTests(unittest.TestCase):
    now = dt.datetime(2026, 12, 8, 17, tzinfo=dt.UTC)

    def decision(self, *, status=None, report=None, manual_age=None, active=None, pin_error=None):
        status = status or {"retrieval": "verified", "freshness": "stale"}

        def read_runs(route):
            prefix = recovery.MAIN_RUNS + "&"
            self.assertTrue(route.startswith(prefix))
            query = route.removeprefix(prefix)
            if query == "event=workflow_dispatch" and manual_age is not None:
                return {"workflow_runs": [{"created_at": (self.now - manual_age).isoformat()}]}
            return {"workflow_runs": [{}] if active and query == "status=" + active else []}

        with patch.object(recovery, "read_pin", return_value=("a" * 40, pin_error)), \
                patch.object(recovery, "collect_source", return_value=(status, report)), \
                patch.object(recovery, "read_api", side_effect=read_runs) as api:
            return recovery.recovery_decision(self.now), api.call_count

    def test_fresh_dispatch_and_schedule_both_avoid_extra_collection(self):
        for event in ("workflow_dispatch", "schedule"):
            with self.subTest(event=event):
                report = {"provenance": {"event": event, "commitSha": "a" * 40,
                                         "runId": 1, "runAttempt": 1}}
                self.assertEqual(self.decision(status={"retrieval": "verified", "freshness": "fresh"},
                                               report=report), ("hosted-evidence-fresh", 0))

    def test_overdue_or_missing_hosted_report_can_recover(self):
        for status in ({"retrieval": "verified", "freshness": "stale"}, {"retrieval": "http-404"}):
            with self.subTest(status=status):
                self.assertEqual(self.decision(status=status)[0], "refresh-needed")

    def test_each_active_state_blocks_dispatch(self):
        for state in recovery.ACTIVE_STATES:
            with self.subTest(state=state):
                self.assertEqual(self.decision(active=state)[0], "bridge-active")

    def test_cooldown_applies_even_if_attempt_did_not_publish(self):
        self.assertEqual(self.decision(manual_age=dt.timedelta(minutes=119)), ("dispatch-cooldown", 1))
        self.assertEqual(self.decision(manual_age=dt.timedelta(hours=2))[0], "refresh-needed")

    def test_failed_reads_do_not_authorize_dispatch(self):
        with self.assertRaises(RuntimeError):
            self.decision(status={"retrieval": "request-failed"})
        with self.assertRaises(RuntimeError):
            self.decision(status={"retrieval": "http-404"}, pin_error="http-404")

    def test_main_dispatches_once_only_when_needed(self):
        for decision, expected_calls in (("refresh-needed", 1), ("bridge-active", 0),
                                         ("dispatch-cooldown", 0), ("hosted-evidence-fresh", 0)):
            with self.subTest(decision=decision), \
                    patch.object(recovery, "recovery_decision", return_value=decision), \
                    patch.object(recovery, "dispatch_bridge") as dispatch, \
                    patch.dict(recovery.os.environ, {"GITHUB_STEP_SUMMARY": ""}):
                recovery.main()
                self.assertEqual(dispatch.call_count, expected_calls)

    @patch.dict(recovery.os.environ, {"GH_TOKEN": "test-only"})
    def test_dispatch_is_read_only_collection_and_post_is_never_retried(self):
        with patch.object(recovery.urllib.request, "urlopen", side_effect=TimeoutError) as post:
            with self.assertRaises(TimeoutError):
                recovery.dispatch_bridge()
            post.assert_called_once()
            request = post.call_args.args[0]
            self.assertEqual(request.full_url, recovery.API + recovery.BRIDGE + "/dispatches")
            self.assertEqual(request.method, "POST")
            self.assertEqual(json.loads(request.data), {"ref": "main", "inputs": {"office_art_pilot": False}})


if __name__ == "__main__":
    unittest.main()
