import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import ts from 'typescript';

const source = fs.readFileSync(new URL('../src/auth/socialProfiles.ts', import.meta.url), 'utf8');
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
const { normalizeSocialProfile } = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
test('profile handles become canonical HTTPS links and may be cleared', () => {
  assert.equal(normalizeSocialProfile('instagram', '@verytallartguy'), 'https://www.instagram.com/verytallartguy/');
  assert.equal(normalizeSocialProfile('facebook', 'example.user'), 'https://www.facebook.com/example.user/');
  assert.equal(normalizeSocialProfile('tiktok', ' @example.user '), 'https://www.tiktok.com/@example.user/');
  assert.equal(normalizeSocialProfile('instagram', '  '), null);
});
test('pasted profile links discard tracking while keeping the correct platform', () => {
  assert.equal(normalizeSocialProfile('instagram', 'https://instagram.com/person/?igsh=tracking'), 'https://www.instagram.com/person/');
  assert.equal(normalizeSocialProfile('tiktok', 'www.tiktok.com/@person?lang=en'), 'https://www.tiktok.com/@person/');
  assert.equal(normalizeSocialProfile('facebook', 'https://www.facebook.com/profile.php?id=12345&tracking=anything'), 'https://www.facebook.com/profile.php?id=12345');
});
test('profile links reject scripts, spoofed hosts, embedded credentials and extra paths', () => {
  for (const value of ['javascript:alert(1)', '//evil.example', 'https://instagram.com.evil.example/person/', 'https://evil.example/person', 'https://evil@instagram.com/person/', 'http://instagram.com/person/', 'https://instagram.com:8443/person/', 'https://instagram.com/person/extra/', '<script>alert(1)</script>', 'https://instagram.com/person/#bad']) assert.throws(() => normalizeSocialProfile('instagram', value));
  assert.throws(() => normalizeSocialProfile('tiktok', 'https://www.instagram.com/person/'));
  assert.throws(() => normalizeSocialProfile('facebook', 'https://www.facebook.com/profile.php?id=not-a-number'));
});
