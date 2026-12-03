#!/usr/bin/env node

/**
 * test/helpers/nn-mcp-session.mjs
 *
 * A minimal stdio client for the installed `nn-mcp`, so a test can exercise the real
 * procedure tools instead of a stub. The server loads the blueprints it needs from disk,
 * so a throwaway domain that carries `domaiNN_NN.md` plus the procedure documents is
 * enough: nothing is downloaded and nothing is written outside that temporary domain.
 */

import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
/** The blueprint package: `tests/repo/test/helpers` sits four levels below it. */
const BLUEPRINT = path.resolve(HERE, '..', '..', '..', '..')

const SERVER = path.join(os.homedir(), '.agents', 'mcp', 'nn-mcp.bundle.js')
const PROTOCOL = '2024-11-05'
const START_TIMEOUT_MS = 30_000
const CALL_TIMEOUT_MS = 60_000

/**
 * Copies each procedure document into `<domain>/<its basename>` so the listing sees them. A
 * source that does not exist stands for a document the procedure test withholds on purpose (a
 * missing approval step, a missing engine command), so it is skipped instead of failing.
 */
export function materializeProcedures(dir, procedures) {
  for (const source of Object.values(procedures)) {
    // `source` is blueprint-relative, sometimes carrying the blueprint's own prefix
    // (`bluepriNNts/coNNtent/procedures/...`) and sometimes not (`procedures/...`).
    const name = source.replace(/^bluepriNNts[/\\]coNNtent[/\\]/, '')
    const candidates = [path.resolve(BLUEPRINT, name), path.resolve(BLUEPRINT, source)]
    const file = candidates.find((candidate) => fs.existsSync(candidate))
    if (!file) continue
    // A procedure is only visible from the domain's `procedures/` folder, which is where the
    // listing looks; the basename keeps the document's own name.
    const target = path.join(dir, 'procedures', path.basename(file))
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.copyFileSync(file, target)
  }
}

/**
 * Starts `nn-mcp` against a temporary domain carrying `procedures`, and returns a session whose
 * `call(name, args)` resolves to the tool's JSON payload (the text content, parsed) with an
 * `ok` field, exactly as the tools answer. `close()` stops the server and deletes the domain.
 *
 * `domainDir` serves an EXISTING domain instead (a workspace a test already built): nothing is
 * written into it here, and `close()` leaves it in place for the test to clean up.
 */
export async function openSession({ procedures = {}, domainDir = null } = {}) {
  if (!fs.existsSync(SERVER)) {
    throw new Error(`nn-mcp is not installed at ${SERVER}; the procedure tests need it`)
  }
  const owned = !domainDir
  const dir = owned ? fs.mkdtempSync(path.join(os.tmpdir(), 'nn-mcp-session-')) : path.resolve(domainDir)
  if (owned) {
    fs.writeFileSync(path.join(dir, 'domaiNN_NN.md'), '---\nlevel: 3\n---\n\n# NN Domain\n', 'utf8')
  }
  materializeProcedures(dir, procedures)

  const child = spawn(process.execPath, [SERVER], {
    cwd: dir,
    env: { ...process.env, INNFO_DOMAIN_DIR: dir },
    stdio: ['pipe', 'pipe', 'pipe'],
  })

  const pending = new Map()
  let nextId = 0
  let stderr = ''
  let buffer = ''

  child.stderr.on('data', (chunk) => {
    stderr += chunk.toString()
  })

  child.stdout.on('data', (chunk) => {
    buffer += chunk.toString()
    let newline = buffer.indexOf('\n')
    while (newline >= 0) {
      const line = buffer.slice(0, newline).trim()
      buffer = buffer.slice(newline + 1)
      if (line) settle(JSON.parse(line))
      newline = buffer.indexOf('\n')
    }
  })

  function settle(message) {
    if (message.id === undefined || message.id === null) return
    const entry = pending.get(message.id)
    if (!entry) return
    pending.delete(message.id)
    clearTimeout(entry.timer)
    if (message.error) {
      entry.reject(new Error(`nn-mcp error: ${JSON.stringify(message.error)}`))
      return
    }
    const payload = message.result?.content?.find((part) => part.type === 'text')?.text
    if (payload === undefined) {
      entry.resolve(message.result ?? null)
      return
    }
    const value = JSON.parse(payload)
    entry.resolve(value && typeof value === 'object' ? { ok: true, ...value } : value)
  }

  function request(method, params, timeoutMs = CALL_TIMEOUT_MS) {
    return new Promise((resolve, reject) => {
      const id = ++nextId
      const timer = setTimeout(() => {
        pending.delete(id)
        reject(new Error(`nn-mcp did not answer ${method} in ${timeoutMs} ms: ${stderr}`))
      }, timeoutMs)
      pending.set(id, { resolve, reject, timer })
      child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`)
    })
  }

  const exited = new Promise((resolve) => child.once('exit', resolve))
  await request('initialize', {
    protocolVersion: PROTOCOL,
    capabilities: {},
    clientInfo: { name: 'nn-mcp-session', version: '1' },
  }, START_TIMEOUT_MS)
  child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })}\n`)

  return {
    dir,
    call: (name, args = {}) => request('tools/call', { name, arguments: args }),
    async close() {
      child.stdin.end()
      const timer = setTimeout(() => child.kill(), 5_000)
      await exited
      clearTimeout(timer)
      if (owned) fs.rmSync(dir, { recursive: true, force: true })
    },
  }
}
