import http from 'node:http';
import { createSourceEditor } from './server.js';

const LOCAL = new Set(['localhost', '127.0.0.1', '[::1]']);
const running = globalThis[Symbol.for('koodori.edit-servers')] ??= new Map();

/** Next.js forwards the page's request here, so the page's own host arrives in x-forwarded-host. */
export function refuse({ method, headers }) {
  if (method !== 'POST') return [405, 'POST only.'];
  let origin;
  try { origin = new URL(headers.origin); } catch { return [403, 'Local same-origin requests only.']; }
  if (!LOCAL.has(origin.hostname) || origin.host !== (headers['x-forwarded-host'] ?? headers.host)) return [403, 'Local same-origin requests only.'];
  if (!headers['content-type']?.startsWith('application/json')) return [415, 'JSON required.'];
}

export function createHandler(edit) {
  return async (req, res) => {
    const reply = (status, body) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };
    const refused = refuse(req);
    if (refused) return reply(refused[0], { ok: false, message: refused[1] });
    let body = '';
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 8192) return reply(413, { ok: false, message: 'Request too large.' });
    }
    let data;
    try { data = JSON.parse(body); } catch { return reply(400, { ok: false, message: 'Invalid JSON.' }); }
    if (!data || !['apply', 'remove', 'undo'].includes(data.action)) return reply(400, { ok: false, message: 'Unknown action.' });
    const result = await edit(data);
    reply(result.ok ? 200 : 400, result);
  };
}

/** Next.js can read its config several times in one process. One server is enough. */
export function startEditServer({ root, sources }) {
  const key = JSON.stringify([root, sources]);
  if (!running.has(key)) running.set(key, new Promise((resolve, reject) => {
    const server = http.createServer(createHandler(createSourceEditor({ root, sources })));
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => { server.unref(); resolve(server.address().port); });
  }));
  return running.get(key);
}
