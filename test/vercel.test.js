import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { test } from 'node:test';

const url = process.env.TEST_DATABASE_URL;

test('Vercel: the API answers at its original address', { skip: !url && 'Set TEST_DATABASE_URL to run this' }, async () => {
  Object.assign(process.env, { DATABASE_URL: url, VERCEL: '1', VERCEL_PROJECT_PRODUCTION_URL: 'roz.test' });
  const { default: handler } = await import('../api/index.js');
  const server = createServer(handler).listen(0);
  await new Promise((r) => server.once('listening', r));
  const get = (path) => fetch(`http://127.0.0.1:${server.address().port}${path}`);
  try {
    assert.deepEqual(await (await get('/api/ready')).json(), { ok: true });
    assert.equal((await get('/api/today')).status, 401);
    assert.equal((await get('/api/none')).status, 404);
    assert.match(await (await get('/robots.txt')).text(), /https:\/\/roz\.test\/sitemap\.xml/);
    assert.equal((await (await get('/api/config')).json()).canReset, false, 'reset stays hidden without an email key');
  } finally { server.closeAllConnections(); server.close(); }
  setTimeout(() => process.exit(), 200).unref();
});

test('Vercel: pages fall back to the app, but files and the API do not', () => {
  const { rewrites } = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url)));
  const target = (path) => rewrites.find((r) => new RegExp(`^${r.source}$`).test(path))?.destination;
  for (const p of ['/', '/today', '/learn/python', '/question/python-variables']) assert.equal(target(p), '/index.html', p);
  for (const p of ['/api/today', '/api/questions/python-variables', '/robots.txt', '/sitemap.xml']) assert.equal(target(p), '/api', p);
  assert.equal(target('/missing.png'), undefined);
});
