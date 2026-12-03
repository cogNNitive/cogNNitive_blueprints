/**
 * nn-conntent/test/component-aspect-primary.test.mjs
 *
 * HD-14: a component that declares `aspect: [1:1]` mounted as an `animation` Layer pushed
 * Hombre Décimo's title off a 16:9 canvas. `compile` must refuse a component whose declared
 * aspect is incompatible with the primary output format (`output_formats[0]`), before
 * anything is spent, and accept it when the primary format matches.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { compileVideo } from '../scripts/lib/compile.mjs';

for (const k of ['WAVESPEED_API_KEY', 'REPLICATE_API_TOKEN', 'TTS_PROVIDER', 'MEDIA_PROVIDER']) {
  delete process.env[k];
}

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PACKAGE_COMPONENT = path.resolve(HERE, '..', '..', '..', 'library', 'components', 'split-screen');

const DOC = `---
level: 3
title: "Aspect"
---

# NN Video

## NN Video: Aspect
slug:: aspect
title:: Aspect

# NN Scene

## NN Scene: One
slug:: one

one two three four five

### NN Layer: Split
slug:: split
type:: animation
asset:: component:split-screen
`;

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nn-aspect-primary-'));
  fs.writeFileSync(path.join(root, 'domaiNN_NN.md'), '# NN DomaiNN\n', 'utf8');
  // Domain-level override of the package component, authored for 1:1 only.
  const comp = path.join(root, 'library', 'components', 'split-screen');
  fs.mkdirSync(comp, { recursive: true });
  fs.copyFileSync(path.join(PACKAGE_COMPONENT, 'index.html'), path.join(comp, 'index.html'));
  const md = fs.readFileSync(path.join(PACKAGE_COMPONENT, 'COMPONENT.md'), 'utf8');
  fs.writeFileSync(path.join(comp, 'COMPONENT.md'), md.replace(/^aspect:.*$/m, 'aspect: [1:1]'), 'utf8');
  const series = path.join(root, 'series', 's');
  const episode = path.join(series, 'episodes', 'e');
  fs.mkdirSync(episode, { recursive: true });
  fs.writeFileSync(
    path.join(series, 's_coNNtent_NN.md'),
    '---\nlevel: 3\nscope: true\ntitle: "S"\n---\n\n# NN Series\n\n## NN Series: S\nslug:: s\n',
    'utf8',
  );
  const scriptPath = path.join(episode, 'e_coNNtent_NN.md');
  fs.writeFileSync(scriptPath, DOC, 'utf8');
  return { root, scriptPath, cacheDir: path.join(root, 'cache') };
}

const bags = (formats) => ({ blueprint: { output_formats: formats, fit: 'cover', transition: 'none' } });

test('a 1:1-only component is rejected when output_formats[0] is 16:9', async () => {
  const ep = fixture();
  try {
    await assert.rejects(
      compileVideo({ scriptPath: ep.scriptPath, bags: bags(['1920x1080', '1080x1080']), synthesizeAssets: false, cacheDir: ep.cacheDir }),
      (err) => /1:1/.test(err.message) && /16:9/.test(err.message) && /split-screen/.test(err.message),
    );
    assert.equal(fs.existsSync(path.join(path.dirname(ep.scriptPath), 'hyperframes')), false, 'nothing was emitted');
  } finally {
    fs.rmSync(ep.root, { recursive: true, force: true });
  }
});

test('the same component compiles when output_formats[0] is 1:1', async () => {
  const ep = fixture();
  try {
    const res = await compileVideo({ scriptPath: ep.scriptPath, bags: bags(['1080x1080']), synthesizeAssets: false, cacheDir: ep.cacheDir });
    assert.ok(res, 'compiled');
  } finally {
    fs.rmSync(ep.root, { recursive: true, force: true });
  }
});
