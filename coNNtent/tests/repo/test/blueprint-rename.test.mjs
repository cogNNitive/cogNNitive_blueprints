#!/usr/bin/env node

/**
 * test/blueprint-rename.test.mjs
 *
 * Slice R: the bluepriNNt `video-script` is renamed `coNNtent` (folder and catalog id) and the
 * skill `nn-video-script` is renamed `nn-conntent`, with no alias and no redirect. OpenSpec
 * capability names keep `video-*` (maintainer decision 9).
 */

import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'

import { BLUEPRINT } from './helpers/toolchain.mjs'

// Paths are relative to the blueprint root.
const ROOT = BLUEPRINT
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

test('the blueprint and skill are named coNNtent / nn-conntent with no alias', () => {
  assert.equal(fs.existsSync(path.join(ROOT, 'spec_NN.md')), true)
  assert.equal(fs.existsSync(path.join(ROOT, 'skills/nn-conntent/SKILL.md')), true)
  assert.equal(fs.existsSync(path.join(ROOT, 'skills/nn-video-script')), false)
})

test('the blueprint identity is coNNtent in its frontmatter and manifest', () => {
  assert.match(read('spec_NN.md'), /^blueprint_name: "coNNtent"$/m)
  assert.equal(JSON.parse(read('blueprint.json')).name, 'coNNtent')
})

test('the skill is named nn-conntent with its own triggers', () => {
  const skill = read('skills/nn-conntent/SKILL.md')
  assert.match(skill, /^name: nn-conntent$/m)
  assert.match(skill, /nn-conntent/)
})

test('the core mirror is built by the blueprint-owned builder from its own entry', () => {
  assert.match(read('skills/nn-conntent/scripts/build-core-mirror.mjs'), /coNNtent.entry.ts/)
  assert.equal(read('skills/nn-conntent/scripts/core-mirror/coNNtent.entry.ts').includes('nn-core'), true)
})

test('no live file still points at the retired blueprint path or skill name', () => {
  // Accepted residuals: this guard names the retired tokens it forbids; a cross-blueprint prose
  // sentence in design-presets cannot change without bumping that blueprint and refreshing its
  // samples (out of Slice R's mechanical scope); the video-golden corpus is a frozen fixture.
  const SELF = 'tests/repo/test/blueprint-rename.test.mjs'
  const ACCEPTED = [
    'tests/repo/iNNfo/packages/nn-core/tests/fixtures/video-golden/',
    'tests/repo/iNNfo/packages/nn-core/tests/fixtures/video-golden-blueprint/',
  ]
  const offenders = []
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'temp') continue
      const abs = path.join(dir, entry.name)
      if (entry.isDirectory()) walk(abs)
      else if (/\.(md|json|mjs|js|ts|yaml|yml|html)$/.test(entry.name)) {
        const text = fs.readFileSync(abs, 'utf8')
        const rel = path.relative(ROOT, abs).split(path.sep).join('/')
        if (rel === SELF) continue
        if (ACCEPTED.some((p) => rel === p || rel.startsWith(p))) continue
        if (/bluepriNNts\/video-script|nn-video-script/.test(text)) offenders.push(rel)
      }
    }
  }
  walk(ROOT)
  assert.deepEqual(offenders, [])
})
