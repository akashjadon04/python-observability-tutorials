import concurrent.futures
import sqlite3
import tempfile
import unittest
from pathlib import Path

from idempotent_jobs import apply_job, initialize


class JobTests(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.database = Path(self.directory.name) / "jobs.sqlite"
        initialize(self.database)

    def tearDown(self):
        self.directory.cleanup()

    def test_retry_does_not_repeat_effect(self):
        self.assertTrue(apply_job(self.database, "one", 42))
        self.assertFalse(apply_job(self.database, "one", 42))
        with sqlite3.connect(self.database) as connection:
            self.assertEqual(connection.execute("SELECT SUM(amount) FROM completed").fetchone()[0], 42)

    def test_conflicting_payload_is_rejected(self):
        apply_job(self.database, "one", 42)
        with self.assertRaises(ValueError):
            apply_job(self.database, "one", 43)

    def test_concurrent_deliveries(self):
        with concurrent.futures.ThreadPoolExecutor(max_workers=6) as executor:
            results = list(executor.map(lambda _: apply_job(self.database, "one", 42), range(12)))
        self.assertEqual(sum(results), 1)

    def test_invalid_input(self):
        with self.assertRaises(ValueError):
            apply_job(self.database, "", 42)
        with self.assertRaises(ValueError):
            apply_job(self.database, "one", True)


if __name__ == "__main__":
    unittest.main()
