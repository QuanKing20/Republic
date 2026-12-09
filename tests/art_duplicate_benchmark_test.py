import runpy
from pathlib import Path
import unittest

BENCH = runpy.run_path(str(Path(__file__).resolve().parents[1] / "tools/qa/art-duplicate-benchmark.py"))


class ArtDuplicateBenchmarkTest(unittest.TestCase):
    def test_grouped_dataset(self):
        images, sources, splits = BENCH["corpus"](BENCH["ROOT"])
        groups = []
        for split, expected_count in (("calibration", 96), ("holdout", 192)):
            pairs = splits[split]
            self.assertEqual(len(pairs), expected_count)
            self.assertEqual(sum(label for _, _, _, label in pairs), expected_count // 2)
            groups.append({name.split("/")[0][:-1] for a, b, _, _ in pairs for name in (a, b)})
            for a, b, kind, label in pairs:
                self.assertIn(a, sources)
                self.assertIn(b, images)
                self.assertNotEqual(images[a][0], images[b][0])
                self.assertEqual(label, "/" in b)
                if kind == "same-identity-different-art":
                    self.assertEqual(a[:-1], b[:-1])
        self.assertTrue(groups[0].isdisjoint(groups[1]))

    def test_abstention_counts_as_missed_positive_in_recall(self):
        rows = [("p", "a", "test", True, 0.1), ("p", "b", "test", True, 0.5),
                ("p", "c", "test", False, 0.5), ("p", "d", "test", False, 0.9)]
        result = BENCH["metrics"](rows, 0.5, 0.1)
        self.assertEqual(result["precision"], 1)
        self.assertEqual(result["recall"], 0.5)
        self.assertEqual(result["abstention"], 0.5)
        self.assertEqual(result["fp"], 0)
        self.assertEqual(result["fn"], 0)

    def test_calibration_tie_uses_strictest_threshold(self):
        rows = [("p", "a", "test", True, 0.0), ("p", "b", "test", False, 1.0)]
        self.assertEqual(BENCH["calibrate"](rows, 0), 0)


if __name__ == "__main__":
    unittest.main()
