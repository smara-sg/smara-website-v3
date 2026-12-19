import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import deployedGate, { createWorkingFilterGate } from '../netlify/edge-functions/working-filters.js';

const password = 'test-only-password';
const salt = 'test-salt';
const gate = createWorkingFilterGate({ username: 'smara', salt, passwordHash: createHash('sha256').update(`smara-working-filters-v1:${salt}:${password}`).digest('hex') });
const authorization = 'Basic ' + Buffer.from(`smara:${password}`).toString('base64');
const run = (path, headers = {}, next = () => new Response('page')) => gate(new Request('https://smara.online' + path, { headers }), { next });

test('opening checkout overrides public previews and verifies each purchased video', async () => {
  let checkoutOpen = false;
  const salesGate = createWorkingFilterGate({ username: 'owner', salt: 'test', passwordHash: '00'.repeat(32) }, async (_request, slug) => slug === 'mountain-mandala', {
    hiddenFiltersPublic: true,
    checkoutEnabled: () => checkoutOpen,
  });
  const request = path => salesGate(new Request('https://smara.online' + path), { next: () => new Response('page') });
  assert.equal((await request('/hiddenpage/')).status, 200);
  checkoutOpen = true;
  for (const path of ['/hiddenpage/', '/hiddenpage/access.json', '/hiddenpage/camera/?filter=mountain-mandala', '/hiddenpage/media/rainforest-mandala.mp4', '/hiddenpage/media/waterfall-peace.mp4', '/images/ar-mandala-2g.mp4']) {
    assert.equal((await request(path)).status, 401, path);
  }
  assert.equal((await request('/images/ar-mandala-3b.mp4')).status, 200);
  assert.equal((await request('/hiddenpage/media/mountain-mandala.mp4')).status, 200);
  assert.equal((await request('/ar-experience/')).status, 200);
});

test('temporary public filter access includes gallery, camera, checks and raw video, but keeps games locked', async () => {
  for (const path of ['/hiddenpage/', '/hiddenpage/index.html', '/%68iddenpage/camera/index.html?filter=moonlit-mandala', '/hiddenpage/access.json', '/hiddenpage/media/waterfall-peace.mp4', '/hiddenpage/media/rainforest-mandala.mp4', '/images/ar-mandala-2g.mp4', '/images/ar-mandala-3b.mp4']) {
    const response = await deployedGate(new Request('https://smara.online' + path), { next: () => new Response('page') });
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get('WWW-Authenticate'), null);
    assert.match(response.headers.get('X-Robots-Tag'), /noindex/);
    assert.match(response.headers.get('Cache-Control'), /no-store/);
    if (path.endsWith('access.json')) assert.deepEqual(await response.json(), { authorized: true });
  }
  for (const path of ['/gameproduction/', '/gameproduction/access.json', '/gameproduction/explorer.html']) {
    const response = await deployedGate(new Request('https://smara.online' + path), { next: () => new Response('page') });
    assert.equal(response.status, 401, path);
  }
  const range = await deployedGate(new Request('https://smara.online/hiddenpage/media/rainforest-mandala.mp4', { headers: { Range: 'bytes=0-3' } }), { next: () => new Response('data', { status: 206, headers: { 'Content-Range': 'bytes 0-3/100' } }) });
  assert.equal(range.status, 206);
  assert.equal(range.headers.get('Content-Range'), 'bytes 0-3/100');
});

