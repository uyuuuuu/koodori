import test from 'node:test';
import assert from 'node:assert/strict';
import { createHandler } from '../packages/koodori/dev/edit-server.js';
import { withKoodori } from '../packages/koodori/next.js';

async function send(headers, body = '{"action":"undo"}', method = 'POST') {
  let status, content, calls = 0;
  const handler = createHandler(async () => { calls++; return { ok: true }; });
  await handler({ method, headers, async *[Symbol.asyncIterator]() { yield body; } }, { writeHead(code) { status = code; }, end(data) { content = JSON.parse(data); } });
  return { status, content, calls };
}
const local = { origin: 'http://127.0.0.1:4173', host: '127.0.0.1:50000', 'x-forwarded-host': '127.0.0.1:4173', 'content-type': 'application/json' };

test('only the page being developed can write', async () => {
  assert.deepEqual(await send(local), { status: 200, content: { ok: true }, calls: 1 });
  for (const [headers, status] of [
    [{ ...local, origin: 'https://evil.example' }, 403],
    [{ ...local, origin: undefined }, 403],
    [{ ...local, origin: 'http://localhost:9999' }, 403],
    [{ ...local, origin: 'https://evil.example', 'x-forwarded-host': 'evil.example' }, 403],
    [{ ...local, 'content-type': 'text/plain' }, 415],
  ]) { const result = await send(headers); assert.equal(result.status, status); assert.equal(result.calls, 0); }
  assert.equal((await send(local, '{bad')).status, 400);
  assert.equal((await send(local, '{"action":"read"}')).status, 400);
  assert.equal((await send(local, `"${'x'.repeat(9000)}"`)).status, 413);
  assert.equal((await send(local, '', 'GET')).status, 405);
});

test('a production build gets the original config', async () => {
  const config = { reactStrictMode: true };
  assert.equal(await withKoodori(config)('phase-production-build', {}), config);
});

test('development keeps the existing rewrites, rules and webpack settings', async () => {
  const config = await withKoodori({
    rewrites: async () => [{ source: '/a', destination: '/b' }],
    turbopack: { rules: { '*.svg': { loaders: ['svg'] } } },
    webpack: settings => ({ ...settings, own: true }),
  }, { sources: ['src', 'app'] })('phase-development-server', {});
  const rewrites = await config.rewrites();
  assert.equal(rewrites.beforeFiles[0].source, '/__koodori');
  assert.match(rewrites.beforeFiles[0].destination, /^http:\/\/127\.0\.0\.1:\d+\/$/);
  assert.deepEqual(rewrites.afterFiles, [{ source: '/a', destination: '/b' }]);
  assert.deepEqual(Object.keys(config.turbopack.rules), ['*.svg', './src/**/*.tsx', './src/**/*.jsx', './app/**/*.tsx', './app/**/*.jsx']);
  assert.equal(rewrites.beforeFiles[0].basePath, false);
  const webpack = config.webpack({ module: { rules: [] } }, {});
  assert.ok(webpack.own);
  assert.equal(webpack.module.rules[0].include.length, 2);
});

test('a Turbopack rule for the same files keeps its own loaders, and ours runs first', async () => {
  const rulesOf = async own => Object.values((await withKoodori({ turbopack: { rules: { './src/**/*.tsx': own } } })('phase-development-server', {})).turbopack.rules)[0];
  const names = loaders => loaders.map(item => item.loader ?? item);
  const whole = await rulesOf({ loaders: ['own'], as: '*.js' });
  assert.deepEqual([names(whole.loaders), whole.as], [['own', 'koodori/loader'], '*.js']);
  assert.deepEqual(names(await rulesOf(['own'])), ['own', 'koodori/loader']);
  assert.equal((await rulesOf([{ loaders: ['own'], as: '*.js' }])).length, 2);
});
