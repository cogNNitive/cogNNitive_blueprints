/**
 * nn-conntent/test/safe-area-double-inset.test.mjs
 *
 * UP-18c. Every slot component insets its own `#root` by `--safe-*`, because its root is
 * the mount surface of a sub-composition. The emitted project root ALSO declared
 * `--safe-*` on its own `#root`, and HyperFrames mirrors the host's computed variables
 * onto the mounted document — so a mounted title applied the safe area twice: 10% of
 * 1920 inside 10% of 1920 again. That is the ~197px rightward shift seen in the render.
 *
 * The fix keeps `--safe-*` where the canvas is known (the format project root) and makes
 * every slot's `#root` consume it exactly once, with no inset of its own beyond the
 * canvas it is given. The unit test pins the arithmetic instead of the eye.
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { safeArea, safeAreaCssVars, slotRootDeclarations, mountedSlotBox } from '../scripts/lib/safe-area.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const SKILL = path.resolve(HERE, '..')
const PACKAGE = path.resolve(SKILL, '..', '..')
const NAMES = ['lower-third', 'caption', 'title', 'quote', 'watermark', 'b-roll']

const files = () => [
  ...NAMES.map((n) => [`slots/${n}.html`, path.join(SKILL, 'slots', `${n}.html`)]),
  ...NAMES.map((n) => [`library/components/${n}`, path.join(PACKAGE, 'library', 'components', n, 'index.html')]),
]

test('a mounted slot is placed in the safe area exactly once, at the canvas origin', () => {
  for (const [w, h] of [
    [1920, 1080],
    [1080, 1920],
    [1080, 1080],
  ]) {
    const safe = safeArea({ width: w, height: h })
    const box = mountedSlotBox({ width: w, height: h })
    assert.deepEqual(
      { x: box.x, y: box.y, width: box.width, height: box.height },
      { x: safe.x, y: safe.y, width: safe.width, height: safe.height },
      `${w}x${h}: the mounted box is the safe rectangle once`,
    )
  }
})

test('a title in a 16:9 mount is centered on the canvas, not shifted right', () => {
  const canvas = { width: 1920, height: 1080 }
  const box = mountedSlotBox(canvas)
  // The regression: insetting the safe area twice moved the box start to 192 + 384 px,
  // which pushed the right edge 197px in on a canvas with a 192px inset.
  assert.equal(box.x, 192, 'left inset applied once');
  const center = box.x + box.width / 2;
  assert.equal(center, canvas.width / 2, 'the box is horizontally centered');
  assert.equal(box.x + box.width, canvas.width - 192, 'right edge inset applied once');
  assert.notEqual(box.x, 192 + 192, 'the safe inset is never applied twice');
});

test('the canvas-root declarations are the single source of the safe area', () => {
  const vars = safeAreaCssVars({ width: 1920, height: 1080 });
  assert.match(vars, /--safe-left:192px/);
  assert.match(vars, /--safe-right:192px/);
  assert.match(vars, /--safe-top:108px/);
  assert.match(vars, /--safe-bottom:108px/);
});

test('every slot root consumes --safe-* without compounding its own inset', () => {
  for (const [label, file] of files()) {
    const html = fs.readFileSync(file, 'utf8');
    const decls = slotRootDeclarations(html);
    assert.ok(decls, `${label}: has a #root rule`);
    for (const side of ['top', 'right', 'bottom', 'left']) {
      assert.match(decls, new RegExp(`${side}:\\s*var\\(--safe-${side}\\b`), `${label}: #root ${side} reads --safe-${side}`);
    }
    // A percentage fallback compounds with the emitted pixel value; it must be 0.
    for (const side of ['top', 'right', 'bottom', 'left']) {
      const m = new RegExp(`${side}:\\s*var\\(--safe-${side}\\s*,\\s*([^)]+)\\)`).exec(decls);
      assert.ok(m, `${label}: ${side} has a fallback`);
      assert.match(m[1].trim(), /^(0|0px)$/, `${label}: ${side} falls back to 0, not a percentage`);
    }
  }
})
