import unittest
from offline_advisories import status


def check(version, events, package="torch"):
    return status({"package":{"name":package}, "ranges":[{"type":"ECOSYSTEM","events":events}]},
                  version, "PyPI")


class MatchTests(unittest.TestCase):
    def test_upstream_and_fixed(self):
        ranges = [{"introduced":"0"},{"fixed":"2.13.0"}]
        self.assertEqual(check("2.7.1+cu128", ranges), "range")
        self.assertIsNone(check("2.13.0+cu130", ranges))

    def test_inclusive_ambiguous_bounds(self):
        events = [{"introduced":"0"},{"last_affected":"2.5.0-NA"},{"last_affected":"2.7.1-NA"}]
        self.assertEqual(check("2.7.1+cu128", events), "review")
        self.assertIsNone(check("2.13.0", events))
        self.assertEqual(check("2.13.0", events, "other"), "review")

    def test_disjoint_ranges(self):
        events = [{"introduced":"1"},{"fixed":"2"},{"introduced":"3"},{"last_affected":"4"}]
        self.assertIsNone(check("2.5", events))
        self.assertEqual(check("4", events), "range")
        self.assertIsNone(check("5", events))


if __name__ == "__main__":
    unittest.main()
