/**
 * nn-conntent/test/hyperframes-wrapper.test.mjs
 *
 * UP-18f. On Windows, `npx hyperframes` is the friction point: it re-resolves the package
 * (slow, and it may pick a different version than the pin), and the CLI loads its own skill
 * catalogue unless told not to. `scripts/hyperframes.mjs` is the one wrapper: it resolves the
 * pinned local `node_modules/.bin/hyperframes(.cmd)`, forwards the arguments, and defaults
 * `HYPERFRAMES_SKIP_SKILLS=1`, so a caller never needs npx or PATH fiddling.
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import {
  HYPERFRAMES_SKIP_SKILLS,
  buildHyperframesInvocation,
  describeHyperframesCli,
} from '../scripts/hyperframes.mjs'

const fakeSkill = ({ windows = true, cli = true } = {}) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nn-hf-wrap-'))
  const bin = path.join(dir, 'node_modules', '.bin')
  fs.mkdirSync(bin, { recursive: true })
  if (cli) fs.writeFileSync(path.join(bin, windows ? 'hyperframes.cmd' : 'hyperframes'), '//', 'utf8')
  return dir
}

test('the wrapper runs the pinned local binary, never npx', () => {
  const skillDir = fakeSkill({ windows: true })
  try {
    const inv = buildHyperframesInvocation(['check', '--json'], { skillDir, platform: 'win32' })
    assert.equal(inv.command, path.join(skillDir, 'node_modules', '.bin', 'hyperframes.cmd'))
    assert.deepEqual(inv.args, ['check', '--json'])
    assert.doesNotMatch(inv.command, /npx/)
  } finally {
    fs.rmSync(skillDir, { recursive: true, force: true })
  }
})

test('a POSIX platform resolves the extensionless binary', () => {
  const skillDir = fakeSkill({ windows: false })
  try {
    const inv = buildHyperframesInvocation(['render'], { skillDir, platform: 'linux' })
    assert.equal(inv.command, path.join(skillDir, 'node_modules', '.bin', 'hyperframes'))
  } finally {
    fs.rmSync(skillDir, { recursive: true, force: true })
  }
})

test('the wrapper defaults HYPERFRAMES_SKIP_SKILLS=1 and keeps the inherited environment', () => {
  const skillDir = fakeSkill()
  try {
    const inv = buildHyperframesInvocation(['check'], { skillDir, platform: 'win32', env: { PATH: '/usr/bin', KEEP: 'yes' } })
    assert.equal(inv.env[HYPERFRAMES_SKIP_SKILLS], '1')
    assert.equal(inv.env.KEEP, 'yes', 'the caller environment is preserved')
    assert.equal(inv.env.PATH, '/usr/bin')
  } finally {
    fs.rmSync(skillDir, { recursive: true, force: true })
  }
})

test('an explicit HYPERFRAMES_SKIP_SKILLS wins over the default', () => {
  const skillDir = fakeSkill()
  try {
    const inv = buildHyperframesInvocation(['check'], {
      skillDir,
      platform: 'win32',
      env: { [HYPERFRAMES_SKIP_SKILLS]: '0' },
    })
    assert.equal(inv.env[HYPERFRAMES_SKIP_SKILLS], '0')
    assert.equal(HYPERFRAMES_SKIP_SKILLS, 'HYPERFRAMES_SKIP_SKILLS')
  } finally {
    fs.rmSync(skillDir, { recursive: true, force: true })
  }
})

test('a missing binary reports how to install it instead of spawning nothing', () => {
  const skillDir = fakeSkill({ cli: false })
  try {
    assert.throws(
      () => buildHyperframesInvocation(['check'], { skillDir, platform: 'win32' }),
      /ensure-hyperframes\.mjs --install/,
    )
  } finally {
    fs.rmSync(skillDir, { recursive: true, force: true })
  }
  assert.match(describeHyperframesCli({ skillDir: '/nowhere' }), /hyperframes\.(cmd|exe)/)
})
