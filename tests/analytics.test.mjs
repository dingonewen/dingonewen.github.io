import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../functions/api/analytics.js', import.meta.url), 'utf8');
const { onRequest } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const url = 'https://portfolio.example/api/analytics';
const writes = [];
const env = { ANALYTICS: { writeDataPoint: value => writes.push(value) } };
function request(body, headers = {}) {
  return new Request(url, { method: 'POST', headers: { 'Content-Type': 'text/plain', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
}

test('records only the allowed event and public label', async () => {
  writes.length = 0;
  const response = await onRequest({ request: request({ event: 'project_github', target: 'Sail' }), env });
  assert.equal(response.status, 204);
  assert.deepEqual(writes, [{ indexes: ['project_github'], blobs: ['project_github', 'Sail'] }]);
});

test('rejects extra fields, unknown events and unapproved labels', async () => {
  writes.length = 0;
  for (const body of [
    { event: 'contact_click', target: 'email', email: 'private@example.com' },
    { event: 'project_click', target: 'private value' },
    { event: '__proto__', target: 'anything' },
    { event: 'resume_download', target: 'FDE' },
  ]) assert.equal((await onRequest({ request: request(body), env })).status, 400);
  assert.equal(writes.length, 0);
});

test('rejects cross-origin, malformed, oversized and non-POST requests', async () => {
  assert.equal((await onRequest({ request: request({ event: 'resume_open', target: 'printer' }, { Origin: 'https://other.example' }), env })).status, 403);
  assert.equal((await onRequest({ request: request('{'), env })).status, 400);
  assert.equal((await onRequest({ request: request('x'.repeat(513)), env })).status, 400);
  assert.equal((await onRequest({ request: new Request(url), env })).status, 405);
});

test('returns an error without exposing analytics when binding is absent', async () => {
  const response = await onRequest({ request: request({ event: 'resume_download', target: 'GTM' }), env: {} });
  assert.equal(response.status, 503);
  assert.equal(await response.text(), '');
  const broken = { ANALYTICS: { writeDataPoint: () => { throw new Error('private detail'); } } };
  const failure = await onRequest({ request: request({ event: 'resume_open', target: 'printer' }), env: broken });
  assert.equal(failure.status, 503);
  assert.equal(await failure.text(), '');
});

test('client records project and resume interactions without blocking navigation', async () => {
  const client = await readFile(new URL('../assets/js/analytics.js', import.meta.url), 'utf8');
  const listeners = {}, sent = [];
  const context = {
    document: { currentScript: { dataset: { endpoint: '/api/analytics' } }, addEventListener: (name, fn) => { listeners[name] = fn; } },
    window: { location: { href: 'https://portfolio.example/' } },
    navigator: { sendBeacon: (endpoint, body) => { sent.push({ endpoint, body }); return true; } },
    Blob, URL, Set,
  };
  vm.runInNewContext(client, context);
  const project = { dataset: { analyticsProject: 'Sail' } };
  const link = { href: 'https://github.com/dingonewen/sail', dataset: {}, closest: () => project, classList: { contains: () => false } };
  listeners.click({ type: 'click', target: { closest: () => link } });
  const resume = { dataset: { analyticsResume: 'GTM' } };
  listeners.click({ type: 'click', target: { closest: () => resume } });
  assert.deepEqual(await Promise.all(sent.map(async x => JSON.parse(await x.body.text()))), [
    { event: 'project_click', target: 'Sail' },
    { event: 'project_github', target: 'Sail' },
    { event: 'resume_download', target: 'GTM' },
  ]);
  assert.ok(sent.every(x => x.endpoint === '/api/analytics'));
});

test('client honors Global Privacy Control and tolerates delivery failure', async () => {
  const client = await readFile(new URL('../assets/js/analytics.js', import.meta.url), 'utf8');
  const context = {
    document: { currentScript: null, addEventListener: () => {} },
    window: {}, navigator: { globalPrivacyControl: true, sendBeacon: () => { throw new Error('must not send'); } },
    Blob, URL, Set,
  };
  vm.runInNewContext(client, context);
  assert.doesNotThrow(() => context.window.trackEvent('resume_open', 'printer'));
  context.navigator.globalPrivacyControl = false;
  assert.doesNotThrow(() => context.window.trackEvent('resume_open', 'printer'));
});
