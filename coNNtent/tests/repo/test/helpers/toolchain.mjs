/**
 * test/helpers/toolchain.mjs
 *
 * Where a blueprint test finds things, with no assumption about the engine monorepo layout:
 *
 *  - BLUEPRINT      the blueprint root (this file sits four levels below it).
 *  - CONSOLE_DIR    the installed console toolchain: INNFO_CONSOLE_DIR, else ~/.agents/console.
 *  - NN_MCP_BUNDLE  the installed nn-mcp bundle (~/.agents/mcp/nn-mcp.bundle.js).
 *  - ENGINE_DIR     an optional engine checkout, only from NN_ENGINE_DIR. Tests that can only run
 *                   against engine sources (its console runtime, jsdom, provenance library, catalogs)
 *                   skip with a clear reason when it is absent; they never fail for it.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import nodeTest from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
export const BLUEPRINT = path.resolve(HERE, '..', '..', '..', '..')
export const SKILL_DIR = path.join(BLUEPRINT, 'skills', 'nn-conntent')
export const TESTS_REPO = path.join(BLUEPRINT, 'tests', 'repo')

export const CONSOLE_DIR = process.env.INNFO_CONSOLE_DIR
  ? path.resolve(process.env.INNFO_CONSOLE_DIR)
  : path.join(os.homedir(), '.agents', 'console')
export const NN_MCP_BUNDLE = path.join(os.homedir(), '.agents', 'mcp', 'nn-mcp.bundle.js')

const engineEnv = process.env.NN_ENGINE_DIR ? path.resolve(process.env.NN_ENGINE_DIR) : null
export const ENGINE_DIR = engineEnv && fs.existsSync(engineEnv) ? engineEnv : null

/** A skip reason (string) when there is no engine checkout, else false. */
export const engineSkip = ENGINE_DIR
  ? false
  : 'needs an engine checkout: set NN_ENGINE_DIR=<path to a cogNNitive checkout> to run it'

export const toUrl = (file) => pathToFileURL(file).href
/** Dynamic import of a file inside the engine checkout (only call when ENGINE_DIR is set). */
export const engineImport = (rel) => import(toUrl(path.join(ENGINE_DIR, rel)))
/** Dynamic import of a file inside the installed console toolchain. */
export const consoleImport = (rel) => import(toUrl(path.join(CONSOLE_DIR, rel)))

/** `test` that is skipped as a whole when the engine checkout is absent. */
export function engineTest(name, opts, fn) {
  if (typeof opts === 'function') return nodeTest(name, { skip: engineSkip }, opts)
  return nodeTest(name, { ...opts, skip: opts?.skip ?? engineSkip }, fn)
}
