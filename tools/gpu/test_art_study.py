#!/usr/bin/env python3
"""Offline tests for the reference-guidance and high-resolution study. No GPU, no model, no network.

    C:/Users/dquan/Projects/Republic/.venv/Scripts/python.exe -m unittest tools/gpu/test_art_study.py -v

Two claims are load bearing here and both are arithmetic, not taste: the band cut is what the player sees, and the
reviewer-agreement table is computed from rows whose truth was fixed before any model ran. Each is tested with a case
whose answer is known by construction.
"""

import importlib.util
import tempfile
import unittest
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("art_study", HERE / "art_study.py")
st = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(st)


class BandCut(unittest.TestCase):
    def test_a_tall_target_takes_the_right_edge_when_the_page_asks_for_it(self):
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            # Left half black, right half white. The band is 4:1 and the source is 1:1, so cover crops the width here.
            a = np.zeros((200, 800, 3), dtype=np.uint8)
            a[:, 400:] = 255
            src = d / "src.png"
            Image.fromarray(a).save(src)
            right = d / "right.png"
            st.band_slice(src, right, css=(100, 100), dpr=1, anchor="right")
            got = np.asarray(Image.open(right))
            self.assertEqual(got.shape[:2], (100, 100))
            self.assertGreater(got.mean(), 200, "the right edge was not the part kept")
            centre = d / "centre.png"
            st.band_slice(src, centre, css=(100, 100), dpr=1, anchor="centre")
            self.assertLess(np.asarray(Image.open(centre)).mean(), got.mean(), "a centred cut must show some of the dark side")

    def test_a_wide_band_keeps_the_whole_width_and_takes_the_middle_band_of_height(self):
        # A 16:9 painting in a 4.26:1 band: the browser keeps the full width and crops the height. So the anchor cannot
        # matter horizontally, and a test that expected it to would be testing the test.
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            a = np.zeros((200, 800, 3), dtype=np.uint8)
            a[:, :80] = 255  # a white stripe at the left edge, so a horizontal crop would remove it
            src = d / "src.png"
            Image.fromarray(a).save(src)
            out = d / "out.png"
            st.band_slice(src, out, css=(200, 47), dpr=1, anchor="right")
            got = np.asarray(Image.open(out))
            self.assertEqual(got.shape[:2], (47, 200))
            self.assertGreater(got[:, :20].mean(), 100, "the left edge was cropped although the band is wider than the source")

    def test_the_band_is_drawn_at_the_size_the_game_uses_times_the_pixel_ratio(self):
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            src = d / "src.png"
            Image.new("RGB", (1600, 900), (90, 90, 90)).save(src)
            out = d / "out.png"
            st.band_slice(src, out, css=st.BAND, dpr=2)
            self.assertEqual(Image.open(out).size, (st.BAND[0] * 2, st.BAND[1] * 2))

    def test_a_tall_source_is_cropped_vertically_and_not_squashed(self):
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            src = d / "src.png"
            a = np.zeros((1000, 1200, 3), dtype=np.uint8)
            a[:, :] = np.linspace(0, 255, 1000)[:, None, None]  # a vertical ramp: the middle band must be mid grey
            Image.fromarray(a.astype(np.uint8)).save(src)
            out = d / "out.png"
            st.band_slice(src, out, css=(1200, 282), dpr=1)
            got = np.asarray(Image.open(out))
            self.assertGreater(got.mean(), 90)
            self.assertLess(got.mean(), 165)


