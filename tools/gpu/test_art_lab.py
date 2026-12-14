#!/usr/bin/env python3
"""Offline tests for the experimental artwork lane. No GPU, no model, no network.

    C:/Users/dquan/Projects/Republic/.venv/Scripts/python.exe -m unittest tools/gpu/test_art_lab.py -v

What is covered: the measuring code, the gate, the repair trigger and the report arithmetic. What is not
covered: SDXL rendering, which needs the card, and the reviewer, which needs Ollama.
"""

import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("art_lab", HERE / "art_lab.py")
lab = importlib.util.module_from_spec(spec)
spec.loader.exec_module(lab)

ANCHOR = {
    "median": [0.23, 0.20, 0.20],
    "white": [0.74, 0.73, 0.71],
    "note": "test anchor",
}


def picture(path, kind="rich", size=(512, 640)):
    """A deterministic frame. 'flat' is the shape the spread gate is meant to catch."""
    w, h = size
    x, y = np.meshgrid(np.linspace(0, 1, w), np.linspace(0, 1, h))
    if kind == "flat":
        a = np.full((h, w, 3), 0.5, dtype=np.float32)
    elif kind == "cast":
        a = np.dstack([0.60 + 0.2 * x, 0.40 + 0.2 * y, 0.30 + 0.1 * x]).astype(np.float32)
    else:
        a = np.dstack(
            [
                0.18 + 0.55 * x * (1 - y),
                0.14 + 0.40 * y,
                0.12 + 0.30 * x * y,
            ]
        ).astype(np.float32)
    rng = np.random.default_rng(7)
    a = np.clip(a + rng.normal(0, 0.06, a.shape), 0, 1)
    Image.fromarray((a * 255).astype(np.uint8)).save(path)
    return path


class Analyse(unittest.TestCase):
    def test_frames_are_measured_at_one_width(self):
        with tempfile.TemporaryDirectory() as d:
            small = picture(Path(d) / "small.png", size=(384, 480))
            large = picture(Path(d) / "large.png", size=(768, 960))
            a = lab.analyse(small, ANCHOR)
            b = lab.analyse(large, ANCHOR)
            # Both are resampled to the same width before measuring, so the comparison runs on one
            # scale. The values still differ: a frame drawn small and enlarged carries less fine detail
            # per pixel than one drawn large, and the metric says so.
            self.assertEqual(a["size"][0], 1024)
            self.assertEqual(b["size"][0], 1024)

    def test_a_blurred_frame_scores_below_the_same_frame_in_focus(self):
        with tempfile.TemporaryDirectory() as d:
            sharp = picture(Path(d) / "sharp.png")
            blurred = Path(d) / "blurred.png"
            Image.open(sharp).filter(ImageFilter.GaussianBlur(3)).save(blurred)
            self.assertGreater(
                lab.analyse(sharp, ANCHOR)["sharpness"],
                lab.analyse(blurred, ANCHOR)["sharpness"] * 2,
            )

    def test_scores_carry_the_house_comparison(self):
        with tempfile.TemporaryDirectory() as d:
            s = lab.analyse(picture(Path(d) / "a.png"), ANCHOR)
            for key in ("sharpness", "sharpnessVsHouse", "luminance", "spread", "clipped", "saturation", "thirds"):
                self.assertIn(key, s)
            self.assertIsInstance(s["thirds"], list)
            self.assertEqual(len(s["thirds"]), 3)
            self.assertAlmostEqual(sum(s["thirds"]), 1.0, places=2)
            self.assertIsNotNone(s["paletteAgainstHouse"])

    def test_without_an_anchor_the_comparison_is_absent_not_zero(self):
        with tempfile.TemporaryDirectory() as d:
            s = lab.analyse(picture(Path(d) / "a.png"), None)
            self.assertIsNone(s["castAgainstHouse"])
            self.assertIsNone(s["paletteAgainstHouse"])


