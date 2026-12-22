"""A local, transactional example of an idempotent job ledger."""

import sqlite3


def initialize(database):
    with sqlite3.connect(database) as connection:
        connection.execute(
            "CREATE TABLE IF NOT EXISTS completed "
            "(job_id TEXT PRIMARY KEY, amount INTEGER NOT NULL)"
        )


def apply_job(database, job_id, amount):
    if not job_id or not isinstance(amount, int) or isinstance(amount, bool):
        raise ValueError("A job ID and integer amount are required")
    with sqlite3.connect(database, timeout=10) as connection:
        connection.execute("BEGIN IMMEDIATE")
        existing = connection.execute(
            "SELECT amount FROM completed WHERE job_id = ?", (job_id,)
        ).fetchone()
        if existing is not None:
            if existing[0] != amount:
                raise ValueError("Job ID reused with a different amount")
            return False
        # In this example the ledger row is the business effect.
        connection.execute(
            "INSERT INTO completed(job_id, amount) VALUES (?, ?)", (job_id, amount)
        )
        return True


if __name__ == "__main__":
    import tempfile
    from pathlib import Path

    with tempfile.TemporaryDirectory() as directory:
        database = Path(directory) / "jobs.sqlite"
        initialize(database)
        print("First delivery:", apply_job(database, "job-17", 42))
        print("Retry:", apply_job(database, "job-17", 42))
