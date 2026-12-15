#!/usr/bin/env python3
"""Tests for the fault detectors. No GPU, no model.

Each test builds a picture that has one fault and one that does not, and checks that the detector moves in the right
direction. A detector that cannot separate a synthetic fault from a synthetic clean frame has no business judging a
painting.
"""

import importlib.util
import unittest
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("art_faults", HERE / "art_faults.py")
AF = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(AF)


def painted(size=(320, 200), seed=3):
    """A frame with gradients, texture and edges: enough for every detector to have something to measure."""
    w, h = size
    rng = np.random.default_rng(seed)
    x, y = np.meshgrid(np.linspace(0, 1, w), np.linspace(0, 1, h))
    base = np.dstack([0.18 + 0.5 * x, 0.16 + 0.34 * x * (1 - 0.2 * y), 0.2 + 0.2 * (1 - y)])
    base += rng.normal(0, 0.012, base.shape)
    base[60:140, 40:150] = [0.62, 0.48, 0.3]
    base[70:78, 50:140] = [0.2, 0.15, 0.1]
    return Image.fromarray((np.clip(base, 0, 1) * 255).astype(np.uint8))


def save(im, tmp, name):
    p = Path(tmp) / name
    im.save(p)
    return p


class Detectors(unittest.TestCase):
    def test_a_painted_frame_is_clean_of_bars_and_blocks(self):
        with self.subTest():
            import tempfile
            with tempfile.TemporaryDirectory() as d:
                p = save(painted(), d, "clean.png")
                m = AF.measure(p)
                self.assertLess(m["letterbox"], 0.01)
                self.assertLess(m["upscaleNearest"], 0.2)
                self.assertLess(m["blockiness"], 1.5)

    def test_padding_the_frame_is_seen_as_letterbox(self):
        with __import__("tempfile").TemporaryDirectory() as d:
            im = painted()
            a = np.asarray(im).copy()
            a[:14, :] = 5
            a[-14:, :] = 5
            p = save(Image.fromarray(a), d, "bars.png")
            self.assertGreater(AF.measure(p)["letterbox"], AF.measure(save(im, d, "c.png"))["letterbox"])

    def test_nearest_neighbour_enlargement_is_seen(self):
        import tempfile
        with tempfile.TemporaryDirectory() as d:
            im = painted()
            small = im.resize((im.width // 3, im.height // 3), Image.NEAREST).resize(im.size, Image.NEAREST)
            d1 = AF.measure(save(small, d, "n.png"))
            d0 = AF.measure(save(im, d, "c.png"))
            self.assertGreater(d1["upscaleNearest"], d0["upscaleNearest"])

    def test_banding_is_seen(self):
        import tempfile
        with tempfile.TemporaryDirectory() as d:
            a = np.asarray(painted(), dtype=np.float32)
            y = a.mean(axis=2, keepdims=True)
            a = np.clip(a + (np.round(y / 14.0) * 14.0 - y), 0, 255).astype(np.uint8)
            self.assertGreater(AF.measure(save(Image.fromarray(a), d, "b.png"))["banding"],
                               AF.measure(save(painted(), d, "c.png"))["banding"])

    def test_noise_is_seen_only_where_the_paint_is_flat(self):
        import tempfile
        with tempfile.TemporaryDirectory() as d:
            a = np.asarray(painted(), dtype=np.float32)
            a = a + np.random.default_rng(5).normal(0, 16, a.shape)
            self.assertGreater(AF.measure(save(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), d, "n.png"))["noise"],
                               AF.measure(save(painted(), d, "c.png"))["noise"])

    def test_a_low_quality_jpeg_is_seen_as_blockiness(self):
        import tempfile
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "j.jpg"
            painted().save(p, quality=28, subsampling=2)
            self.assertGreater(AF.measure(p)["blockiness"], AF.measure(save(painted(), d, "c.png"))["blockiness"])

    def test_defocus_lowers_flatness(self):
        import tempfile
        from PIL import ImageFilter
        with tempfile.TemporaryDirectory() as d:
            p = save(painted().filter(ImageFilter.GaussianBlur(3.0)), d, "f.png")
            self.assertLess(AF.measure(p)["flatness"], AF.measure(save(painted(), d, "c.png"))["flatness"])

    def test_bloom_raises_the_washout_share(self):
        # Measured on the pixels: a bloom raises the share of bright area long before it clips to pure white, which is
        # exactly why clipping alone is not a detector for it.
        import tempfile
        with tempfile.TemporaryDirectory() as d:
            a = np.asarray(painted(), dtype=np.float32) / 255.0
            b = (1.0 - (1.0 - a) * 0.5) * 255
            p = save(Image.fromarray(np.clip(b, 0, 255).astype(np.uint8)), d, "bloom.png")
            self.assertGreater(AF.measure(p)["washout"], AF.measure(save(painted(), d, "c.png"))["washout"])


class Envelope(unittest.TestCase):
    def test_the_bound_is_an_upper_quantile_and_flatness_is_the_other_way(self):
        vals = {"noise": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], "flatness": [10, 20, 30, 40, 50]}
        b = AF.bounds(vals, q=0.9)
        self.assertGreaterEqual(b["noise"], 9)
        self.assertLessEqual(b["flatness"], 20)

    def test_a_breach_needs_to_pass_the_line_with_a_margin(self):
        b = {"noise": 1.0}
        self.assertEqual(AF.faults({"noise": 1.1}, b, margin=1.25), {}, "a hair over the line is not a fault")
        got = AF.faults({"noise": 1.5}, b, margin=1.25)
        self.assertIn("noise", got)
        self.assertEqual(got["noise"]["direction"], "high")

    def test_a_too_flat_frame_fails_the_flatness_bound_from_below(self):
        b = {"flatness": 0.02}
        got = AF.faults({"flatness": 0.004}, b, margin=1.25)
        self.assertEqual(got["flatness"]["direction"], "low")

    def test_every_detector_has_a_stated_direction(self):
        self.assertEqual(set(AF.DETECTORS) - set(AF.HIGHER_IS_WORSE), {"flatness"})


