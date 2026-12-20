// Only fixed, public portfolio labels may reach Analytics Engine.
const PROJECTS = new Set([
  'PennCloud', 'NeuroProxy', 'Regatta', 'Sail', 'Vellum', 'MOSH Synapse',
  'Dingle', 'Branch Barber', "Ding's NeuroAtlas", 'Oystraz',
  'Genetic Data Explorer', 'Clinical Research', 'Microbiota Research',
]);
const TARGETS = {
  resume_open: new Set(['printer']),
  resume_download: new Set(['SDE', 'GTM', 'TPM']),
  project_click: PROJECTS,
  project_github: PROJECTS,
  project_demo: new Set(['NeuroProxy', 'MOSH Synapse', "Ding's NeuroAtlas", 'Oystraz', 'Genetic Data Explorer']),
  contact_click: new Set(['linkedin', 'email', 'phone']),
};
const MAX_BYTES = 512;
const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };

async function readLimitedBody(request) {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) { await reader.cancel(); return null; }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return new TextDecoder().decode(bytes);
}

async function recordEvent({ request, env }) {
  try {
    const origin = request.headers.get('Origin');
    if ((origin && origin !== new URL(request.url).origin) || request.headers.get('Sec-Fetch-Site') === 'cross-site') {
      return new Response(null, { status: 403, headers });
    }
    const type = (request.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
    if (type !== 'text/plain' && type !== 'application/json') return new Response(null, { status: 415, headers });
    const body = await readLimitedBody(request);
    if (body === null) return new Response(null, { status: 400, headers });
    const payload = JSON.parse(body);
    if (!payload || typeof payload !== 'object' || Array.isArray(payload) ||
        Object.keys(payload).length !== 2 || typeof payload.event !== 'string' || typeof payload.target !== 'string' ||
        !Object.prototype.hasOwnProperty.call(TARGETS, payload.event) || !TARGETS[payload.event].has(payload.target)) {
      return new Response(null, { status: 400, headers });
    }
    if (!env.ANALYTICS || typeof env.ANALYTICS.writeDataPoint !== 'function') return new Response(null, { status: 503, headers });
    try {
      env.ANALYTICS.writeDataPoint({ indexes: [payload.event], blobs: [payload.event, payload.target] });
    } catch (error) {
      return new Response(null, { status: 503, headers });
    }
    return new Response(null, { status: 204, headers });
  } catch (error) {
    // A malformed payload never returns diagnostic or personal data.
    return new Response(null, { status: 400, headers });
  }
}

export function onRequest(context) {
  if (context.request.method === 'POST') return recordEvent(context);
  return new Response(null, { status: 405, headers: { ...headers, Allow: 'POST' } });
}
