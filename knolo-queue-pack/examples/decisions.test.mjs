import test from 'node:test';
import assert from 'node:assert/strict';
import { deliveryDecision, outcomeDecision, retryDelay, mayComplete } from './decisions.mjs';

test('repeated delivery returns stored result without repeating work', () => {
  assert.equal(deliveryDecision({ digest: 'a', status: 'complete' }, { digest: 'a' }), 'return-stored');
  assert.equal(deliveryDecision({ digest: 'a', status: 'running' }, { digest: 'a' }), 'wait');
});
test('conflicting request is rejected', () => {
  assert.equal(deliveryDecision({ digest: 'a' }, { digest: 'b' }), 'conflict');
  assert.equal(deliveryDecision(null, { digest: 'a' }), 'start');
});
test('unknown or unsafe outcomes require review', () => {
  assert.equal(outcomeDecision({ outcome: 'unknown', safeToRepeat: true }), 'review');
  assert.equal(outcomeDecision({ outcome: 'failure', safeToRepeat: false }), 'review');
  assert.equal(outcomeDecision({ outcome: 'success' }), 'record-success');
  assert.equal(outcomeDecision({ outcome: 'failure', safeToRepeat: true }), 'retry-same-id');
});
test('backoff is capped and stops at the attempt limit', () => {
  const settings = { maxAttempts: 4, baseMs: 100, capMs: 250, jitter: 0.5 };
  assert.equal(retryDelay({ ...settings, attempt: 0 }), 50);
  assert.equal(retryDelay({ ...settings, attempt: 3 }), 125);
  assert.equal(retryDelay({ ...settings, attempt: 4 }), null);
  assert.throws(() => retryDelay({ ...settings, attempt: -1 }), RangeError);
});
test('stale lease generation cannot complete a newer lease', () => {
  assert.equal(mayComplete({ generation: 8 }, 7), false);
  assert.equal(mayComplete({ generation: 8 }, 8), true);
});
