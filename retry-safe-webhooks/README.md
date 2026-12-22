# Designing retry-safe webhook APIs for automation workflows

A webhook sender often sees less than the receiver does. Imagine that a workflow posts an order event, the receiver stores it, and the connection drops before the response reaches the sender. The sender cannot tell whether the event was accepted. Retrying is the sensible choice, but creating a second job for the same event can duplicate downstream work.

This example builds a small HTTP receiver with a durable inbox. It accepts a caller-provided event key, stores the first payload under that key, and recognizes retries. It also rejects accidental reuse of a key for a different payload. The companion test sends concurrent requests and opens the database again to check that the result survives a restart.

## Define the contract first

The sender supplies an `Idempotency-Key` header that identifies one event. Generate it once when the event is created and reuse it on every delivery attempt. A new event gets a new key, even when its payload happens to match an earlier event.

The receiver returns 202 when it stores a new event, 200 when it sees the same key and payload again, and 409 when the key refers to different content. A malformed request gets 400. The sender can retry a timeout or a transient server failure with the same key. It should surface a 409 for investigation because retrying unchanged cannot resolve the conflict.

These status codes are choices for this example. Document your own contract alongside the API and make it clear how long keys remain valid.

## Run the example

Use Node.js 24 or later. The example uses built-in HTTP, hashing and SQLite modules, so no package installation is required. From this directory, run:

```sh
node --test webhooks.test.mjs
node webhooks.mjs
```

The server listens on the loopback interface at port 3000. In another terminal, send an event twice.

```sh
curl -i http://127.0.0.1:3000/webhooks \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: order-1042-created' \
  -d '{"event":"order.created","order":1042}'
```

The first request returns 202 and the second returns 200. Change the body while keeping the key and the receiver returns 409. Stop the server and start it again from the same directory. The default database file remains on disk, so the original request is still recognized.

## Store before acknowledging

The receiver creates an inbox table with the event key as its primary key. It calculates a SHA-256 digest of the exact request body and attempts an insert using `INSERT OR IGNORE`. The unique constraint decides which request wins if multiple deliveries arrive together. A separate read compares the stored digest when the insert was ignored.

That ordering matters. A check followed by an unconstrained insert can race when two requests arrive together. Here the database enforces uniqueness. A successful response is sent only after the insert completes, so a lost response can safely be retried against the stored row.

The digest covers the original bytes as decoded as UTF-8. Changing whitespace in JSON therefore changes the digest. That is intentional for this small example. If a provider reserializes JSON on each attempt, agree on a canonical representation or use a stable provider event identifier with an explicit conflict policy.

## Read the tests

The test starts the receiver on an available local port and sends eight requests with the same key. It expects one 202 response and seven 200 responses. It then verifies that a changed body is rejected, that missing keys and invalid JSON are rejected, and that the stored key is still recognized after reopening the database.

The test demonstrates the inbox contract. It does not prove that a downstream payment, notification or other external action runs exactly once. A worker can crash after performing an external action and before recording completion. Use the downstream system's own idempotency mechanism where available, and design recovery around that failure window.

## Add operational visibility

Record an event identifier, receipt time, processing state and attempt count. Track duplicate deliveries separately from new events so a retry storm does not look like a traffic increase. Avoid logging entire payloads when they contain customer data. Set retention deliberately, since deleting a key also ends the receiver's ability to recognize a later replay.

For a production deployment, authenticate the sender, verify the provider's documented signature scheme where applicable, enforce request limits at the edge, and use a database appropriate to the number of receiver instances. The demo binds to localhost and is not a public deployment configuration. A separate worker should claim inbox entries, record outcomes and retry failed work with bounded backoff. Alert on entries that cannot be processed.

## Review the failure cases

A timeout after storage is safe to retry with the original key. A different body under the same key needs investigation. A database outage should produce a failure response so the sender can retry later. If the sender invents a fresh key for every attempt, the receiver cannot recognize the duplicate. Make that behavior part of the integration tests on both sides.

The source and tests in this directory are an executable starting point for discussing delivery semantics with the people who own the sender and receiver.
