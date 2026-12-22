import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import readline from 'node:readline';

const root = path.dirname(fileURLToPath(import.meta.url));
const bin = process.env.KNOLO_BIN || path.join(root, 'node_modules', '.bin');
const home = mkdtempSync(path.join(tmpdir(), 'knolo-booking-'));
const env = { ...process.env, HOME: home };
const at = (...parts) => path.join(home, ...parts);
const run = (tool, args) => {
  const p = spawnSync(path.join(bin, tool), args, { env, encoding: 'utf8', timeout: 60000 });
  if (p.error || p.status !== 0) throw new Error(`${tool} ${args[0]}: ${p.error || p.stderr || p.stdout}`);
  return p.stdout;
};

async function query(config) {
  const child = spawn(path.join(bin, 'knolo-mcp'), ['--config', config], { env, stdio: ['pipe', 'pipe', 'pipe'] });
  let stderr = '';
  child.stderr.on('data', chunk => { stderr += chunk; });
  const pending = new Map();
  const lines = readline.createInterface({ input: child.stdout });
  lines.on('line', line => {
    let message;
    try { message = JSON.parse(line); } catch { return; }
    const waiter = pending.get(message.id);
    if (waiter) { pending.delete(message.id); clearTimeout(waiter.timer); waiter.resolve(message); }
  });
  const call = (id, method, params) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`MCP ${method} timed out: ${stderr}`)); }, 30000);
    pending.set(id, { resolve, timer });
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  });
  try {
    const init = await call(1, 'initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'citation-pack-check', version: '1.0.0' } });
    assert.equal(init.result.protocolVersion, '2025-11-25');
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
    const search = await call(2, 'tools/call', { name: 'knolo_search', arguments: { query: 'source revision', imageIds: ['skills'] } });
    assert.notEqual(search.result.isError, true);
    const hit = search.result.structuredContent.hits[0];
    assert.equal(hit.imageId, 'skills');
    const receipt = search.result.structuredContent.receipts[0].receiptId;
    assert.match(receipt, /^qr_/);
    const get = await call(3, 'tools/call', { name: 'knolo_get', arguments: { imageId: hit.imageId, objectId: hit.objectId, stateRoot: hit.stateRoot } });
    assert.match(get.result.structuredContent.content, /source|citation|revision/i);
    const verify = await call(4, 'tools/call', { name: 'knolo_verify', arguments: { imageId: 'skills' } });
    assert.equal(verify.result.structuredContent.results[0].valid, true);
    assert.equal(verify.result.structuredContent.results[0].stateRoot, hit.stateRoot);
    const cases = [
      ['source revision', 'source-revision'],
      ['citation coverage', 'citation-coverage'],
      ['source precedence', 'source-precedence'],
      ['evidence abstention', 'evidence-abstention'],
    ];
    for (const [index, [query, source]] of cases.entries()) {
      const result = await call(10 + index, 'tools/call', {
        name: 'knolo_search', arguments: { query, imageIds: ['skills'] }
      });
      assert.notEqual(result.result.isError, true);
      assert.ok(result.result.structuredContent.hits.some(
        item => item.excerpt.includes('skills/' + source + '/SKILL.md')
      ), 'Missing expected source for ' + query);
    }
    const absent = await call(20, 'tools/call', {
      name: 'knolo_search', arguments: { query: 'zyxwvuqponmlkj', imageIds: ['skills'] }
    });
    assert.notEqual(absent.result.isError, true);
    assert.equal(absent.result.structuredContent.hits.length, 0);
    return receipt;
  } finally {
    child.stdin.end();
    child.kill();
    lines.close();
    for (const waiter of pending.values()) clearTimeout(waiter.timer);
  }
}

try {
  mkdirSync(at('managed'));
  mkdirSync(at('export'));
  mkdirSync(at('audit'));
  run('knolo-box', ['init', '--config', at('box.json'), '--skills', path.join(root, 'skills'), '--managed-skills', at('managed'), '--agent', 'publisher']);
  run('knolo-box', ['build', '--config', at('box.json')]);
  const exported = JSON.parse(run('knolo-box', ['export', '--config', at('box.json'), '--out', at('export'), '--license', 'Apache-2.0']));
  assert.equal(exported.ok, true);
  assert.deepEqual(exported.findings, []);
  copyFileSync(at('.knolo', 'box', 'policy.json'), at('export', 'policy.json'));
  const pin = exported.images[0];
  const image = at('export', 'skills.v5');
  const imageCheck = JSON.parse(run('knolo', ['verify', image]));
  assert.equal(imageCheck.verified, true);
  assert.equal(imageCheck.stateRoot, pin.stateRoot);
  run('knolo', ['mount', 'add', `sha256:${pin.sha256}`, '--path', image, '--policy', at('export', 'policy.json'), '--config', at('mcp.json'), '--id', 'skills', '--agent', 'receiver', '--audit-dir', at('audit')]);
  const receipt = await query(at('mcp.json'));
  const bundle = at('bundle.json');
  run('knolo', ['receipt', 'export', receipt, '--audit-dir', at('audit'), '--policy', at('export', 'policy.json'), '--out', bundle]);
  const verified = JSON.parse(run('knolo', ['receipt', 'verify', bundle, '--pack', image]));
  const citation = JSON.parse(run('knolo', ['receipt', 'cite', bundle, '--pack', image]));
  assert.equal(verified.ok, true);
  assert.equal(verified.byteSha256, pin.sha256);
  assert.equal(verified.stateRoot, pin.stateRoot);
  assert.equal(verified.integrity, 'record-and-replay');
  if (process.argv.includes('--write')) {
    const artifacts = path.join(root, 'artifacts');
    mkdirSync(artifacts, { recursive: true });
    for (const [source, name] of [[image, 'skills.v5'], [at('export', 'policy.json'), 'policy.json'], [bundle, 'receipt.json']]) copyFileSync(source, path.join(artifacts, name));
    writeFileSync(path.join(artifacts, 'verification.json'), JSON.stringify({ sha256: pin.sha256, stateRoot: pin.stateRoot, imageCheck, verified, citation }, null, 2) + '\n');
  }
  console.log(JSON.stringify({ imageVerified: imageCheck.verified, receiptVerified: verified.ok, sha256: pin.sha256, stateRoot: pin.stateRoot, citation }, null, 2));
} finally {
  rmSync(home, { recursive: true, force: true });
}
