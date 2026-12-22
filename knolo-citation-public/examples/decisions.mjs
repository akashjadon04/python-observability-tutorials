// Synthetic reference decisions. Authority and claim support are supplied by
// the application; these functions cannot establish factual truth.
function day(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new RangeError('Expected an ISO calendar date');
  }
  const parsed = new Date(value + 'T00:00:00Z');
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw new RangeError('Invalid calendar date');
  }
  return value;
}

export function selectSources(sources, { effectiveOn, knownOn }) {
  day(effectiveOn);
  day(knownOn);
  const seen = new Set();
  for (const source of sources) {
    if (!source.id || !source.revision || !Number.isSafeInteger(source.authority)) {
      throw new TypeError('Source identity and integer authority are required');
    }
    const key = JSON.stringify([source.id, source.revision]);
    if (seen.has(key)) throw new TypeError('Duplicate source revision');
    seen.add(key);
    day(source.published);
    day(source.from);
    if (source.until != null && day(source.until) <= source.from) {
      throw new RangeError('Invalid effective interval');
    }
  }
  const eligible = sources.filter(s => s.published <= knownOn &&
    s.from <= effectiveOn && (s.until == null || effectiveOn < s.until));
  if (!eligible.length) return { status: 'missing', sources: [] };
  const authority = Math.max(...eligible.map(s => s.authority));
  const winners = eligible.filter(s => s.authority === authority)
    .sort((a, b) => a.id.localeCompare(b.id) || a.revision.localeCompare(b.revision));
  // Values are explicit, normalized assertions for the same question.
  const values = new Set(winners.map(s => s.value));
  return { status: values.size === 1 ? 'supported' : 'conflict', sources: winners };
}

export function checkCitations(claims, passages) {
  const index = new Map();
  for (const passage of passages) {
    const key = JSON.stringify([passage.sourceId, passage.revision, passage.id]);
    if (index.has(key)) throw new TypeError('Duplicate passage');
    index.set(key, passage.text);
  }
  return claims.map(claim => {
    const ref = claim.citation;
    const text = ref && index.get(JSON.stringify([ref.sourceId, ref.revision, ref.passageId]));
    const present = typeof text === 'string' && typeof ref.quote === 'string' &&
      ref.quote.trim().length > 0 && text.includes(ref.quote);
    // A matching quote checks location only. Support requires a separate review.
    return { id: claim.id, status: !present ? 'missing-citation' :
      claim.supportReviewed === true ? 'reviewed' : 'needs-support-review' };
  });
}
