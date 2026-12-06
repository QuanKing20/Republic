import contextlib
from copy import deepcopy
import io
import json
from pathlib import Path
import runpy
import sys
from types import SimpleNamespace
import unittest
from unittest.mock import patch


def load_task():
    def task(*, name):
        def decorate(func):
            func.run = lambda _: None
            return func
        return decorate

    sdk = SimpleNamespace(task=task, llm=None)
    path = Path(__file__).with_name("kaggle_office_source_trace.py")
    with patch.dict(sys.modules, {"kaggle_benchmarks": sdk}):
        return runpy.run_path(str(path))


class SourceTraceTest(unittest.TestCase):
    def setUp(self):
        self.task = load_task()
        self.expected = {case[0]: deepcopy(case[2]) for case in self.task["CASES"]}
        self.response = json.dumps(self.expected)

    def evaluate(self, response):
        output = io.StringIO()
        with contextlib.redirect_stdout(output):
            score = self.task["office_source_trace"](SimpleNamespace(prompt=lambda _: response))
        return score, json.loads(output.getvalue())

    def test_plain_json_and_single_fence_are_grader_distinguishable(self):
        for response, response_format in (
            (self.response, "json"),
            (f"```json\r\n{self.response}\r\n```", "json-fenced"),
            (f"```\n{self.response}\n```", "json-fenced"),
        ):
            with self.subTest(response_format=response_format):
                score, record = self.evaluate(response)
                self.assertEqual(score, 1.0)
                self.assertTrue(record["formatValid"])
                self.assertEqual(record["correct"], 16)
                self.assertEqual(record["responseFormat"], response_format)
                self.assertEqual(record["graderVersion"], 2)

    def test_wrappers_and_schema_errors_have_bounded_diagnostics(self):
        for response, reason in (
            (None, "non-text-response"),
            ("  ", "empty-response"),
            ("explanation\n" + self.response, "invalid-json"),
            (f"```json\n{self.response}\n```\n```\n{{}}\n```", "invalid-json"),
            ('{"01":NaN}', "invalid-json"),
            ('{"01":[],"01":[]}', "duplicate-key"),
            ('{"01":[]}', "case-ids"),
        ):
            with self.subTest(reason=reason):
                score, record = self.evaluate(response)
                self.assertEqual(score, 0)
                self.assertFalse(record["formatValid"])
                self.assertEqual(record["formatError"], reason)
                self.assertNotIn("cases", record)

    def test_wrong_answer_is_scored_as_wrong(self):
        self.expected["15"][0][1] = 1
        score, record = self.evaluate(json.dumps(self.expected))
        self.assertEqual(score, 15 / 16)
        self.assertTrue(record["formatValid"])
        self.assertFalse(record["cases"]["15"])


if __name__ == "__main__":
    unittest.main()
