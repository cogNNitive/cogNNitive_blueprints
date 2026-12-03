/**
 * nn-conntent/test/qa-overlay-inconclusive.test.mjs
 *
 * HD-5: the `overlay-missing` false negative. A title over a busy map background that spans
 * its whole scene measured an edge difference of 0.0000 and was reported missing, although
 * the extracted frame showed it, legible. The edge heuristic has no clean control there, so:
 * - with weak edge evidence and no clean reference, the result is `overlay-inconclusive`
 *   (status `inconclusive`, with the frame path), never `overlay-missing`;
 * - a reference render without the overlay, or a clean frame of the same scene, decides
 *   by the luminance difference inside the overlay box;
 * - an inconclusive check carries a waiver subject that a human `qa` verdict can waive.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

import {
  qaOutput,
  applyQaWaivers,
  defaultSampleReferenceDiff,
  QA_REFERENCE_DIFF_MIN,
} from '../scripts/lib/qa.mjs';

const FPS = 30;

/** Busy background, title over the whole scene: the HD-5 scene "dos detalles curiosos". */
const FULL_SCENE_TITLE = {
  id: 'ov_dos_detalles',
  type: 'kineticTitle',
  sceneId: 'scene_07',
  fromFrame: 0,
  durationInFrames: 90,
  config: { heading: 'Dos detalles curiosos' },
};

function manifestWith(overlays, { frames = 90, scenes } = {}) {
  return {
    fps: FPS,
    totalDurationInFrames: frames,
    totalDurationInSeconds: frames / FPS,
    tracks: {
      scenes: scenes || [{ id: 'scene_07', slug: '07', fromFrame: 0, durationInFrames: frames, narration: 'Hi', props: { layers: [] } }],
      overlays,
      audio: [{ id: 'audio_narration', fromFrame: 0, durationInFrames: frames }],
    },
    metadata: {},
  };
}

/** Busy-background evidence as measured in HD-5: no edge difference, no luma/contrast lift. */
const busyBackgroundDeps = (extra = {}) => ({
  sampleEdgeDensity: () => 0,
  sampleOverlayPresence: () => ({ present: false, reason: 'below-threshold', maxLumaDiff: 0.01, maxContrastDiff: 0.01 }),
  ...extra,
});