if __name__ == "__main__":
    unittest.main(verbosity=2)


class Halo(unittest.TestCase):
    """The oversharpening detector, on a fringe made by hand and on a clean edge."""

    def _img(self, arr):
        return Image.fromarray(np.stack([arr] * 3, -1))

    def test_a_bright_fringe_reads_above_a_clean_edge(self):
        a = np.zeros((64, 64), dtype=np.uint8)
        a[:, 32:] = 180
        clean = self._img(a)
        lined = a.copy()
        lined[:, 31] = 110
        lined[:, 32] = 235
        self.assertEqual(AF.halo(clean), 0.0)
        self.assertGreater(AF.halo(self._img(lined)), 0.0)

    def test_a_horizontal_fringe_is_seen_too(self):
        a = np.zeros((64, 64), dtype=np.uint8)
        a[32:, :] = 180
        lined = a.copy()
        lined[31, :] = 110
        lined[32, :] = 235
        self.assertGreater(AF.halo(self._img(lined)), 0.0)


class Oversharp(unittest.TestCase):
    """Sharpening itself, not the fringe it leaves: fine edge energy against coarse edge energy."""

    def _step(self):
        a = np.zeros((120, 160, 3), dtype=np.uint8)
        a[:, :80] = 40
        a[:, 80:] = 210
        a[30:70, 40:100] = 120
        return Image.fromarray(a)

    def _unsharp(self, im, k=1.8, sigma=2.0):
        # The same transform art_next.py uses to make its `oversharp` decoy.
        from PIL import ImageFilter
        arr = np.asarray(im, dtype=np.float32)
        blur = np.asarray(im.filter(ImageFilter.GaussianBlur(sigma)), dtype=np.float64).astype(np.float32)
        return Image.fromarray(np.clip(arr + k * (arr - blur), 0, 255).astype(np.uint8))

    def test_a_sharpened_edge_scores_above_the_same_edge_unsharpened(self):
        clean = self._step()
        self.assertGreater(AF.oversharp(self._unsharp(clean)), AF.oversharp(clean) * 1.2)

    def test_sharpening_a_painted_frame_is_seen(self):
        im = painted()
        self.assertGreater(AF.oversharp(self._unsharp(im)), AF.oversharp(im) * 1.5)

    def test_the_reading_is_deterministic_and_a_flat_frame_is_zero(self):
        im = self._step()
        self.assertEqual(AF.oversharp(im), AF.oversharp(im))
        self.assertEqual(AF.oversharp(Image.new("RGB", (64, 64), (128, 128, 128))), 0.0)

    def test_an_approved_painting_sits_below_a_sharpened_copy_of_itself(self):
        # The end-to-end case: a real house painting, and the same painting through the decoy transform.
        p = sorted((HERE.parent.parent / "assets" / "portraits").glob("*.webp"))
        if not p:
            self.skipTest("no approved paintings in this checkout")
        im = Image.open(p[0]).convert("RGB")
        self.assertGreater(AF.oversharp(self._unsharp(im)), AF.oversharp(im) * 1.5)
