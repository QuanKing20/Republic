#!/usr/bin/env python3
"""Tests for the preference learner. No owner data is needed and none is invented as real."""

import importlib.util
import unittest
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("art_prefs", HERE / "art_prefs.py")
AP = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(AP)


def row(technical=70, house=70, semantics=70, merit=70, faults=()):
    return {"id": "x", "axes": {"technical": technical, "house": house, "semantics": semantics, "merit": merit},
            "faults": list(faults), "source": "test"}


class Objective(unittest.TestCase):
    def test_a_failing_axis_is_a_defect(self):
        self.assertTrue(AP.objective(row(technical=10))["defective"])

    def test_a_fired_fault_is_a_defect(self):
        self.assertTrue(AP.objective(row(faults=["blockiness"]))["defective"])

    def test_all_axes_passing_with_no_fault_is_not_a_defect(self):
        self.assertFalse(AP.objective(row())["defective"])

    def test_an_uncertain_axis_is_not_called_a_defect(self):
        self.assertFalse(AP.objective(row(technical=40))["defective"], "40 is doubtful, not defective")


class Classify(unittest.TestCase):
    def table(self):
        return {"clean": row(), "broken": row(technical=5), "faulty": row(faults=["banding"])}

    def test_a_keep_on_a_clean_frame_agrees_with_the_instruments(self):
        out = AP.classify({"clean": "keep"}, self.table())
        self.assertEqual(out[0]["kind"], "agree-keep")

    def test_a_no_on_a_broken_frame_is_objective(self):
        out = AP.classify({"broken": "no"}, self.table())
        self.assertEqual(out[0]["kind"], "objective-no")

    def test_a_no_on_a_clean_frame_is_preference_and_not_a_defect(self):
        out = AP.classify({"clean": "no"}, self.table())
        self.assertEqual(out[0]["kind"], "preference-no")
        self.assertFalse(out[0]["defective"])

    def test_a_keep_despite_a_fault_is_preference_over_a_defect(self):
        out = AP.classify({"faulty": "keep"}, self.table())
        self.assertEqual(out[0]["kind"], "preference-keep")
        self.assertTrue(out[0]["defective"])

    def test_not_sure_keeps_its_own_name(self):
        self.assertEqual(AP.classify({"clean": "unsure"}, self.table())[0]["kind"], "unsure")

    def test_a_choice_for_a_frame_that_was_not_scored_is_reported_not_guessed(self):
        out = AP.classify({"ghost": "no"}, self.table())
        self.assertTrue(out[0]["missing"])


class Fit(unittest.TestCase):
    def test_it_refuses_to_fit_on_too_few_choices(self):
        self.assertFalse(AP.fit([{"vote": "keep", "axes": row()["axes"], "faults": []}])["trained"])

    def test_it_learns_the_direction_of_a_planted_rule(self):
        rng = np.random.default_rng(4)
        rows = []
        for _ in range(30):
            t = float(rng.uniform(0, 100))
            merit = float(rng.uniform(0, 100))
            rows.append({"vote": "keep" if t > 55 else "no", "faults": [],
                         "axes": {"technical": t, "house": 60.0, "semantics": 60.0, "merit": merit}})
        got = AP.fit(rows)
        self.assertTrue(got["trained"])
        self.assertGreater(got["weights"]["technical"], 0.5, "the axis the rule uses must carry the weight")
        self.assertGreaterEqual(got["loocv"]["correct"] / got["loocv"]["of"], 0.85)

    def test_faults_carry_a_negative_weight_when_they_predict_rejection(self):
        rng = np.random.default_rng(9)
        rows = []
        for _ in range(30):
            f = int(rng.integers(0, 3))
            rows.append({"vote": "no" if f else "keep", "faults": ["x"] * f,
                         "axes": {"technical": 60.0, "house": 60.0, "semantics": 60.0, "merit": 60.0}})
        self.assertLess(AP.fit(rows)["weights"]["faults"], 0.0)


class Simulation(unittest.TestCase):
    def test_the_simulation_is_deterministic_and_labelled(self):
        table = {f"f{i}": {"id": f"f{i}", "axes": {"technical": 40 + i * 3, "house": 60, "semantics": 60, "merit": 50 + i * 2},
                           "faults": []} for i in range(12)}
        a, b = AP.simulate(table), AP.simulate(table)
        self.assertEqual(a, b, "the same seed gives the same votes")
        self.assertEqual(set(a.values()) - {"keep", "no", "unsure"}, set())


if __name__ == "__main__":
    unittest.main(verbosity=2)
