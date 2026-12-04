#!/usr/bin/env node
/**
 * Regenerates scripts/lib/nn-core.generated.cjs from a PINNED public engine release.
 *
 * The blueprint owns this builder, its entry (scripts/core-mirror/coNNtent.entry.ts) and the pin
 * (core-mirror.lock.json); it needs no engine checkout and never writes inside one.
 *
 *   node scripts/build-core-mirror.mjs                      rebuild and overwrite the mirror
 *   node scripts/build-core-mirror.mjs --check              rebuild into a temp dir, compare byte for byte, exit 1 on drift
 *   node scripts/build-core-mirror.mjs --engine-dir <path>  use a local engine checkout as the source (read only, offline source)
 *   node scripts/build-core-mirror.mjs --update-lock        record the downloaded tarball sha256 in the lock (after bumping the tag)
 *   node scripts/build-core-mirror.mjs --out <file>         write somewhere else (ignored by --check)
 *
 * Everything happens in a temp dir outside the blueprint: the tarball is downloaded (sha256 checked
 * against the lock), only the engine sources the entry needs are extracted, the pinned toolchain is
 * installed with `npm install`, nn-core is compiled with tsc, and the entry is bundled with esbuild.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import zlib from 'node:zlib'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const SKILL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const LOCK_FILE = path.join(SKILL_DIR, 'core-mirror.lock.json')
const ENTRY_FILE = path.join(SKILL_DIR, 'scripts', 'core-mirror', 'coNNtent.entry.ts')

// Engine files the bundle needs (relative to the engine repo root).
const ENGINE_KEEP = [
  'iNNfo/packages/nn-core/src',
  'iNNfo/packages/nn-core/package.json',
  'iNNfo/packages/nn-core/tsconfig.json',
  'iNNfo/packages/nn-mcp/src',
  'iNNfo/packages/nn-mcp/package.json',
  'iNNfo/packages/nn-mcp/tsconfig.json',
]
const keep = (rel) => ENGINE_KEEP.some((k) => rel === k || rel.startsWith(`${k}/`))

const BANNER =
  '/**\n' +
  ' * GENERATED FILE — DO NOT EDIT.\n' +
  ' * Source: scripts/core-mirrors/coNNtent.ts (nn-core scope, parser, changeset and apply)\n' +
  ' * Regenerate: node scripts/build-core-mirrors.mjs\n' +
  ' * Drift-guarded by scripts/verify.js (core-mirror --check).\n' +
  ' *\n' +
  ' * Includes third-party code:\n' +
  ' *   - yaml (ISC - Copyright (c) Eemeli Aro <eemeli@gmail.com>)\n' +
  ' */\n// @ts-nocheck'
const SHIM = "const __nnImportMetaUrl = require('node:url').pathToFileURL(__filename).href;"

function parseArgs(argv) {
  const o = { check: false, engineDir: null, updateLock: false, out: null, keepTemp: false }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--check') o.check = true
    else if (a === '--update-lock') o.updateLock = true
    else if (a === '--keep-temp') o.keepTemp = true
    else if (a === '--engine-dir') o.engineDir = path.resolve(argv[++i] ?? '')
    else if (a === '--out') o.out = path.resolve(argv[++i] ?? '')
    else throw new Error(`unknown argument: ${a}`)
  }
  return o
}

/** Minimal ustar/pax/GNU tar reader: yields {name, type, data} for regular files and dirs. */
function* tarEntries(buf) {
  let off = 0
  let paxPath = null
  let longName = null
  const str = (b) => b.toString('utf8').replace(/\0.*$/s, '')
  while (off + 512 <= buf.length) {
    const h = buf.subarray(off, off + 512)
    if (h.every((b) => b === 0)) break
    let name = str(h.subarray(0, 100))
    const size = parseInt(str(h.subarray(124, 136)).trim() || '0', 8)
    const type = String.fromCharCode(h[156] || 48)
    const prefix = str(h.subarray(345, 500))
    if (prefix && str(h.subarray(257, 262)) === 'ustar') name = `${prefix}/${name}`
    const data = buf.subarray(off + 512, off + 512 + size)
    off += 512 + Math.ceil(size / 512) * 512
    if (type === 'x') {
      const m = /\d+ path=([^\n]*)\n/.exec(data.toString('utf8'))
      if (m) paxPath = m[1]
      continue
    }
    if (type === 'g') continue
    if (type === 'L') {
      longName = str(data)
      continue
    }
    if (paxPath) name = paxPath
    if (longName) name = longName
    paxPath = longName = null
    if (type === '0' || type === '\0') yield { name, data }
  }
}

async function fetchTarball(lock) {
  const url = `https://codeload.github.com/${lock.engine.repo}/tar.gz/refs/tags/${lock.engine.tag}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`download failed (${res.status}) for ${url}`)
  return { url, bytes: Buffer.from(await res.arrayBuffer()) }
}

function stageFromTarball(bytes, stage) {
  const tar = zlib.gunzipSync(bytes)
  let n = 0
  for (const e of tarEntries(tar)) {
    const rel = e.name.split('/').slice(1).join('/') // drop the <repo>-<tag> top dir
    if (!rel || !keep(rel)) continue
    const dest = path.join(stage, rel)
    fs.mkdirSync(path.dirname(dest), { recursive: true })
    fs.writeFileSync(dest, e.data)
    n++
  }
  if (!n) throw new Error('tarball held none of the expected engine sources')
}

function stageFromDir(engineDir, stage) {
  for (const rel of ENGINE_KEEP) {
    const from = path.join(engineDir, rel)
    if (!fs.existsSync(from)) throw new Error(`--engine-dir is missing ${rel}`)
    fs.cpSync(from, path.join(stage, rel), {
      recursive: true,
      filter: (src) => !/[\\/](node_modules|dist)([\\/]|$)/.test(src),
    })
  }
}

function run(cmd, args, cwd) {
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', shell: process.platform === 'win32' })
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')} failed:\n${r.stdout}\n${r.stderr}`)
}

