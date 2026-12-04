/**
 * test/helpers/provenance-local.mjs
 *
 * The local-tree half of blueprint provenance, for tests that install a blueprint into a scratch
 * domain: a sha256 digest per file and the diff of a tree against recorded digests, with the
 * same semantics as the installed skills-manager (`.blueprint-lock.json` excluded, `.tmp-` and
 * `.staging-` entries skipped, symlinks digested by target, differences reported as
 * `<path> (missing|modified|added)`, sorted).
 *
 * The published-version half (`blueprintVerdict`: fetching versions.json and judging
 * current/outdated) is not exported by any installed library, so it stays engine-gated.
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

const LOCK_FILE = '.blueprint-lock.json'

export function digestTree(dir) {
  const out = {}
  const root = path.resolve(dir)
  if (!fs.existsSync(root)) return out
  const walk = (current) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const abs = path.join(current, entry.name)
      const rel = path.relative(root, abs).split(path.sep).join('/')
      if (rel === LOCK_FILE) continue
      if (entry.name.includes('.tmp-') || entry.name.includes('.staging-')) continue
      if (entry.isDirectory()) walk(abs)
      else if (entry.isSymbolicLink())
        out[rel] = crypto.createHash('sha256').update(`symlink:${fs.readlinkSync(abs)}`).digest('hex')
      else if (entry.isFile())
        out[rel] = crypto.createHash('sha256').update(fs.readFileSync(abs)).digest('hex')
    }
  }
  walk(root)
  return out
}

export function diffBlueprintTree(installedDir, recordedDigests) {
  if (!installedDir || !fs.existsSync(installedDir) || !recordedDigests || typeof recordedDigests !== 'object')
    return { modified: false, differing: [] }
  const recorded = Object.keys(recordedDigests)
  if (recorded.length === 0) return { modified: false, differing: [] }
  const current = digestTree(installedDir)
  const differing = []
  for (const rel of recorded) {
    if (!(rel in current)) differing.push(`${rel} (missing)`)
    else if (current[rel] !== recordedDigests[rel]) differing.push(`${rel} (modified)`)
  }
  for (const rel of Object.keys(current)) if (!(rel in recordedDigests)) differing.push(`${rel} (added)`)
  differing.sort()
  return { modified: differing.length > 0, differing }
}