class Gate(unittest.TestCase):
    def base(self, **over):
        s = {
            "clipped": 0.0,
            "saturation": 0.2,
            "luminance": 0.25,
            "spread": 0.4,
            "thirds": [0.3, 0.3, 0.4],
            "castAgainstHouse": 0.01,
            "paletteAgainstHouse": 0.1,
        }
        s.update(over)
        return s

    def test_a_clean_frame_clears_every_floor(self):
        self.assertEqual(lab.gate(self.base()), [])

    def test_each_floor_names_itself(self):
        self.assertIn("clipped", lab.gate(self.base(clipped=0.2)))
        self.assertIn("saturation", lab.gate(self.base(saturation=0.01)))
        self.assertIn("luminance", lab.gate(self.base(luminance=0.9)))
        self.assertIn("spread", lab.gate(self.base(spread=0.01)))
        self.assertIn("cast", lab.gate(self.base(castAgainstHouse=0.3)))
        self.assertIn("palette", lab.gate(self.base(paletteAgainstHouse=0.9)))
        self.assertIn("thirds", lab.gate(self.base(thirds=[0.1, 0.1, 0.1])))

    def test_sharpness_is_reported_and_not_gated(self):
        # The first run rejected five good frames on an absolute sharpness floor. It is information now.
        self.assertNotIn("sharpness", lab.FLOORS)
        self.assertEqual(lab.gate(self.base(sharpness=0.00001)), [])

    def test_a_flat_frame_is_caught_on_its_spread(self):
        with tempfile.TemporaryDirectory() as d:
            s = lab.analyse(picture(Path(d) / "flat.png", "flat"), ANCHOR)
            self.assertIn("spread", lab.gate(s))


class Repair(unittest.TestCase):
    def test_a_severe_review_triggers_a_repair(self):
        self.assertTrue(lab.needs_repair({"review": {"score": 2, "issues": []}}))
        self.assertTrue(lab.needs_repair({"review": {"score": 4, "issues": ["anatomy"]}}))
        self.assertTrue(lab.needs_repair({"review": {"score": 5, "issues": [], "second": {"score": 1}}}))
        self.assertFalse(lab.needs_repair({"review": {"score": 4, "issues": ["colour"]}}))
        self.assertFalse(lab.needs_repair({"review": {"score": 5, "issues": []}}))
        self.assertFalse(lab.needs_repair({}))


class Report(unittest.TestCase):
    def test_pairwise_and_outcomes_are_computed_from_the_files(self):
        with tempfile.TemporaryDirectory() as d:
            out = Path(d)
            picture(out / "a-a0.png", "rich")
            picture(out / "b-a0.png", "cast")
            rec = {
                "schema": lab.SCHEMA,
                "anchor": ANCHOR,
                "items": [
                    {"id": "a", "theme": "a", "file": "a-a0.png", "attempt": 0, "kept": True,
                     "decision": "keep", "scores": lab.analyse(out / "a-a0.png", ANCHOR)},
                    {"id": "b", "theme": "b", "file": "b-a0.png", "attempt": 1, "kept": True,
                     "decision": "keep", "scores": lab.analyse(out / "b-a0.png", ANCHOR),
                     "review": {"score": 5, "issues": []}},
                ],
                "rejected": [{"id": "b", "theme": "b", "file": "b-a0.png", "attempt": 0, "decision": "superseded"}],
            }
            lab.record_path(out).write_text(json.dumps(rec), encoding="utf-8")
            lab.report(out)
            got = json.loads(lab.record_path(out).read_text(encoding="utf-8"))
            self.assertEqual(got["pairwise"]["pairs"], 1)
            self.assertGreater(got["pairwise"]["minMae"], 0.12)
            self.assertEqual(got["outcomes"]["kept"], 2)
            self.assertEqual(got["outcomes"]["repaired"], 1)
            self.assertEqual(got["outcomes"]["reviewed"], 1)
            self.assertIsNotNone(got["consistency"]["paletteDistanceMean"])


class Record(unittest.TestCase):
    def test_a_fresh_record_keeps_the_stated_thresholds(self):
        with tempfile.TemporaryDirectory() as d:
            rec = lab.load_record(Path(d))
            self.assertEqual(rec["schema"], lab.SCHEMA)
            self.assertEqual(rec["items"], [])
            self.assertIn("paletteAgainstHouse", rec["thresholds"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