class Layout(unittest.TestCase):
    def test_a_picture_has_the_same_layout_as_itself(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "a.png"
            a = np.random.RandomState(1).randint(0, 255, (300, 300, 3), dtype=np.uint8)
            Image.fromarray(a).save(p)
            self.assertEqual(st.layout_sim(st.layout_of(p), st.layout_of(p)), 1.0)

    def test_two_different_arrangements_do_not_share_a_layout(self):
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            # One bright block on the left edge, one bright block in the top right: different furniture in a different
            # place, so the edges do not line up.
            a = np.zeros((240, 240, 3), dtype=np.uint8)
            a[60:180, 10:70] = 255
            b = np.zeros((240, 240, 3), dtype=np.uint8)
            b[12:52, 150:232] = 255
            pa, pb = d / "a.png", d / "b.png"
            Image.fromarray(a).save(pa)
            Image.fromarray(b).save(pb)
            self.assertLess(st.layout_sim(st.layout_of(pa), st.layout_of(pb)), 0.5)

    def test_the_layout_measure_is_a_correlation_so_it_can_be_read_against_a_baseline(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "a.png"
            Image.new("RGB", (240, 240), (60, 50, 40)).save(p)
            self.assertEqual(st.layout_sim(st.layout_of(p), st.layout_of(p)), 0.0,
                             "a flat frame has no edges to correlate, so it is reported as 0, not as 1")


class Palette(unittest.TestCase):
    def test_colour_statistics_move_to_the_reference(self):
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            src, ref, out = d / "s.png", d / "r.png", d / "o.png"
            rng = np.random.RandomState(3)
            Image.fromarray(rng.randint(30, 90, (120, 160, 3), dtype=np.uint8)).save(src)
            Image.fromarray(rng.randint(120, 200, (120, 160, 3), dtype=np.uint8)).save(ref)
            st.palette_transfer(src, ref, out)
            a = np.asarray(Image.open(out), dtype=np.float32)
            r = np.asarray(Image.open(ref), dtype=np.float32)
            for c in range(3):
                self.assertAlmostEqual(a[..., c].mean(), r[..., c].mean(), delta=2.0)
                self.assertAlmostEqual(a[..., c].std(), r[..., c].std(), delta=2.0)

    def test_the_arrangement_of_the_frame_survives_the_colour_move(self):
        # Content is invariant by construction: no pixel position is read from the reference. Measured as a check, not
        # assumed: the edge layout of the frame must stay close to itself.
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            src, ref, out = d / "s.png", d / "r.png", d / "o.png"
            a = np.zeros((120, 160, 3), dtype=np.uint8)
            a[30:90, 100:150] = 230  # a bright block on the right
            a[20:100, 10:30] = 40
            Image.fromarray(a).save(src)
            Image.fromarray(np.full((120, 160, 3), 128, np.uint8)).save(ref)
            before = st.layout_of(src)
            st.palette_transfer(src, ref, out)
            self.assertGreater(st.layout_sim(before, st.layout_of(out)), 0.6)


class Agreement(unittest.TestCase):
    def rows(self, reviewer):
        """One approved frame and two damaged copies. The reviewer answer is the only thing that changes."""
        def entry(kind, control, score):
            return {"reference": "r", "kind": kind, "control": control, "truth": kind == "approved",
                    "qwen3-vl:8b-instruct": {d: score for d in st.DIMS}}
        return [entry("approved", 0.90, reviewer[0]), entry("blur", 0.70, reviewer[1]),
                entry("cast", 0.88, reviewer[2])]

    def test_a_reviewer_that_orders_it_correctly_separates_every_case(self):
        out = st.score_agreement(self.rows([4, 2, 3]), ["qwen3-vl:8b-instruct"])
        self.assertEqual(out["qwen3-vl:8b-instruct"]["separated"], 2)
        self.assertEqual(out["qwen3-vl:8b-instruct"]["cases"], 2)
        self.assertGreater(out["qwen3-vl:8b-instruct"]["thinnestGap"], 0)

    def test_a_reviewer_that_orders_it_backwards_separates_nothing(self):
        out = st.score_agreement(self.rows([2, 4, 3]), ["qwen3-vl:8b-instruct"])
        self.assertEqual(out["qwen3-vl:8b-instruct"]["separated"], 0)
        self.assertLess(out["qwen3-vl:8b-instruct"]["meanGap"], 0)

    def test_the_control_is_scored_beside_the_reviewer_not_through_it(self):
        out = st.score_agreement(self.rows([2, 4, 3]), ["qwen3-vl:8b-instruct"])
        self.assertEqual(out["control"]["separated"], 2, "the control is built from the known truth and must hold")
        self.assertEqual(out["control"]["cases"], 2)

    def test_a_missing_review_is_not_counted_as_agreement(self):
        rows = self.rows([None, None, None])
        out = st.score_agreement(rows, ["qwen3-vl:8b-instruct"])
        self.assertEqual(out["qwen3-vl:8b-instruct"]["cases"], 0)
        self.assertIsNone(out["qwen3-vl:8b-instruct"]["meanGap"])


class Rank(unittest.TestCase):
    def test_spearman_on_a_perfect_order_and_its_reverse(self):
        self.assertEqual(st.spearman([1, 2, 3, 4], [10, 20, 30, 40]), 1.0)
        self.assertEqual(st.spearman([1, 2, 3, 4], [40, 30, 20, 10]), -1.0)

    def test_spearman_ignores_pairs_where_one_side_is_missing(self):
        self.assertEqual(st.spearman([1, 2, None, 4], [10, 20, 30, 40]), 1.0)
        self.assertIsNone(st.spearman([None, None, None], [1, 2, 3]))


class Weakness(unittest.TestCase):
    def test_each_fault_gets_its_own_name_so_the_repair_can_differ(self):
        self.assertEqual(st.weak({"review": {"semantic": 2, "craft": 5, "composition": 4, "hierarchy": 4, "anatomy": 5}}), "semantic")
        self.assertEqual(st.weak({"review": {"semantic": 5, "craft": 1, "composition": 4, "hierarchy": 4, "anatomy": 5}}), "craft")
        self.assertEqual(st.weak({"review": {"semantic": 5, "craft": 5, "composition": 1, "hierarchy": 4, "anatomy": 5}}), "composition")
        self.assertIsNone(st.weak({"review": {"semantic": 5, "craft": 5, "composition": 4, "hierarchy": 4, "anatomy": 5}}))

    def test_an_unreviewed_frame_is_not_called_good(self):
        self.assertEqual(st.weak({"review": {"error": "unparsable"}}), "unreviewed")
        self.assertEqual(st.weak({}), "unreviewed")

    def test_the_retry_budget_is_a_stated_number(self):
        self.assertEqual(st.MAX_RETRIES, 8)


class Prompt(unittest.TestCase):
    def test_a_one_word_prompt_is_refused_before_it_reaches_the_model(self):
        # The bug this guards: the brief tuple is (tag, light, seed, text) and a stage read index 1, so every frame in
        # two matrices was painted from the word "left".
        with self.assertRaises(ValueError):
            st.compose_prompt("left")
        with self.assertRaises(ValueError):
            st.compose_prompt("")

    def test_the_brief_is_first_and_the_style_line_follows_inside_the_window(self):
        p = st.compose_prompt("a small district office with a desk under a sash window")
        self.assertTrue(p.startswith("a small district office"), p[:40])
        self.assertLessEqual(len(p.split()), 60)
        self.assertIn("editorial oil painting", p)


class Scenes(unittest.TestCase):
    def test_four_weakest_scenes_with_four_different_framings_each(self):
        self.assertEqual([s["id"] for s in st.SCENES],
                         ["governor-office", "citizen-office", "legislative-office", "president-office"])
        for s in st.SCENES:
            self.assertEqual(len(s["briefs"]), 4, s["id"])
            self.assertEqual(len({b[0] for b in s["briefs"]}), 4, s["id"] + " framings are not distinct")
            self.assertEqual(len({b[2] for b in s["briefs"]}), 4, s["id"] + " seeds are not distinct")

    def test_every_prompt_stays_inside_the_clip_window(self):
        for s in st.SCENES:
            for tag, _light, _seed, text in s["briefs"]:
                prompt = f"{text}, {st.STYLE}"
                self.assertLessEqual(len(prompt.split()), 60, f"{s['id']}-{tag} would be truncated at 77 tokens")

    def test_the_sizes_are_the_sizes_the_study_claims(self):
        self.assertEqual((st.W, st.H), (1344, 768))
        self.assertEqual(st.BAND, (1200, 282))
        self.assertEqual(st.BAND_DPR, 2)


if __name__ == "__main__":
    unittest.main(verbosity=2)
