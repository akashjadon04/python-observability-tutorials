# Queue recovery knowledge pack

A local-first Knolo knowledge image for agents deciding what to do after a
synthetic queue worker loses its lease or acknowledgement. It covers duplicate
deliveries, conflicting requests, unknown outcomes and bounded retries.

The guidance assumes an atomic durable store and, where available, an
authoritative downstream status lookup. A receipt verifies which pack was
used. It does not establish that the guidance is correct or that a real
external operation happened.

## Contents

- `skills/` contains four independently searchable skill documents.
- `examples/` contains pure decision examples and unit tests. These are not a
  queue implementation. A real host must implement atomic claims, durable
  storage, authorization and reconciliation.
- `artifacts/` contains the image, policy, portable receipt and recorded
  verification and citation output.

## Verify locally

Use Node.js 22 or newer. The binary image is stored as Base64 for portability. The test command restores it automatically. From this directory run

```sh
npm install --ignore-scripts
npm test
```

The tests exercise the decision examples, build a fresh image in a temporary
directory, mount it over the local MCP process, search and read a result,
verify the image, and export, verify and cite a receipt. They check four
expected search sources and a no-match query, then verify the included
artifacts. No hosted service or credentials are needed.

To check the included receipt directly after running the tests

```sh
./node_modules/.bin/knolo receipt verify artifacts/receipt.json --pack artifacts/skills.v5
./node_modules/.bin/knolo receipt cite artifacts/receipt.json --pack artifacts/skills.v5
```

To regenerate the artifacts run `npm run build`. This creates a new receipt,
so its citation digest can change. Review the new outputs before publishing.

## Included image pin

- SHA-256 `6bb784142fd3795dcd71c50e448f0e458bd21086e09215e447e148bad48af79b`
- State root `sha256-47a8a40c8dea445abe748ed9205aa24ae29452410278699ff7612a28dc2aa0f4`

The recorded command results are in `artifacts/verification.json`. The image
and receipt are licensed under Apache-2.0 along with the source.
