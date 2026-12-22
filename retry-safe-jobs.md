# Make a Python job safe to retry with a SQLite ledger

An automation worker may receive the same message twice when it finishes a job but crashes before acknowledging delivery. Retrying a payment, export or notification without a stable identifier can duplicate the effect. This example makes a local ledger update atomic and repeatable using Python's standard library.

## Run the example

Keep `idempotent_jobs.py` and `test_idempotent_jobs.py` in the same directory. Run:

```sh
python3 idempotent_jobs.py
python3 -m unittest -v
```

The demo prints `First delivery: True` and `Retry: False`. The tests cover duplicate delivery, conflicting payloads, concurrent deliveries and invalid inputs.

## Store the effect and its key together

The ledger uses `job_id` as a primary key. A worker opens a transaction before checking the key. A new key inserts one row, while a repeated key returns without adding another. Reusing a key with a different amount raises an error so that a bad producer cannot silently overwrite the original operation.

```python
with sqlite3.connect(database, timeout=10) as connection:
    connection.execute("BEGIN IMMEDIATE")
    existing = connection.execute(
        "SELECT amount FROM completed WHERE job_id = ?", (job_id,)
    ).fetchone()
    if existing is not None:
        if existing[0] != amount:
            raise ValueError("Job ID reused with a different amount")
        return False
    connection.execute(
        "INSERT INTO completed(job_id, amount) VALUES (?, ?)", (job_id, amount)
    )
    return True
```

The context manager commits on success and rolls back on an exception. `BEGIN IMMEDIATE` serializes writers, which makes the check and insert safe for this small SQLite example. A busy database can still time out; the caller should retry with the same key and a bounded backoff.

## Know the boundary

This example makes the ledger row itself the business effect. A database transaction cannot atomically include an unrelated HTTP request or email send. For external effects, persist an outbox entry in the same transaction and use a downstream idempotency key where supported. A crash after sending but before recording delivery can still cause a duplicate when the destination lacks deduplication.

Use a stable key from the originating request, define its retention period, and monitor conflicting keys and retry exhaustion. For multiple hosts, use a shared transactional database and a uniqueness constraint rather than separate local SQLite files.

## Attribution

This tutorial and example were prepared with AI assistance. The accompanying tests were run locally.