async function runQa(overlays, deps, opts = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nn-qa-inconclusive-'));
  try {
    fs.mkdirSync(path.join(dir, 'hyperframes'), { recursive: true });
    const hosts = overlays
      .map((o) => `<div id="${o.id}" class="clip nn-overlay" data-start="${o.fromFrame / FPS}" data-duration="${o.durationInFrames / FPS}"></div>`)
      .join('');
    fs.writeFileSync(path.join(dir, 'hyperframes', 'index.html'), `<div id="root">${hosts}</div>`);
    const outputPath = path.join(dir, 'master.mp4');
    fs.writeFileSync(outputPath, 'video');
    const frames = opts.frames || 90;
    const extracted = [];
    const res = await qaOutput({
      episodeDir: dir,
      projectDir: path.join(dir, 'hyperframes'),
      declaredSize: '1920x1080',
      manifest: manifestWith(overlays, opts),
      outputPath,
      referenceOutputPath: opts.referenceOutputPath,
      qaWaivers: opts.qaWaivers,
      deps: {
        checkTools: () => ({ ok: true }),
        probeVideo: () => ({ width: 1920, height: 1080, duration: frames / FPS, hasAudio: true }),
        extractFrame: ({ outPath, timeSeconds }) => {
          fs.mkdirSync(path.dirname(outPath), { recursive: true });
          fs.writeFileSync(outPath, 'png');
          extracted.push({ outPath, timeSeconds, exists: fs.existsSync(outPath) });
          return true;
        },
        ...deps,
      },
    });
    return { res, extracted, dir };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test('HD-5 fixture: a full-scene title on a busy background is inconclusive, never missing', async () => {
  const { res, extracted, dir } = await runQa([FULL_SCENE_TITLE], busyBackgroundDeps());
  assert.equal(res.checks.find((c) => c.id === 'overlay-missing'), undefined, JSON.stringify(res.checks));
  const check = res.checks.find((c) => c.id === 'overlay-inconclusive');
  assert.ok(check, 'reports overlay-inconclusive');
  assert.equal(check.status, 'inconclusive');
  assert.equal(check.text, 'Dos detalles curiosos');
  assert.equal(check.format, '1920x1080');
  assert.deepEqual(check.interval, [0, 3]);
  assert.equal(extracted.length, 1, 'the frame at tMid is extracted for the human');
  assert.equal(extracted[0].timeSeconds, 1.5);
  assert.equal(check.framePath, extracted[0].outPath);
  assert.ok(check.framePath.startsWith(path.join(dir, 'qa', 'frames')), check.framePath);
  assert.match(check.framePath, /\.png$/);
  assert.equal(check.waiver.gate, 'qa');
  assert.match(check.waiver.subject, /^[0-9a-f]{64}$/);
  // Fail closed until a human waives it, but the result says it is waivable, not failed.
  assert.equal(res.ok, false);
  assert.equal(res.waivable, true);
  assert.equal(res.inconclusive.length, 1);
});

test('a reference render without the overlay decides presence by the box luminance difference', async () => {
  const present = await runQa([FULL_SCENE_TITLE], busyBackgroundDeps({
    sampleReferenceDiff: (args) => {
      assert.equal(args.referencePath, 'ref.mp4');
      assert.equal(args.time, 1.5);
      return { mode: 'reference-render', boxDiff: 0.12, controlDiff: 0 };
    },
  }), { referenceOutputPath: 'ref.mp4' });
  const ok = present.res.checks.find((c) => c.overlayKind === 'kineticTitle');
  assert.equal(ok.id, 'overlay-present', JSON.stringify(present.res.checks));
  assert.equal(present.res.ok, true);

  const absent = await runQa([FULL_SCENE_TITLE], busyBackgroundDeps({
    sampleReferenceDiff: () => ({ mode: 'reference-render', boxDiff: 0.002, controlDiff: 0 }),
  }), { referenceOutputPath: 'ref.mp4' });
  const missing = absent.res.checks.find((c) => c.id === 'overlay-missing');
  assert.ok(missing, 'identical to the overlay-free reference: conclusively missing');
  assert.equal(missing.status, 'fail');
  assert.equal(absent.res.waivable, false, 'a conclusive miss is not waivable');
});

test('a clean frame of the same scene is a temporal reference: unchanged box is missing, localized change is present', async () => {
  // Scene 0-3 s, title 1.5-3 s: 0-1.5 s of the same background is clean.
  const late = { ...FULL_SCENE_TITLE, fromFrame: 45, durationInFrames: 45 };
  const run = (diff) => runQa([late], busyBackgroundDeps({
    sampleReferenceDiff: (args) => {
      assert.equal(args.referencePath, null);
      assert.ok(args.refTime >= 0 && args.refTime < 1.5, `refTime ${args.refTime} inside the same scene, before the title`);
      return { mode: 'same-scene', ...diff };
    },
  }));
  const unchanged = await run({ boxDiff: 0.003, controlDiff: 0.002 });
  assert.ok(unchanged.res.checks.find((c) => c.id === 'overlay-missing'), JSON.stringify(unchanged.res.checks));
  const localized = await run({ boxDiff: 0.15, controlDiff: 0.01 });
  assert.ok(localized.res.checks.find((c) => c.id === 'overlay-present'), JSON.stringify(localized.res.checks));
  const moving = await run({ boxDiff: 0.15, controlDiff: 0.14 });
  assert.ok(moving.res.checks.find((c) => c.id === 'overlay-inconclusive'), 'background motion everywhere: inconclusive');
});

test('a human qa waiver turns the inconclusive check into waived and the output passes', async () => {
  const first = await runQa([FULL_SCENE_TITLE], busyBackgroundDeps());
  const subject = first.res.inconclusive[0].waiver.subject;
  const waived = applyQaWaivers(first.res, [subject]);
  assert.equal(waived.ok, true);
  assert.equal(waived.waivable, false);
  const check = waived.checks.find((c) => c.overlayKind === 'kineticTitle');
  assert.equal(check.status, 'waived');
  assert.equal(check.id, 'overlay-inconclusive');
  // A waiver for another subject changes nothing; qaOutput applies waivers it is given.
  assert.equal(applyQaWaivers(first.res, ['0'.repeat(64)]).ok, false);
  const direct = await runQa([FULL_SCENE_TITLE], busyBackgroundDeps(), { qaWaivers: [subject] });
  assert.equal(direct.res.ok, true, JSON.stringify(direct.res.checks));
  // A waiver never hides a conclusive failure.
  const failed = { ok: false, checks: [{ id: 'overlay-missing', status: 'fail', waiver: { gate: 'qa', subject } }] };
  assert.equal(applyQaWaivers(failed, [subject]).ok, false);
});

const hasFfmpeg = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status === 0;

test('defaultSampleReferenceDiff on real pixels: box over a busy background vs the overlay-free reference (needs ffmpeg)', { skip: !hasFfmpeg }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nn-qa-refdiff-'));
  try {
    const plain = path.join(dir, 'plain.mp4');
    const titled = path.join(dir, 'titled.mp4');
    const src = 'testsrc2=size=320x180:rate=10';
    assert.equal(spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', src, '-t', '1', '-pix_fmt', 'yuv420p', plain]).status, 0);
    // A white bar standing in for the title, present on every frame (no clean control frame).
    assert.equal(spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', src, '-t', '1', '-vf', 'drawbox=x=80:y=70:w=160:h=40:color=white:t=fill', '-pix_fmt', 'yuv420p', titled]).status, 0);
    const crop = { x: 40, y: 60, width: 240, height: 60 };
    const withTitle = defaultSampleReferenceDiff({ videoPath: titled, time: 0.5, referencePath: plain, crop });
    const withoutTitle = defaultSampleReferenceDiff({ videoPath: plain, time: 0.5, referencePath: plain, crop });
    assert.ok(withTitle.boxDiff >= QA_REFERENCE_DIFF_MIN, `title box differs: ${withTitle.boxDiff}`);
    assert.ok(withoutTitle.boxDiff < QA_REFERENCE_DIFF_MIN, `same render: ${withoutTitle.boxDiff}`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
