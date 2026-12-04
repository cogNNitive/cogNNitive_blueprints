/**
 * nn-conntent/test/qa-overlay-dense-real.test.mjs
 *
 * `overlay-missing` false negative on high-detail backgrounds, on real pixels (default samplers,
 * no stubbed density): a rendered title over full-frame noise must pass; the same frame without
 * the title must still fail.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

import { qaOutput } from '../scripts/lib/qa.mjs';

const hasFfmpeg = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status === 0;
const FPS = 10;
const SIZE = 640;

async function run(withTitle) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nn-qa-dense-'));
  try {
    fs.mkdirSync(path.join(dir, 'hyperframes'), { recursive: true });
    fs.writeFileSync(
      path.join(dir, 'hyperframes', 'index.html'),
      '<div id="ov_title" class="clip nn-overlay" data-start="0.5" data-duration="1"></div>',
    );
    const outputPath = path.join(dir, 'master.mp4');
    // Static full-frame noise (every frame equally busy); the title is a high-contrast striped bar.
    const on = "enable='between(t,0.5,1.5)'";
    const box = (x, y, w, h, c) => `drawbox=x=${x}:y=${y}:w=${w}:h=${h}:color=${c}:t=fill:${on}`;
    const bar = withTitle ? `,${box(120, 280, 400, 80, 'white')},${box(140, 300, 360, 12, 'black')},${box(140, 328, 360, 12, 'black')}` : '';
    const ff = spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', `color=c=gray:s=${SIZE}x${SIZE}:r=${FPS}:d=2`, '-vf', `noise=alls=90:allf=u${bar}`, '-pix_fmt', 'yuv420p', '-y', outputPath]);
    assert.equal(ff.status, 0, String(ff.stderr));
    const manifest = {
      fps: FPS,
      totalDurationInFrames: 20,
      totalDurationInSeconds: 2,
      tracks: {
        scenes: [{ id: 'scene_one', slug: 'one', fromFrame: 0, durationInFrames: 20, narration: 'Hi', props: { layers: [] } }],
        overlays: [{ id: 'ov_title', type: 'kineticTitle', sceneId: 'scene_one', fromFrame: 5, durationInFrames: 10, config: { heading: 'GEOREC', position: 'center' } }],
        audio: [{ id: 'audio_narration', fromFrame: 0, durationInFrames: 20 }],
      },
      metadata: {},
    };
    return await qaOutput({
      episodeDir: dir,
      projectDir: path.join(dir, 'hyperframes'),
      declaredSize: `${SIZE}x${SIZE}`,
      manifest,
      outputPath,
      deps: { checkTools: () => ({ ok: true }), probeVideo: () => ({ width: SIZE, height: SIZE, duration: 2, hasAudio: true }) },
    });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test('a rendered title over a high-detail background passes overlay presence (needs ffmpeg)', { skip: !hasFfmpeg }, async () => {
  const res = await run(true);
  assert.equal(res.checks.some((c) => c.id === 'overlay-missing'), false, JSON.stringify(res.checks));
  assert.ok(res.checks.some((c) => c.id === 'overlay-present'), JSON.stringify(res.checks));
});

test('an absent title over a high-detail background still fails overlay-missing (needs ffmpeg)', { skip: !hasFfmpeg }, async () => {
  const res = await run(false);
  assert.equal(res.ok, false, JSON.stringify(res.checks.filter((c) => c.overlayKind)));
  assert.ok(res.checks.some((c) => c.id === 'overlay-missing'), JSON.stringify(res.checks));
});