function installToolchain(stage, lock) {
  fs.writeFileSync(
    path.join(stage, 'package.json'),
    JSON.stringify({ name: 'nn-core-mirror-stage', private: true }),
  )
  const specs = Object.entries(lock.toolchain).map(([n, v]) => `${n}@${v}`)
  run(
    'npm',
    ['install', '--no-save', '--no-package-lock', '--ignore-scripts', '--no-audit', '--no-fund', ...specs],
    stage,
  )
  // nn-mcp imports '@cognnitive/nn-core' by name: alias it to the freshly compiled dist below.
  run(
    process.execPath,
    [path.join(stage, 'node_modules', 'typescript', 'bin', 'tsc'), '-p', 'iNNfo/packages/nn-core'],
    stage,
  )
}

async function render(stage) {
  const require = createRequire(path.join(stage, 'package.json'))
  const esbuild = require('esbuild')
  const entry = path.join(stage, 'scripts', 'core-mirrors', 'coNNtent.ts')
  fs.mkdirSync(path.dirname(entry), { recursive: true })
  fs.copyFileSync(ENTRY_FILE, entry)
  const result = await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    absWorkingDir: stage,
    alias: {
      '@cognnitive/nn-core': path.join(stage, 'iNNfo', 'packages', 'nn-core', 'dist', 'index.js'),
    },
    write: false,
    legalComments: 'none',
    define: { 'import.meta.url': '__nnImportMetaUrl' },
    banner: { js: BANNER },
  })
  await esbuild.stop?.()
  let code = result.outputFiles[0].text.replace(/\r\n/g, '\n')
  if (code.includes('__nnImportMetaUrl')) {
    const strict = `${BANNER}\n"use strict";\n`
    const anchor = code.startsWith(strict) ? strict : `${BANNER}\n`
    code = `${anchor}${SHIM}\n${code.slice(anchor.length)}`
  }
  // Never let a local path leak into the committed mirror.
  return code
    .replace(/(?:\.\.\/)+(?:[\w.-]+\/)?node_modules\//g, 'node_modules/')
    .replace(/(?:\.\.\/)+(?:[\w.-]+\/)?iNNfo\//g, 'iNNfo/')
    .replace(/(?<![A-Za-z0-9:])[A-Za-z]:[\\/][^"'\n]*?[\\/]node_modules[\\/]/g, 'node_modules/')
    .replace(/(?<![A-Za-z0-9:])[A-Za-z]:[\\/][^"'\n]*?[\\/]iNNfo[\\/]/g, 'iNNfo/')
}

const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex')

async function main() {
  const opts = parseArgs(process.argv.slice(2))
  const lock = JSON.parse(fs.readFileSync(LOCK_FILE, 'utf8'))
  const target = opts.out && !opts.check ? opts.out : path.join(SKILL_DIR, lock.output)
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'nn-core-mirror-'))
  try {
    if (opts.engineDir) {
      stageFromDir(opts.engineDir, work)
      console.log(`source: local engine dir ${opts.engineDir} (read only)`)
    } else {
      const { url, bytes } = await fetchTarball(lock)
      const got = sha256(bytes)
      if (opts.updateLock) {
        lock.engine.tarballSha256 = got
        fs.writeFileSync(LOCK_FILE, `${JSON.stringify(lock, null, 2)}\n`)
        console.log(`lock updated: ${got}`)
      } else if (got !== lock.engine.tarballSha256) {
        throw new Error(
          `tarball sha256 mismatch for ${lock.engine.tag}\n  expected ${lock.engine.tarballSha256}\n  got      ${got}\n  (${url})`,
        )
      }
      stageFromTarball(bytes, work)
      console.log(`source: ${lock.engine.repo}@${lock.engine.tag} (sha256 ${got.slice(0, 12)}…)`)
    }
    installToolchain(work, lock)
    const code = await render(work)
    if (opts.check) {
      const current = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : null
      if (current === code) {
        console.log(`core mirror up to date (${code.length} chars, sha256 ${sha256(code).slice(0, 12)})`)
        return 0
      }
      console.error(`core mirror DRIFT: ${path.relative(SKILL_DIR, target)} differs from a fresh build`)
      if (opts.keepTemp || process.env.NN_MIRROR_KEEP) {
        const dump = path.join(work, 'rebuilt.cjs')
        fs.writeFileSync(dump, code)
        console.error(`rebuilt copy kept at ${dump}`)
        opts.keepTemp = true
      }
      return 1
    }
    fs.writeFileSync(target, code, 'utf8')
    console.log(`wrote ${target} (${code.length} chars)`)
    return 0
  } finally {
    if (!opts.keepTemp) fs.rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
  }
}

main().then(
  (c) => process.exit(c),
  (e) => {
    console.error(e.message ?? e)
    process.exit(2)
  },
)
