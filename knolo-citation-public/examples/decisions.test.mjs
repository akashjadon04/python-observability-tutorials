import test from 'node:test';
import assert from 'node:assert/strict';
import { selectSources, checkCitations } from './decisions.mjs';

const date = { effectiveOn: '2026-06-15', knownOn: '2026-06-15' };
const source = { id: 'policy', revision: 'v1', authority: 2, published: '2026-01-01',
  from: '2026-01-01', until: '2026-07-01', value: '30 days' };

test('effective interval is half-open and publication time is respected', () => {
  assert.equal(selectSources([source], date).status, 'supported');
  assert.equal(selectSources([source], { ...date, effectiveOn: '2026-07-01' }).status, 'missing');
  assert.equal(selectSources([{ ...source, published: '2026-07-01' }], date).status, 'missing');
  assert.equal(selectSources([{ ...source, published: '2026-07-01' }],
    { ...date, knownOn: '2026-07-02' }).status, 'supported');
});

test('authority outranks recency; equal authority disagreement remains visible', () => {
  const draft = { ...source, id: 'draft', authority: 1, published: '2026-06-01', value: '60 days' };
  assert.deepEqual(selectSources([draft, source], date).sources, [source]);
  const other = { ...draft, authority: 2 };
  assert.equal(selectSources([source, other], date).status, 'conflict');
  assert.deepEqual(selectSources([other, source], date), selectSources([source, other], date));
});

test('invalid dates, intervals and duplicate revisions fail explicitly', () => {
  assert.throws(() => selectSources([source], { ...date, effectiveOn: '2026-02-30' }), RangeError);
  assert.throws(() => selectSources([{ ...source, until: source.from }], date), RangeError);
  assert.throws(() => selectSources([source, source], date), TypeError);
});

test('citation pins exact revision and passage and separates review from location', () => {
  const passage = { sourceId: 'policy', revision: 'v1', id: 'p1', text: 'Returns last 30 days.' };
  const citation = { sourceId: 'policy', revision: 'v1', passageId: 'p1', quote: '30 days' };
  const claims = [
    { id: 'a', citation },
    { id: 'b', citation, supportReviewed: true },
    { id: 'c', citation: { ...citation, revision: 'v2' }, supportReviewed: true },
    { id: 'd', citation: { ...citation, quote: '' }, supportReviewed: true }
  ];
  assert.deepEqual(checkCitations(claims, [passage]).map(x => x.status),
    ['needs-support-review', 'reviewed', 'missing-citation', 'missing-citation']);
});
