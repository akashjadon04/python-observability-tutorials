// Pure decisions for a synthetic scheduler. No calendar or mail calls.
export function resolveTime(local, zone, offset) {
  if (typeof zone !== 'string' || !zone || typeof local !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(local))
    return { status: 'invalid' };
  if (typeof offset !== 'string' || !/^[+-]\d{2}:\d{2}$/.test(offset))
    return { status: 'needs-offset' };
  const instant = new Date(local + offset);
  if (!Number.isFinite(instant.getTime())) return { status: 'invalid' };
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
    }).formatToParts(instant);
    const v = Object.fromEntries(parts.map(p => [p.type, p.value]));
    const rendered = `${v.year}-${v.month}-${v.day}T${v.hour}:${v.minute}:${v.second}`;
    return rendered === local ? { status: 'resolved', utc: instant.toISOString() } : { status: 'invalid' };
  } catch { return { status: 'invalid' }; }
}

export function overlaps(start, end, otherStart, otherEnd) {
  const values = [start, end, otherStart, otherEnd].map(x => {
    if (typeof x !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(x))
      throw new RangeError('UTC instants required');
    return Date.parse(x);
  });
  const [a,b,c,d] = values;
  if (!values.every(Number.isFinite) || a >= b || c >= d) throw new RangeError('Invalid interval');
  return a < d && c < b;
}

export function nextAction({ revision, approvedRevision, availability, event, eventRevision }) {
  if (event === 'confirmed') {
    return approvedRevision != null && approvedRevision === revision && eventRevision === revision
      ? 'record-and-confirm' : 'review-existing-event';
  }
  if (event === 'unknown') return 'reconcile-event';
  if (event !== 'absent') return 'review-existing-event';
  if (approvedRevision !== revision || approvedRevision == null) return 'request-approval';
  if (availability !== 'free') return 'refresh-availability';
  return 'create-with-stable-id';
}
