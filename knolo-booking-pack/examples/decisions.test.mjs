import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveTime, overlaps, nextAction } from './decisions.mjs';

test('DST fold requires explicit offset and rejects nonexistent time', () => {
  const local = '2026-11-01T01:30:00', zone = 'America/New_York';
  assert.equal(resolveTime(local, zone).status, 'needs-offset');
  assert.equal(resolveTime(local, zone, '-04:00').utc, '2026-11-01T05:30:00.000Z');
  assert.equal(resolveTime(local, zone, '-05:00').utc, '2026-11-01T06:30:00.000Z');
  assert.equal(resolveTime('2026-03-08T02:30:00', zone, '-05:00').status, 'invalid');
  assert.equal(resolveTime(local, 'Unknown/Zone', '-05:00').status, 'invalid');
});

test('adjacent intervals do not overlap and invalid intervals fail', () => {
  const t = h => `2026-12-22T${h}:00:00Z`;
  assert.equal(overlaps(t('10'), t('11'), t('11'), t('12')), false);
  assert.equal(overlaps(t('10'), t('12'), t('11'), t('13')), true);
  assert.throws(() => overlaps(t('11'), t('10'), t('11'), t('12')), RangeError);
  assert.throws(() => overlaps('10:00', t('11'), t('11'), t('12')), RangeError);
});

test('approval and unknown event outcomes gate creation', () => {
  const base = { revision: 2, approvedRevision: 2, availability: 'free', event: 'absent' };
  assert.equal(nextAction(base), 'create-with-stable-id');
  assert.equal(nextAction({ ...base, approvedRevision: 1 }), 'request-approval');
  assert.equal(nextAction({ ...base, availability: 'busy' }), 'refresh-availability');
  assert.equal(nextAction({ ...base, event: 'unknown' }), 'reconcile-event');
  assert.equal(nextAction({ ...base, event: 'confirmed', eventRevision: 2 }), 'record-and-confirm');
  assert.equal(nextAction({ ...base, event: 'confirmed', eventRevision: 1 }), 'review-existing-event');
  assert.equal(nextAction({ ...base, event: 'confirmed', approvedRevision: null, eventRevision: 2 }), 'review-existing-event');
  assert.equal(nextAction({ ...base, event: 'unexpected' }), 'review-existing-event');
});
