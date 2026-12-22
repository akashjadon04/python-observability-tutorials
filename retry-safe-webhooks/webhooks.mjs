import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';

export function createWebhookService(databasePath) {
  const db = new DatabaseSync(databasePath);
  db.exec(`PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS inbox (
      key TEXT PRIMARY KEY, digest TEXT NOT NULL, body TEXT NOT NULL,
      received_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`);
  const insert = db.prepare('INSERT OR IGNORE INTO inbox (key, digest, body) VALUES (?, ?, ?)');
  const lookup = db.prepare('SELECT digest FROM inbox WHERE key = ?');
  const server = createServer(async (req, res) => {
    const reply = (status, data) => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(data));
    };
    if (req.method !== 'POST' || req.url !== '/webhooks') return reply(404, { error: 'Not found' });
    const key = req.headers['idempotency-key'];
    if (typeof key !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(key))
      return reply(400, { error: 'A valid Idempotency-Key is required' });
    const chunks = [];
    let size = 0;
    try {
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 16384) return reply(413, { error: 'Payload too large' });
        chunks.push(chunk);
      }
      const body = Buffer.concat(chunks).toString('utf8');
      const parsed = JSON.parse(body);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
        return reply(400, { error: 'Expected a JSON object' });
      const digest = createHash('sha256').update(body).digest('hex');
      const inserted = insert.run(key, digest, body).changes === 1;
      if (!inserted && lookup.get(key).digest !== digest)
        return reply(409, { error: 'Key already used for a different payload' });
      return reply(inserted ? 202 : 200, { key, duplicate: !inserted });
    } catch (error) {
      if (error instanceof SyntaxError) return reply(400, { error: 'Invalid JSON' });
      return reply(500, { error: 'Could not store event' });
    }
  });
  return { server, close: () => new Promise((resolve, reject) =>
    server.close(error => { db.close(); error ? reject(error) : resolve(); })) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const service = createWebhookService(process.env.INBOX_DB || 'inbox.sqlite');
  service.server.listen(3000, '127.0.0.1', () => console.log('Listening at http://127.0.0.1:3000/webhooks'));
  process.on('SIGINT', async () => { await service.close(); });
}
