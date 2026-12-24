import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../public/letsplay/tamiya-4wd.html', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');

test('TAMIYA 4WD is portrait, two pedals only, no steering', () => {
  assert.match(html, /<title>TAMIYA 4WD<\/title>/);
  assert.match(html, /id="gasBtn"/);
  assert.doesNotMatch(html, /id="brakeBtn"/); assert.match(html,/pauseBtn/); assert.match(html,/QUIT TO MENU/);
  assert.match(html, /▲/);
  assert.doesNotMatch(html, /▼/);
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
  assert.match(html, /crashT=1\.9/);
  assert.match(html, /BEND/);
  assert.match(html, /let LAPS=3/);
});

test('laptop up/down keys, grey 3-lane track, colours, fly into grass', () => {
  assert.match(html, /ArrowUp/);
  assert.doesNotMatch(html, /ArrowDown/);
  assert.match(html, /Enter/);
  assert.match(html, /#8e8e93|#9c9ca1/); // grey track floor
  assert.match(html, /LANES=\[-0\.8,-0\.4,0,0\.4,0\.8\]/); // 5 lanes
  assert.match(html, /Divider walls/);
  assert.match(html, /Side walls/);
  assert.match(html, /CAR_COLORS/);
  assert.match(html, /colorPick/);
  assert.match(html, /FLEW INTO THE GRASS/);
  assert.match(html, /crashDir/);
  assert.match(html, /guide rollers/);
});

test('fly further, respawn blink, colour button, 70% car, laps 3-6, rivals drive', () => {
  assert.match(html, /out\*out\*W\*0\.95/);
  assert.match(html, /respawnT=1\.0/);
  assert.match(html, /5 quick blinks/);
  assert.match(html, /id="colorBtn"/);
  assert.match(html, /CAR COLOUR/);
  assert.match(html, /\*0\.7/);
  assert.match(html, /\[3,4,5,6\]/);
  assert.match(html, /id="lapPick"/);
  assert.match(html, /Position/);
  assert.match(html, /safeSpeed\(rSeg\.curve\)/);
});

test('walls drawn far-to-near, Punggol background: sky, birds, skyline, HDB, trees', () => {
  assert.match(html, /far-to-near: walls stay visible/);
  assert.match(html, /drawHDB/);
  assert.match(html, /drawLamp/);
  assert.match(html, /City skyline along the horizon/);
  assert.match(html, /Birds crossing the sky/);
  assert.match(html, /Puffy clouds/);
  assert.match(html, /waterway/);
});

test('5 lanes, Fully Cowled models, brake warning, smooth walls', () => {
  assert.match(html, /COSMOSONIC/);
  assert.match(html, /CYCLONE MAGNUM/);
  assert.match(html, /randomly cycled/);
  assert.match(html, /TOO FAST — RELEASE/);
  assert.match(html, /drawSmoothWalls/);
  assert.match(html, /one car per lane, player centre/);
});