test('public pages, beach camera and collection posters stay public', async () => {
  for (const path of ['/ar-experience/', '/ar-camera/?filter=tropical-mandala', '/images/ar-mandala-2g.jpg']) assert.equal((await run(path)).status, 200);
});
test('private pages, camera, aliases and raw videos require authentication', async () => {
  for (const path of ['/hiddenpage/', '/hiddenpage/index.html', '/hiddenpage/camera/?filter=moonlit-mandala', '/hiddenpage/access.json', '/hiddenpage/media/moonlit-mandala.mp4', '/hiddenpage/media/rainforest-mandala.mp4', '/hiddenpage/media/mountain-mist.mp4', '/hiddenpage/media/waterfall-peace.mp4', '/hiddenpage/media/dancing-lights.mp4', '/hiddenpage/media/snow-cones.mp4', '/hiddenpage/media/sun-and-sea.mp4', '/hiddenpage/camera/?filter=mountain-mist', '/hiddenpage/camera/?filter=sun-and-sea', '/hiddenpage/media/beach-doorway.mp4', '/hiddenpage/camera/?filter=rainforest-mandala', '/hiddenpage/camera/?filter=beach-doorway', '/images/ar-mandala-2g.mp4', '/images/ar-mandala-3b.mp4', '/%68iddenpage/camera/index.html']) {
    const response = await run(path);
    assert.equal(response.status, 401, path);
    assert.match(response.headers.get('WWW-Authenticate'), /^Basic /);
    assert.match(response.headers.get('Cache-Control'), /no-store/);
  }
});
test('incorrect and malformed credentials cannot access private routes', async () => {
  for (const value of ['Basic !!!', 'Bearer token', 'Basic ' + Buffer.from('smara:wrong').toString('base64'), 'Basic ' + Buffer.from('other:test-only-password').toString('base64')]) assert.equal((await run('/hiddenpage/', { authorization: value })).status, 401);
});
test('game production is owner-only across direct, index, encoded and access-check URLs', async () => {
  for (const path of ['/gameproduction', '/gameproduction/', '/gameproduction/index.html', '/%67ameproduction/', '/gameproduction/access.json', '/gameproduction/explorer.html', '/gameproduction/punggol-hop.html', '/gameproduction/pocket-4wd.html']) {
    const denied = await run(path);
    assert.equal(denied.status, 401, path);
    const allowed = await run(path, { authorization });
    assert.equal(allowed.status, 200, path);
    assert.match(allowed.headers.get('X-Robots-Tag'), /noindex/);
    assert.match(allowed.headers.get('Cache-Control'), /no-store/);
    assert.equal(allowed.headers.get('Content-Security-Policy'), (path.endsWith('explorer.html') || path.endsWith('punggol-hop.html') || path.endsWith('pocket-4wd.html')) ? "frame-ancestors 'self'" : "frame-ancestors 'none'");
    if (path.endsWith('access.json')) assert.deepEqual(await allowed.json(), { authorized: true });
  }
});
test('authenticated owner can load page, access check and ranged media without public caching', async () => {
  const response = await run('/hiddenpage/', { authorization });
  assert.equal(response.status, 200);
  assert.equal(await response.text(), 'page');
  assert.match(response.headers.get('Vary'), /Authorization/);
  assert.match(response.headers.get('X-Robots-Tag'), /noindex/);
  assert.match(response.headers.get('Netlify-CDN-Cache-Control'), /no-store/);
  assert.deepEqual(await (await run('/hiddenpage/access.json', { authorization })).json(), { authorized: true });
  const range = await run('/images/ar-mandala-2g.mp4', { authorization, range: 'bytes=0-3' }, () => new Response('data', { status: 206, headers: { 'Content-Range': 'bytes 0-3/100' } }));
  assert.equal(range.status, 206);
  assert.equal(range.headers.get('Content-Range'), 'bytes 0-3/100');
});
test('old private links redirect to password-protected camera, retired links to gallery', async () => {
  for (const route of ['/ar-camera/', '/ar-experience/', '/ar-camera/index.html']) {
    for (const slug of ['moonlit-mandala', 'mountain-mandala', 'rainforest-mandala', 'beach-doorway', 'mountain-mist', 'sun-and-sea', 'waterfall-peace', 'dancing-lights', 'snow-cones']) {
      const response = await run(`${route}?filter=${slug}`);
      assert.equal(response.status, 302);
      assert.equal(response.headers.get('Location'), `/hiddenpage/camera/?filter=${slug}`);
    }
    for (const slug of ['moonlit-lotus-pond', 'misty-mountain', 'tropical-beach']) assert.equal((await run(`${route}?filter=${slug}`)).headers.get('Location'), '/ar-experience/');
  }
});

test('previous owner URLs redirect to the new protected page and preserve filter queries', async () => {
  for (const [oldPath, newPath] of [
    ['/hidden-working-filters/', '/hiddenpage/'],
    ['/hidden-working-filters/index.html', '/hiddenpage/'],
    ['/hidden-working-filters/camera/?filter=moonlit-mandala', '/hiddenpage/camera?filter=moonlit-mandala'],
    ['/hidden-working-filters/media/moonlit-mandala.mp4', '/hiddenpage/media/moonlit-mandala.mp4'],
  ]) {
    const response = await run(oldPath);
    assert.equal(response.status, 302);
    assert.equal(response.headers.get('Location'), newPath);
    assert.equal((await run(newPath)).status, 401);
  }
});
