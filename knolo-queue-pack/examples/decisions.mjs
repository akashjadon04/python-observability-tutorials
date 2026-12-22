// Pure examples for the synthetic queue described in the pack.
// Persistence, atomic claims and downstream reconciliation belong to the host.
export function deliveryDecision(stored, incoming) {
  if (!stored) return 'start';
  if (stored.digest !== incoming.digest) return 'conflict';
  return stored.status === 'complete' ? 'return-stored' : 'wait';
}

export function outcomeDecision({ outcome, safeToRepeat }) {
  if (outcome === 'success') return 'record-success';
  if (outcome === 'failure' && safeToRepeat) return 'retry-same-id';
  return 'review';
}

export function retryDelay({ attempt, maxAttempts, baseMs, capMs, jitter }) {
  if (!Number.isInteger(attempt) || attempt < 0 ||
      !Number.isInteger(maxAttempts) || maxAttempts < 1 ||
      !Number.isFinite(baseMs) || baseMs <= 0 ||
      !Number.isFinite(capMs) || capMs <= 0 ||
      !Number.isFinite(jitter) || jitter < 0 || jitter > 1) {
    throw new RangeError('Invalid retry settings');
  }
  if (attempt >= maxAttempts) return null;
  return Math.floor(Math.min(capMs, baseMs * 2 ** attempt) * jitter);
}

export function mayComplete(lease, generation) {
  return lease.generation === generation;
}
