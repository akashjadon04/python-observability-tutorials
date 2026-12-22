import unittest

from latency_metrics import run_demo as metrics_demo
from trace_jobs import run_demo as trace_demo


class ExampleTests(unittest.TestCase):
    def test_trace_parent(self):
        self.assertEqual(trace_demo(), "report ready")

    def test_histogram(self):
        count, total = metrics_demo()
        self.assertEqual(count, 3)
        self.assertAlmostEqual(total, 0.73)


if __name__ == "__main__":
    unittest.main()
