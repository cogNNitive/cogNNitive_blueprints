/**
 * test/helpers/console-env.mjs
 *
 * A console test environment built only from the INSTALLED toolchain and the blueprint's own
 * devDependencies, with no engine checkout:
 *
 *  - jsdom          the skill package's pinned devDependency (skills/nn-conntent/package.json).
 *  - nnConsole      the runtime inside the installed `nn-console.bundle.js` (CONSOLE_DIR), evaluated
 *                   once into this process the way an exported page evaluates it.
 *  - slot codec     `encodeConsoleModel` / `decodeConsoleModelText` / `writeConsole` from the
 *                   installed `export-console.mjs`.
 *  - bootConsole    boots the runtime on a jsdom page carrying the same slots the exporter writes.
 */
import fs from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import vm from 'node:vm'

import { CONSOLE_DIR, SKILL_DIR, consoleImport } from './toolchain.mjs'

const { JSDOM } = createRequire(path.join(SKILL_DIR, 'package.json'))('jsdom')
export { JSDOM }

const exporter = await consoleImport('export-console.mjs')
export const { CONSOLE_MODEL_SLOT_TYPE, decodeConsoleModelText, encodeConsoleModel, writeConsole } =
  exporter

/** Node's compression streams stand in for the browser's, which jsdom lacks. */
export function lendCompressionStreams(window) {
  window.Response = Response
  window.DecompressionStream = DecompressionStream
  window.CompressionStream = CompressionStream
}

function setGlobalStorage(value) {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value })
}

// The bundle is a browser script: give it a window first, then evaluate it as a classic script
// in this context (no auto-boot), which defines `nnConsole` and `nnIcons` as globals.
const seed = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost' })
globalThis.__innfoNoAutoBoot = true
globalThis.window = seed.window
globalThis.document = seed.window.document
globalThis.CustomEvent = seed.window.CustomEvent
setGlobalStorage(seed.window.localStorage)
vm.runInThisContext(fs.readFileSync(path.join(CONSOLE_DIR, 'nn-console.bundle.js'), 'utf8'), {
  filename: 'nn-console.bundle.js',
})
export const nnConsole = globalThis.nnConsole
if (!nnConsole || typeof nnConsole.boot !== 'function')
  throw new Error(`${CONSOLE_DIR}/nn-console.bundle.js did not define nnConsole.boot`)

/** The `<script>` element markup for an nn-model slot holding `model`. */
export function modelSlotMarkup(model) {
  return `<script type="${CONSOLE_MODEL_SLOT_TYPE}" id="nn-model">${encodeConsoleModel(model)}</script>`
}

/** The decoded payload JSON text of a document's nn-model slot ('' when empty). */
export function decodedModelTextOf(document) {
  const el = document.getElementById('nn-model')
  return el ? decodeConsoleModelText(el.textContent) : ''
}

/** Boots the console on a fresh jsdom page; mirrors the exported page's slots. */
export function bootConsole({
  registry,
  model,
  schema,
  config,
  url = 'http://localhost',
  before,
  viewData,
  drafts,
} = {}) {
  const schemaSlot = schema || { concepts: [{ name: 'Fleet' }] }
  const configSlot = config || { needs: ['feedback-export'] }
  const viewDataSlot =
    viewData === undefined
      ? ''
      : `<script type="application/json" id="nn-view-data">${JSON.stringify(viewData)}</script>`
  const dom = new JSDOM(
    `<!doctype html><html><head></head><body>
      <div id="nn-layout">
        <nav id="nn-rail"></nav>
        <header id="nn-feedback-banner"></header>
        <main>
          <div class="nn-toolbar">
            <input id="nn-search" type="search" />
            <div id="nn-filter-facets"></div>
            <div id="nn-active-filters"></div>
          </div>
          <div id="nn-doc"></div>
          <div id="nn-content"></div>
          <div id="nn-matrices"></div>
        </main>
      </div>
      <script type="application/json" id="nn-config">${JSON.stringify(configSlot)}</script>
      <script type="application/json" id="nn-schema">${JSON.stringify(schemaSlot)}</script>
      ${modelSlotMarkup(model)}
      <script type="application/json" id="nn-drafts">${JSON.stringify(drafts || {})}</script>
      ${viewDataSlot}
    </body></html>`,
    { url },
  )
  global.window = dom.window
  global.document = dom.window.document
  global.CustomEvent = dom.window.CustomEvent
  setGlobalStorage(dom.window.localStorage)
  if (before) before(dom.window.document)
  const modelText = decodedModelTextOf(dom.window.document)
  const res = nnConsole.boot(dom.window.document, registry ? { registry, modelText } : { modelText })
  return { dom, document: dom.window.document, res }
}
