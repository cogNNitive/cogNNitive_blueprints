/**
 * nn-conntent/test/governance-rules-doc.test.mjs
 *
 * The round-2 governance rules (CNT-5) are written where the agent reads them: SKILL.md and
 * the Produce an Episode procedure. HD-1 (the agent never writes a verdict), PI-4 (a file it
 * did not write needs an OK naming that file), PI-5 (one blocking question first), HD-24 (the
 * deep link opens the review view), HD-26/HD-27 (what `applied: 0` and `warning[...]` mean),
 * plus the lines CNT-7 and CNT-8 asked the SKILL owner to carry.
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const SKILL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
// Whitespace is flattened so a rule wrapped across lines still matches.
const flat = (text) => text.replace(/\s+/g, ' ')
const skill = flat(fs.readFileSync(path.join(SKILL_DIR, 'SKILL.md'), 'utf8'))
const procedure = flat(fs.readFileSync(
  path.join(SKILL_DIR, '..', '..', 'procedures', 'produce_an_episode_procedures_NN.md'),
  'utf8',
))

test('HD-1: the agent never writes a review_gate and never says a gate passed', () => {
  for (const doc of [skill, procedure]) {
    assert.match(doc, /never writes? a `review_gate`/i)
    assert.match(doc, /`reopened`[^.]*print[^.]*`cause`[^.]*console (deep )?link[^.]*stop/i)
    assert.match(doc, /never (say|claim)s? (that )?a gate (passed|is approved)/i)
  }
})

test('PI-4: a changeset the agent did not write needs an OK that names that file', () => {
  assert.match(skill, /OK that names that file/)
  assert.match(skill, /frustrat/i, 'a frustrated message is not authorization')
})

test('PI-5: a blocked turn opens with one question that offers the unblocking options', () => {
  assert.match(skill, /opens with one question/i)
  assert.match(procedure, /opens with one question/i)
})

test('HD-24: review links open the editable review view with episode and gate', () => {
  assert.match(skill, /domaiNN_console\.html#conntent&episode=<series>\/<slug>&gate=<gate>/)
  assert.match(procedure, /#conntent&episode=\{episode\}&gate=script/)
  assert.match(procedure, /#conntent&episode=\{episode\}&gate=preview/)
  assert.doesNotMatch(skill, /review, approve or confirm anything, include the clickable\s+`domaiNN_console\.html#conntent-delivery`/)
})

test('HD-26/HD-27: applied 0 on verdicts and warning[CODE] lines are explained', () => {
  assert.match(skill, /"applied": ?0/)
  assert.match(skill, /warning\[<CODE>\]/)
  assert.match(skill, /2>&1/)
})

test('HD-4/HD-5: the procedure names the three gates of the dry run and the qa review stop', () => {
  assert.match(procedure, /`script`, `budget` and `preview`/)
  assert.match(procedure, /qa-review/)
})

test('CNT-7: series anchor, series library, the sampler, specs/ and the avatar Layer type', () => {
  assert.match(skill, /series\/<s>\/<s>_coNNtent_NN\.md/)
  assert.match(skill, /`series\/<s>\/library\/`/)
  assert.match(skill, /sample-character\.mjs"? <slug> --models all --dry-run/)
  assert.match(skill, /--allow-model <api_id>/)
  assert.match(skill, /never record a `specs\/` file in a domaiNN changeset/i)
  assert.match(skill, /`type:: avatar`/)
})

test('CNT-8: movement order and generated video only through the guarded Layer', () => {
  assert.match(skill, /`camera::` on a `media` Layer first/)
  assert.match(skill, /`motion:: i2v` with `video_model::` and `loop:: true`/)
  assert.match(skill, /never call a provider's `run_model`/i)
})
