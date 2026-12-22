import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createWebhookService } from './webhooks.mjs';

async function start(path) {
  const service = createWebhookService(path);
  await new Promise(resolve => service.server.listen(0, '127.0.0.1', resolve));
  const url = 'http://127.0.0.1:' + service.server.address().port + '/webhooks';
  return { ...service, post: (key, body) => fetch(url, {
    method: 'POST', headers: { 'content-type': 'application/json', ...(key ? { 'idempotency-key': key } : {}) },
    body
  }) };
}

test('retries, conflicts, validation and persistence', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'webhook-demo-'));
  let service = await start(join(dir, 'inbox.sqlite'));
  try {
    const body = '{"event":"order.created"}';
    const responses = await Promise.all(Array.from({length: 8}, () => service.post('event-1', body)));
    assert.equal(responses.filter(r => r.status === 202).length, 1);
    assert.equal(responses.filter(r => r.status === 200).length, 7);
    assert.equal((await service.post('event-1', '{"event":"other"}')).status, 409);
    assert.equal((await service.post('', body)).status, 400);
    assert.equal((await service.post('bad-json', '{')).status, 400);
    await service.close();
    service = await start(join(dir, 'inbox.sqlite'));
    assert.equal((await service.post('event-1', body)).status, 200);
  } finally {
    await service.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
