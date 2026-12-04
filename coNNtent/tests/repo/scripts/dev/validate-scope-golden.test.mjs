import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const GOLD = join(HERE, '..', '..', '..', 'fixtures', 'video-golden')

test('validate-scope-golden passes on the vendored video-golden fixture', () => {
  const res = spawnSync(process.execPath, [join(HERE, 'validate-scope-golden.mjs'), GOLD], {
    encoding: 'utf-8',
  })
  assert.equal(res.status, 0, res.stdout + res.stderr)
  assert.match(res.stdout, /\d+\/\d+ assertions passed/)
  assert.doesNotMatch(res.stdout, /^FAIL/m)
})
