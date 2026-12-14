#!/usr/bin/env python3
"""Offline tests for the refinement campaign. No GPU, no model, no network.

    C:/Users/dquan/Projects/Republic/.venv/Scripts/python.exe -m unittest tools/gpu/test_art_refine.py -v

The ranker is the point: if it cannot separate a painting from a damaged copy of that same painting, its order over
new candidates means nothing. These tests hold it to its own claims.
"""

import importlib.util
import tempfile
import unittest
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("art_refine", HERE / "art_refine.py")
ar = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(ar)

ar.ANCHOR = {"median": [0.23, 0.20, 0.20], "white": [0.74, 0.73, 0.71]}


def painting(path, kind="room", size=(1024, 576)):
    """A frame with a light side, a dark side and furniture-like edges, so the measurements have something to see."""
    w, h = size
    x, y = np.meshgrid(np.linspace(0, 1, w), np.linspace(0, 1, h))
    base = 0.10 + 0.40 * x
    if kind == "room":
        a = np.dstack([base * 1.0, base * 0.82, base * 0.62])
        a[120:220, 300:700] = [0.55, 0.42, 0.30]  # a desk
        a[240:340, 420:560] = [0.28, 0.20, 0.14]  # a chair
    elif kind == "flat":
        a = np.dstack([np.full_like(x, 0.5), np.full_like(x, 0.5), np.full_like(x, 0.5)])
    else:
        raise ValueError(kind)
    Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(path)
    return path


class Measurement(unittest.TestCase):
    def test_rules_are_present_and_bounded(self):
        with tempfile.TemporaryDirectory() as d:
            s = ar.measures(painting(Path(d) / "a.png"))
            for key in ("accentShare", "depthFalloff", "leadThird", "focalTiles", "lightSkew", "paletteAgainstHouse"):
                self.assertIn(key, s)
            self.assertGreaterEqual(s["accentShare"], 0.0)
            self.assertLessEqual(s["accentShare"], 1.0)
            self.assertGreaterEqual(s["leadThird"], 0.0)
            self.assertLessEqual(s["leadThird"], 1.0)

    def test_a_flat_frame_earns_a_flat_contrast_part(self):
        with tempfile.TemporaryDirectory() as d:
            room = ar.parts(ar.measures(painting(Path(d) / "room.png")))
            flat = ar.parts(ar.measures(painting(Path(d) / "flat.png", "flat")))
            self.assertGreater(room["spread"], flat["spread"])


class Ranking(unittest.TestCase):
    def test_a_painting_outranks_every_damaged_copy_of_itself(self):
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            src = painting(d / "room.png")
            good = ar.control(ar.measures(src))[0]
            for how in ("blur", "cast", "contrast", "small"):
                bad = ar.control(ar.measures(ar.degrade(src, d / f"{how}.png", how)))[0]
                self.assertGreater(good, bad, f"{how} did not lower the control")

    def test_control_is_independent_of_any_model_score(self):
        # The control function takes measurements only: a reviewer score cannot move it.
        with tempfile.TemporaryDirectory() as d:
            s = ar.measures(painting(Path(d) / "a.png"))
            a = ar.control(dict(s))[0]
            s_with_review = dict(s)
            s_with_review["reviewScore"] = 0
            self.assertEqual(a, ar.control(s_with_review)[0])

    def test_parts_report_the_floors_stated_in_the_record(self):
        parts = ar.parts({"spread": 0.50, "clipped": 0.0, "paletteAgainstHouse": 0.0, "castAgainstHouse": 0.0,
                          "leadThird": 0.35, "depthFalloff": 0.20, "sharpness": ar.LAB.HOUSE_SHARPNESS_P05,
                          "accentShare": 0.0})
        self.assertAlmostEqual(parts["spread"], 1.0, places=3)
        self.assertAlmostEqual(parts["depth"], 1.0, places=3)
        self.assertAlmostEqual(parts["sharpness"], 1.0, places=3)
        self.assertAlmostEqual(parts["balance"], 1.0, places=3)


class Diversity(unittest.TestCase):
    def test_a_near_copy_reads_as_the_same_picture(self):
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            a = painting(d / "a.png")
            b = d / "b.png"
            Image.open(a).save(b)
            self.assertLess(ar.pair_mae(a, b), ar.VARIETY_FLOOR)

    def test_two_different_scenes_clear_the_floor(self):
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            a = painting(d / "a.png")
            b = painting(d / "b.png", "flat")
            self.assertGreaterEqual(ar.pair_mae(a, b), ar.VARIETY_FLOOR)


class Targets(unittest.TestCase):
    def test_the_campaign_targets_the_three_weakest_paintings(self):
        ids = [t["id"] for t in ar.TARGETS]
        self.assertEqual(ids, ["governor-office", "citizen-office", "legislative-office"])
        for t in ar.TARGETS:
            self.assertEqual(len(t["briefs"]), 3, "each target needs three different compositions")
            tags = {b["tag"] for b in t["briefs"]}
            self.assertEqual(len(tags), 3, "the three briefs must differ in framing")
            self.assertLessEqual(len(f"{t['briefs'][0]['text']}, {ar.STYLE}".split()), 60,
                                 "rule 15: the prompt must stay under 60 words")


if __name__ == "__main__":
    unittest.main(verbosity=2)
