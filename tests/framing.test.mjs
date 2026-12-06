import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import ts from 'typescript';
const source = fs.readFileSync(new URL('../src/ar/framing.ts', import.meta.url), 'utf8');
const javascript = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const { cameraFrameGeometry, personPlacement } = await import('data:text/javascript;base64,' + Buffer.from(javascript).toString('base64'));

test('mobile segments the full sensor and fills the output without stretching', () => {
  for (const [width, height] of [[1280, 720], [720, 1280], [640, 480], [480, 640], [1024, 1024]]) {
    const frame = cameraFrameGeometry(width, height, true);
    assert.equal(frame.x, 0); assert.equal(frame.y, 0);
    assert.equal(frame.cropWidth, width); assert.equal(frame.cropHeight, height);
    assert.ok(Math.abs(frame.width / frame.height - width / height) < .005);
    const fill = personPlacement(frame.width, frame.height, 1080, 1920, true);
    assert.ok(fill.x <= 0 && fill.y <= 0);
    assert.ok(fill.x + fill.width >= 1080 && fill.y + fill.height >= 1920);
    assert.ok(Math.abs(fill.width / fill.height - frame.width / frame.height) < .00001);
  }
});
test('desktop retains its centered portrait camera crop', () => {
  const frame = cameraFrameGeometry(1280, 720, false);
  assert.equal(frame.cropHeight, 720);
  assert.equal(frame.cropWidth, 405);
  assert.ok(frame.x > 400);
  assert.equal(frame.y, 0);
});

test('mobile defaults to Fill Frame while desktop placement is unchanged', () => {
  const portrait = personPlacement(720, 1280, 1080, 1920, true);
  assert.deepEqual(portrait, { x: 0, y: 0, width: 1080, height: 1920 });
  const desktop = personPlacement(640, 480, 1080, 1920, false);
  const fill = personPlacement(640, 480, 1080, 1920, true);
  assert.deepEqual(desktop, { x: 0, y: 1110, width: 1080, height: 810 });
  assert.equal(fill.height, 1920);
  assert.ok(fill.x < 0 && fill.width > 1080);
  assert.equal(fill.width / fill.height, 640 / 480);
});
