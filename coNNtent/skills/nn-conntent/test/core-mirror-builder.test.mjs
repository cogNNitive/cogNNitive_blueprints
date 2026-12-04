import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const BUILDER = path.join(SKILL, 'scripts', 'build-core-mirror.mjs')
const lock = JSON.parse(fs.readFileSync(path.join(SKILL, 'core-mirror.lock.json'), 'utf8'))

test('the lock pins a public release tag, a tarball digest and the build toolchain', () => {
  assert.match(lock.engine.tag, /^nn-mcp-v\d+\.\d+\.\d+$/)
  assert.match(lock.engine.commit, /^[0-9a-f]{40}$/)
  assert.match(lock.engine.tarballSha256, /^[0-9a-f]{64}$/)
  for (const dep of ['esbuild', 'typescript', 'yaml']) assert.match(lock.toolchain[dep], /^\d+\.\d+\.\d+$/)
  assert.equal(lock.output, 'scripts/lib/nn-core.generated.cjs')
})

test('the builder entry exists inside the skill and the mirror banner is intact', () => {
  assert.ok(fs.existsSync(path.join(SKILL, 'scripts', 'core-mirror', 'coNNtent.entry.ts')))
  const head = fs.readFileSync(path.join(SKILL, lock.output), 'utf8').slice(0, 200)
  assert.match(head, /GENERATED FILE/)
})

test('the builder refuses an unknown argument', () => {
  const res = spawnSync(process.execPath, [BUILDER, '--bogus'], { encoding: 'utf8' })
  assert.equal(res.status, 2)
  assert.match(res.stderr, /unknown argument: --bogus/)
})

test(
  '--check passes against the pinned release (network + npm)',
  { skip: process.env.NN_MIRROR_CHECK === '1' ? false : 'set NN_MIRROR_CHECK=1 to run it' },
  () => {
    const res = spawnSync(process.execPath, [BUILDER, '--check'], { encoding: 'utf8' })
    assert.equal(res.status, 0, res.stderr || res.stdout)
  },
)
