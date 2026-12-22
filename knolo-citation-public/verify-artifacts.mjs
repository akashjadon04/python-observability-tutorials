import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const bin = process.env.KNOLO_BIN || path.join(root, 'node_modules', '.bin');
const artifact = name => path.join(root, 'artifacts', name);
function check(args) {
  const result = spawnSync(path.join(bin, 'knolo'), args, { encoding: 'utf8', timeout: 60000 });
  if (result.error || result.status !== 0) throw new Error(result.error || result.stderr || result.stdout);
  return JSON.parse(result.stdout);
}
const expected = JSON.parse(readFileSync(artifact('verification.json'), 'utf8'));
const image = check(['verify', artifact('skills.v5')]);
const receipt = check(['receipt', 'verify', artifact('receipt.json'), '--pack', artifact('skills.v5')]);
const citation = check(['receipt', 'cite', artifact('receipt.json'), '--pack', artifact('skills.v5')]);
assert.equal(image.verified, true);
assert.equal(receipt.ok, true);
assert.equal(receipt.byteSha256, expected.sha256);
assert.equal(receipt.stateRoot, expected.stateRoot);
assert.deepEqual(citation, expected.citation);
console.log('Included image, receipt and citation verified.');
