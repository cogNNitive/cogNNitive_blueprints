/**
 * nn-conntent/test/frame-accent-precedence.test.mjs
 *
 * UP-18b. A frame declares `colors.accent` for rules and highlights. The overlay contract
 * used to prefer `colors.primary`, so a frame whose accent lives in `accent` (a deep
 * `#4d0e4e`, say) rendered its lower-thirds in the primary brand color instead. `accent`
 * is the named token for that job, so it wins; `primary` is only the fallback.
 *
 * The same test pins the full token surface components need as CSS variables, the font
 * rules the project root injects, and the optional catalog metadata a frame may carry.
 */

import test from 'node:test'
import assert from 'node:assert/strict'

import { frameCss, parseFrameTokens, frameCssVariables, frameFontFaces, FRAME_OPTIONAL_KEYS } from '../scripts/lib/frame-tokens.mjs'
import { overlayMount } from '../scripts/overlay-blocks.mjs'

const BOTH = `---
name: Deep
colors:
  bg: "#0b0b10"
  primary: "#6a3de8"
  accent: "#4d0e4e"
  text: "#f4f4f5"
typography:
  heading: { fontFamily: "Space Grotesk", weight: 700 }
  body: { fontFamily: "Inter" }
---
`;

const PRIMARY_ONLY = `---
name: Plain
colors:
  bg: "#ffffff"
  primary: "#6a3de8"
  text: "#111111"
---
`;

test('colors.accent wins over colors.primary, and primary is the fallback', () => {
  assert.equal(frameCss(parseFrameTokens(BOTH)).accent, '#4d0e4e');
  assert.equal(frameCss(parseFrameTokens(PRIMARY_ONLY)).accent, '#6a3de8');
  assert.equal(frameCss(null).accent, null);
});

test('an overlay host carries the accent, never the primary, when both exist', () => {
  const frame = { tokens: parseFrameTokens(BOTH) };
  const html = overlayMount(
    { id: 'o1', type: 'lowerThird', fromFrame: 0, durationInFrames: 60, config: { title: 'Lucas' } },
    { componentName: 'lower-third', fps: 30, frame },
  );
  assert.match(html, /"accent":"#4d0e4e"/);
  assert.doesNotMatch(html, /"accent":"#6a3de8"/);
});

test('the full frame token surface is exposed as CSS variables', () => {
  const css = frameCssVariables(parseFrameTokens(BOTH));
  assert.match(css, /--accent:\s*#4d0e4e/);
  assert.match(css, /--color-primary:\s*#6a3de8/);
  assert.match(css, /--color-bg:\s*#0b0b10/);
  assert.match(css, /--color-text:\s*#f4f4f5/);
  assert.match(css, /--font-heading:\s*'Space Grotesk'/);
  assert.match(css, /--font-body:\s*'Inter'/);
  // The legacy `--font` alias keeps every slot that reads it working.
  assert.match(css, /--font:\s*'Inter'/);
  assert.equal(frameCssVariables(null), '');
});

test('a frame with no fonts emits no font variables and keeps --accent alone', () => {
  const css = frameCssVariables(parseFrameTokens(PRIMARY_ONLY));
  assert.match(css, /--accent:\s*#6a3de8/);
  assert.doesNotMatch(css, /--font-body/);
});

test('the root injects @font-face rules for the frame fonts directory', () => {
  const css = frameFontFaces([
    { family: 'Inter', file: 'Inter-Regular.woff2', weight: 400 },
    { family: 'Space Grotesk', file: 'SpaceGrotesk-Bold.woff2', weight: 700 },
  ]);
  assert.match(css, /@font-face\s*\{[^}]*font-family:\s*'Inter'/);
  assert.match(css, /src:\s*url\('fonts\/Inter-Regular\.woff2'\)/);
  assert.match(css, /font-weight:\s*400/);
  assert.match(css, /font-family:\s*'Space Grotesk'/);
  assert.equal(frameFontFaces([]), '');
  assert.equal(frameFontFaces(null), '');
});

test('optional catalog metadata is preserved without failing the palette read', () => {
  const text = `---
name: Catalog
status: stable
tier: free
inspired_by: "A well-known editorial frame"
license_note: "Authored in-house"
preview: preview.mp4
sound: sound/theme.mp3
colors:
  bg: "#000000"
  accent: "#ff0055"
  text: "#ffffff"
typography:
  body: { fontFamily: "Inter" }
---
`;
  const tokens = parseFrameTokens(text);
  assert.ok(tokens, 'a frame carrying only optional extras is still a frame');
  assert.equal(tokens.colors.accent, '#ff0055');
  for (const key of FRAME_OPTIONAL_KEYS) {
    assert.ok(key in tokens, `${key} is preserved on the tokens`);
  }
  assert.equal(tokens.status, 'stable');
  assert.equal(tokens.license_note, 'Authored in-house');
});
