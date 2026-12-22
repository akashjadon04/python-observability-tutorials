# Source revision and citation knowledge pack

An Apache-2.0, local-first Knolo pack for retrieval assistants. Four skills
cover source revisions, authority conflicts, citation coverage and abstention.
The synthetic reference code demonstrates effective-date and publication-date
filtering, explicit conflicts and exact citation locations.

The examples assume normalized assertions and application-supplied authority
and support review. They do not infer whether a passage logically entails a
claim. A Knolo receipt checks integrity of retrieval, not factual truth.

## Verify

Use Node.js 22 or newer. Run:

```sh
npm ci --ignore-scripts
npm test
```

Tests exercise the decisions, build and mount an image, query it through local
MCP, and export, verify and cite a receipt. They also verify the included
pinned image and receipt. The image is stored as Base64 and restored before
testing. See `artifacts/verification.json` for recorded output.

## Included pin

- SHA-256 `b64de86baf1eb9d95a15dd071dc6b4cee4bf91fd6c251174389feecaebccbf38`
- State root `sha256-a5ae9204bccb8c8d7b3ffa8f067c45dec59a4f1b87b2c007f9a6cf5596c11a8a`

## License

All original source, examples, skills and generated artifacts are provided
under Apache-2.0. The examples are synthetic.
