# Meeting approval knowledge pack

A local-first Knolo pack for an assistant coordinating a synthetic meeting.
Four searchable skills cover approval revisions, time-zone ambiguity,
calendar conflicts and uncertain event creation. The examples make pure
decisions and do not connect to a calendar or send mail.

The workflow requires a durable request ID, current owner approval and a
fresh availability check. A real implementation also needs provider-side
idempotency or reservations. An image receipt verifies the pack used, not
the truth of its guidance or the creation of a meeting.

## Verify

Use Node.js 22 or newer. From this directory run

```sh
npm ci --ignore-scripts
npm test
```

The test runs the decision examples, builds and mounts a fresh image, checks
search and read through the local MCP process, and exports, verifies and cites
a receipt. It also checks the included pinned image and receipt. The binary
image is stored as Base64 and restored during the test.

## Included pin

- SHA-256 `005a74f44e325d9c2d1e539b852e46f8625088a1f5266fffd9ece397dc794d84`
- State root `sha256-16189de4c34518f9b36e94d55b01fe2e83226cdc57751d8f9da5720f4a61e083`

Recorded verification and citation output is in `artifacts/verification.json`.
Use `npm run build` to regenerate the artifacts. A new receipt can have a
different digest. Review it before publishing.

## License

Source, skills and artifacts are Apache-2.0 licensed. All examples are synthetic.
