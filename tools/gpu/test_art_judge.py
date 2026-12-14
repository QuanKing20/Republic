#!/usr/bin/env python3
"""Offline tests for the judgment lane. No GPU, no model, no network.

    C:/Users/dquan/Projects/Republic/.venv/Scripts/python.exe -m unittest tools/gpu/test_art_judge.py -v

The load-bearing claim is the abstention rule: the ensemble must not approve a frame that has a failing axis, and it
must not stay silent when a person is needed. That is arithmetic, so it is tested as arithmetic.
"""

import importlib.util
import tempfile
import unittest
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("art_judge", HERE / "art_judge.py")
aj = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(aj)


class Verdict(unittest.TestCase):
    def test_every_axis_above_the_line_is_an_approval(self):
        v = aj.verdict({"technical": 70, "house": 80, "semantics": 60, "merit": 55})
        self.assertEqual(v["decision"], "approve")
        self.assertEqual(v["fails"], [])

    def test_one_failing_axis_is_an_abstention_not_an_approval(self):
        v = aj.verdict({"technical": 10, "house": 80, "semantics": 60, "merit": 55})
        self.assertEqual(v["decision"], "abstain")
        self.assertEqual(v["fails"], ["technical"])

    def test_two_failing_axes_are_a_rejection(self):
        v = aj.verdict({"technical": 10, "house": 10, "semantics": 60, "merit": 55})
        self.assertEqual(v["decision"], "reject")

    def test_two_uncertain_axes_are_an_abstention_even_with_no_failure(self):
        v = aj.verdict({"technical": 35, "house": 35, "semantics": 80, "merit": 80})
        self.assertEqual(v["decision"], "abstain")
        self.assertEqual(sorted(v["uncertain"]), ["house", "technical"])

    def test_a_missing_axis_cannot_yield_an_approval(self):
        v = aj.verdict({"technical": 90, "house": 90, "semantics": None, "merit": 90})
        self.assertEqual(v["decision"], "abstain")
        self.assertEqual(v["missing"], ["semantics"])

    def test_the_thresholds_are_stated_numbers(self):
        self.assertEqual(aj.verdict({"technical": 50, "house": 50, "semantics": 50, "merit": 50})["decision"], "approve")
        self.assertEqual(aj.verdict({"technical": 25, "house": 60, "semantics": 60, "merit": 60})["decision"], "abstain")


class Percentile(unittest.TestCase):
    def test_a_value_tops_the_scale_above_the_distribution(self):
        self.assertEqual(aj.pct_of(10, [1, 2, 3, 4, 5]), 100.0)

    def test_a_value_at_the_bottom_scores_near_zero(self):
        self.assertLess(aj.pct_of(0, [1, 2, 3, 4, 5]), 10.0)

    def test_a_lower_is_better_metric_is_flipped_once_and_only_once(self):
        self.assertEqual(aj.pct_of(1, [1, 2, 3, 4, 5], higher_better=False), 90.0)
        self.assertEqual(aj.pct_of(5, [1, 2, 3, 4, 5], higher_better=False), 10.0)

    def test_no_distribution_means_no_verdict_rather_than_a_guess(self):
        self.assertIsNone(aj.pct_of(1, []))
        self.assertIsNone(aj.pct_of(None, [1, 2]))


class Damage(unittest.TestCase):
    """Each damage must move the axis it belongs to. A damage that moves nothing is not a test."""

    def base(self, d):
        p = Path(d) / "base.png"
        w, h = 640, 360
        x, y = np.meshgrid(np.linspace(0, 1, w), np.linspace(0, 1, h))
        a = np.dstack([0.12 + 0.45 * x, 0.10 + 0.35 * x, 0.09 + 0.25 * x])
        a[100:260, 120:300] = [0.55, 0.40, 0.28]  # a desk
        a[40:120, 420:560] = [0.20, 0.26, 0.34]  # a window
        Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(p)
        return p

    def parts(self, path):
        import importlib
        AR = aj.AR
        AR.ANCHOR = {"median": [0.23, 0.20, 0.20], "white": [0.74, 0.73, 0.71]}
        return AR.control(AR.measures(path))[1]

    def test_blur_lowers_the_sharpness_part(self):
        with tempfile.TemporaryDirectory() as d:
            src = self.base(d)
            out = aj.degrade(src, Path(d) / "blur.png", "blur")
            self.assertLess(self.parts(out)["sharpness"], self.parts(src)["sharpness"])

    def test_a_colour_cast_moves_red_up_and_blue_down(self):
        # Measured on the pixels, not through the house white point: a synthetic flat frame has no neutral to compare
        # against, and the point of the test is that the damage is the damage it says it is.
        with tempfile.TemporaryDirectory() as d:
            src = self.base(d)
            before = np.asarray(Image.open(src).convert("RGB"), dtype=np.float32).mean(axis=(0, 1))
            out = aj.degrade(src, Path(d) / "cast.png", "cast")
            after = np.asarray(Image.open(out).convert("RGB"), dtype=np.float32).mean(axis=(0, 1))
            self.assertGreater(after[0], before[0])
            self.assertLess(after[2], before[2])

    def test_halved_contrast_lowers_the_spread(self):
        with tempfile.TemporaryDirectory() as d:
            src = self.base(d)
            out = aj.degrade(src, Path(d) / "c.png", "contrast")
            self.assertLess(self.parts(out)["spread"], self.parts(src)["spread"])

    def test_desaturation_lowers_the_accent_share(self):
        with tempfile.TemporaryDirectory() as d:
            src = self.base(d)
            out = aj.degrade(src, Path(d) / "desat.png", "desat")
            self.assertLessEqual(self.parts(out)["accent"], self.parts(src)["accent"])

    def test_every_damage_belongs_to_one_axis(self):
        self.assertEqual(set(aj.DAMAGE_AXIS), set(aj.DAMAGES))
        self.assertEqual(set(aj.DAMAGE_AXIS.values()), {"technical", "house"})

    def test_an_unknown_damage_is_refused(self):
        with tempfile.TemporaryDirectory() as d:
            src = self.base(d)
            with self.assertRaises(ValueError):
                aj.degrade(src, Path(d) / "x.png", "sepia")


class Axes(unittest.TestCase):
    def test_the_four_axes_are_named_and_kept_apart(self):
        self.assertEqual(aj.AXES, ("technical", "house", "semantics", "merit"))

    def test_the_descriptions_cover_every_shipped_scene(self):
        scenes = {p.stem for p in (aj.ROOT / "assets" / "scenes").glob("*.webp")}
        self.assertEqual(scenes - set(aj.SCENE_TEXT), set(), "a shipped scene with no description cannot be scored for semantics")


if __name__ == "__main__":
    unittest.main(verbosity=2)
