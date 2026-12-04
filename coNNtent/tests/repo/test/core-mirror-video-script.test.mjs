#!/usr/bin/env node

/**
 * test/core-mirror-video-script.test.mjs
 *
 * The video engine reaches nn-core and the apply engine through ONE generated,
 * drift-guarded mirror (design A10, capability video-script-skill "Skill Reaches
 * nn-core And The Apply Engine Through A Mirror"). This test pins the export surface and the
 * `--check` freshness gate of the blueprint-owned builder
 * (skills/nn-conntent/scripts/build-core-mirror.mjs).
 *
 * The freshness gate downloads the pinned engine release and runs `npm install` in a temp dir, so
 * it only runs when NN_MIRROR_CHECK=1 (`npm run check:mirror` in the skill folder does it directly).
 */

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import test from 'node:test'

import { SKILL_DIR } from './helpers/toolchain.mjs'

const require = createRequire(import.meta.url)
const MIRROR = path.join(SKILL_DIR, 'scripts', 'lib', 'nn-core.generated.cjs')
const BUILDER = path.join(SKILL_DIR, 'scripts', 'build-core-mirror.mjs')

const REQUIRED_EXPORTS = [
  'findDomainRoot',
  'loadChain',
  'resolve',
  'parseKnowledge',
  'parseChangeset',
  'serializeChangeset',
  'computeProposalSha',
  'executeChangesetApply',
  'writeProposedChangeset',
]

test('the generated file exports the contract', () => {
  const mirror = require(MIRROR)
  for (const name of REQUIRED_EXPORTS) {
    assert.equal(typeof mirror[name], 'function', `the mirror exports ${name}`)
  }
})

test('the blueprint owns the builder, its entry and a pinned lock', () => {
  assert.ok(fs.existsSync(BUILDER), 'build-core-mirror.mjs ships with the skill')
  assert.ok(fs.existsSync(path.join(SKILL_DIR, 'scripts', 'core-mirror', 'coNNtent.entry.ts')))
  const lock = JSON.parse(fs.readFileSync(path.join(SKILL_DIR, 'core-mirror.lock.json'), 'utf8'))
  assert.match(lock.engine.tag, /^nn-mcp-v\d+\.\d+\.\d+$/)
  assert.match(lock.engine.tarballSha256, /^[0-9a-f]{64}$/)
  for (const dep of ['esbuild', 'typescript', 'yaml']) assert.ok(lock.toolchain[dep], `pins ${dep}`)
})

test('the builder rejects an unknown argument without touching the network', () => {
  const res = spawnSync(process.execPath, [BUILDER, '--nope'], { encoding: 'utf8' })
  assert.equal(res.status, 2)
  assert.match(res.stderr, /unknown argument/)
})

test(
  'the mirror is fresh against the pinned engine release',
  { skip: process.env.NN_MIRROR_CHECK === '1' ? false : 'set NN_MIRROR_CHECK=1 (needs network and npm)' },
  () => {
    const res = spawnSync(process.execPath, [BUILDER, '--check'], { encoding: 'utf8' })
    assert.equal(res.status, 0, res.stderr || res.stdout)
  },
)
