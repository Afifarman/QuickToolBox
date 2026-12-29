import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const layout = readFileSync(new URL('../app/layout.js', import.meta.url), 'utf8');
const compatibility = readFileSync(new URL('../app/ios-safari-compat.css', import.meta.url), 'utf8');

test('iOS Safari compatibility stylesheet is loaded after the design layers', () => {
  assert.match(layout, /import\s+['"]\.\/ios-safari-compat\.css['"]/);
  assert.ok(layout.indexOf("import './ios-safari-compat.css'") > layout.indexOf("import './tool-workspaces-human.css'"));
});

test('iOS Safari compatibility covers safe areas, dynamic viewport and touch behavior', () => {
  assert.match(compatibility, /env\(safe-area-inset-bottom/);
  assert.match(compatibility, /100dvh/);
  assert.match(compatibility, /-webkit-overflow-scrolling:\s*touch/);
  assert.match(compatibility, /touch-action:\s*manipulation/);
  assert.match(compatibility, /min-height:\s*44px/);
});

test('mobile form controls use a readable font size to avoid iOS focus zoom', () => {
  const mobileRules = compatibility.split('@media (max-width: 760px)')[1] || '';
  assert.match(mobileRules, /input,\s*select,\s*textarea[\s\S]*?font-size:\s*16px/);
});

test('native select and checkbox styling is not globally removed', () => {
  assert.doesNotMatch(compatibility, /input,\s*textarea,\s*select\s*\{[^}]*appearance:\s*none/);
});

test('reduced-motion preference is respected', () => {
  assert.match(compatibility, /prefers-reduced-motion:\s*reduce/);
});
