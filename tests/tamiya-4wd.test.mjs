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
  assert.match(html, /crashT=1\.8/);
  assert.match(html, /BEND/);
  assert.match(html, /LAPS=3/);
});

test('laptop up/down keys, grey 3-lane track, colours, fly into grass', () => {
  assert.match(html, /ArrowUp/);
  assert.match(html, /ArrowDown/);
  assert.match(html, /Enter/);
  assert.match(html, /#8e8e93|#9c9ca1/); // grey track floor
  assert.match(html, /LANES=\[-0\.66,0,0\.66\]/); // 3 lanes
  assert.match(html, /Divider walls/);
  assert.match(html, /Side walls/);
  assert.match(html, /CAR_COLORS/);
  assert.match(html, /colorPick/);
  assert.match(html, /FLEW INTO THE GRASS/);
  assert.match(html, /crashDir/);
  assert.match(html, /guide rollers/);
});
