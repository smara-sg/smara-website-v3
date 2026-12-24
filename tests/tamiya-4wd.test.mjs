import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../public/letsplay/tamiya-4wd.html', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');

test('TAMIYA 4WD is portrait, two pedals only, no steering', () => {
  assert.match(html, /<title>TAMIYA 4WD<\/title>/);
  assert.match(html, /id="gasBtn"/);
  assert.match(html, /id="brakeBtn"/);
  assert.match(html, /▲/);
  assert.match(html, /▼/);
  assert.doesNotMatch(html, /ArrowLeft|ArrowRight/);
  assert.match(html, /viewport-fit=cover/);
});

test('fullscreen toggle top-right with expand fallback', () => {
  assert.match(html, /id="fsBtn"/);
  assert.match(html, /requestFullscreen/);
  assert.match(html, /exitFullscreen/);
  assert.match(html, /expanded/);
  assert.match(app, /tamiya-4wd\.html/);
  assert.match(app, /allow="fullscreen"/);
});

test('auto-steer slot track: bend speed limit and fly-off crash', () => {
  assert.match(html, /safeSpeed/);
  assert.match(html, /crashT=1\.5/);
  assert.match(html, /BEND/);
  assert.match(html, /LAPS=3/);
});
