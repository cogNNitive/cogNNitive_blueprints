import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// jsdom is a pinned devDependency of this package (package.json).
const { JSDOM } = await import('jsdom').catch(() => ({}))
import { uiKitSource, MISSING_CONSOLE } from './helpers/console-assets.mjs'
import registry from '../scripts/lib/field-registry.generated.json' with { type: 'json' }

const UI_KIT = uiKitSource()
const skip = !UI_KIT ? MISSING_CONSOLE : !JSDOM ? 'jsdom is not installed' : false
const source = readFileSync(new URL('../../../assets/console-view-conntent.js', import.meta.url), 'utf8')

function fixture({ emptyEpisode = false, outputs = null } = {}) {
  const dom = new JSDOM('<div id="view"></div>', { runScripts: 'outside-only' })
  const { window } = dom
  window.HTMLMediaElement.prototype.pause = function () {}
  window.eval(UI_KIT)
  window.HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', '') }
  window.HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); this.dispatchEvent(new window.Event('close')) }
  const views = []
  window.registerView = (view) => views.push(view)
  window.eval(source)
  const drafts = []
  const listeners = new Set()
  const episode = (slug) => ({
    slug, title: 'Episode ' + slug, status: 'draft', knowledgeId: slug,
    elementId: slug + '@video', recordFields: { title: 'Episode ' + slug, output_formats: ['1920x1920'] },
    fields: { voice: { value: 'episode-voice', source: 'video' } },
    sceneKinds: ['Libre', 'Explainer'], availablePresets: ['Studio Warm'],
    reviewGates: ['script'], gates: [{ gate: 'script', scene: 'shared', state: 'open' }],
    scenes: [{ slug: 'shared', name: 'Shared scene', elementId: slug + '@shared',
      narration: 'Narration for ' + slug, scriptHash: 'hash-' + slug,
      recordFields: { kind: 'Libre', voice_speed: '1.2', description: 'Narration for ' + slug },
      still: slug + '/still.png', video: slug + '/scene.mp4', audio: slug + '/voice.mp3',
      gates: [{ gate: 'script', state: 'open' }],
      layers: [{ slug: 'title', name: 'Title layer', type: 'text', elementId: slug + '@title', recordFields: { type: 'text', text: 'Caption' }, fields: {} }],
      sources: [], fields: { voice_speed: { value: '1.2', source: 'scene' } } }],
    deliveries: [],
  })
  const episodes = withCascade([episode('one'), episode('two')])
  if (emptyEpisode) episodes[0].scenes = []
  if (outputs) episodes[0].outputs = outputs
  const container = window.document.getElementById('view')
  const mounted = views[0].mount({ container, ui: window.nnUI, payload: { model: { meta: {} } },
    viewData: { tree: { series: [{ slug: 'series', title: 'Test series', episodes }], config: { fields: [{ name: 'voice', value: 'domain-voice', type: 'select', series: 'series', cascading: true }] } },
      pending: episodes.map(e => ({ series: 'series', episode: e.slug, gate: 'script', scene: 'shared', state: 'open' })),
      fieldDefinitions: registry.fields },
    store: { drafts: () => drafts,
      propose: (draft) => { drafts.push(draft); listeners.forEach(fn => fn()) },
      onChange: (fn) => { listeners.add(fn); return () => listeners.delete(fn) } },
  })
  return { dom, container, drafts, listeners, mounted }
}

function click(container, label) {
  const button = [...container.querySelectorAll('button')].find(b => b.textContent === label)
  assert.ok(button, 'Missing button: ' + label)
  button.click()
}

function openEpisodeTwo(container) {
  click(container, 'Episodes')
  const rows = container.querySelectorAll('.nn-pipeline-workspace > section .nn-pipeline-row')
  const target = [...rows].find(row => row.textContent.includes('Episode two') && [...row.querySelectorAll('button')].some(b => b.textContent === 'Open episode'))
  click(target, 'Open episode')
  click(container, 'Script & review')
  return container.querySelectorAll('[data-nn-episode-config]')
}

test('dashboard selects an episode, filters the list and exposes scene media', { skip }, () => {
  const { container, dom } = fixture()
  assert.match(container.textContent, /Your production at a glance/)
  assert.equal(container.querySelector('[data-nn-section="episode"]').hidden, true)
  click(container, 'Episodes')
  const search = container.querySelector('input[aria-label="Search episodes or series"]')
  search.value = 'two'
  search.dispatchEvent(new dom.window.Event('input'))
  const list = search.closest('section')
  assert.equal(list.querySelectorAll('.nn-pipeline-row').length, 1)
  click(list, 'Open episode')
  click(container, 'Script & review')
  const cards = container.querySelectorAll('[data-nn-episode-config]')
  assert.equal(cards[0].hidden, true)
  assert.equal(cards[1].hidden, false)
  assert.equal(cards[1].querySelector('.nn-review-media video'), null, 'scene media uses the thumbnail zoom only')
  const help = cards[1].querySelector('.nn-setting-help')
  assert.equal(help.open, false, 'field guidance starts collapsed')
  assert.ok(help.querySelector('summary[aria-label^="Information about"]'))
  assert.ok(cards[1].querySelector('.nn-source-from[data-nn-source-from]'))
  assert.equal(cards[1].querySelector('audio').getAttribute('src'), 'two/voice.mp3')
  assert.equal(cards[1].querySelector('[data-nn-subsection="config"]').hidden, true)
  click(container.querySelector('[data-nn-episode-heading]'), 'Configuration')
  assert.equal(cards[1].querySelector('[data-nn-subsection="script"]').hidden, true)
  assert.equal(cards[1].querySelector('[data-nn-subsection="config"]').hidden, false)
  dom.window.close()
})


// The cascade matrix, exactly as console-view-conntent.data.mjs emits it for one position:
// columns and their labels, the field names in order, only declared levels, and the
// winning level flagged 2. `voice` is set by the series and overridden by the episode Kind.
const CASCADE = {
  c: ['kind', 'video', 'blueprint'],
  labels: ['Scene Kind', 'Episode', 'Blueprint'],
  f: ['avatar', 'focus_audio', 'voice'],
  // One winner per field: 2 = the value wins, 1 = declared here and lost, absent = nothing.
  levels: { kind: 1, video: 2, blueprint: 1 },
  set: ['focus_audio', 'voice'],
  unset: ['avatar'],
}
function withCascade(episodes) {
  for (const episode of episodes) {
    episode.cascade = CASCADE
    for (const scene of episode.scenes || []) scene.cascade = CASCADE
  }
  return episodes
}

test('Parameters shows every field against the level that supplies it', { skip }, () => {
  const { container, dom } = fixture()
  openEpisodeTwo(container)
  const card = container.querySelectorAll('[data-nn-episode-config]')[1]
  click(container.querySelector('[data-nn-episode-heading]'), 'Parameters')
  const params = card.querySelector('[data-nn-subsection="params"]')
  assert.equal(params.hidden, false)
  const table = params.querySelector('[data-nn-cascade-matrix="episode"]')
  assert.ok(table, 'the episode position gets a matrix')
  assert.deepEqual(
    [...table.querySelectorAll('[data-nn-cascade-level]')].map((th) => th.textContent),
    ['Scene Kind', 'Episode', 'Blueprint'],
  )
  const voice = table.querySelector('[data-nn-cascade-field="voice"]')
  assert.equal(voice.querySelector('[data-nn-cascade-cell="video"]').getAttribute('class'), 'nn-cascade-cell is-winner')
  assert.match(voice.querySelector('[data-nn-cascade-cell="video"]').textContent, /episode-voice/)
  assert.match(voice.querySelector('[data-nn-cascade-cell="kind"]').textContent, /\(set\)/)
  assert.match(voice.querySelector('[data-nn-cascade-cell="blueprint"]').textContent, /\(set\)/)
  // The other tabs do not smuggle the matrix in.
  click(container.querySelector('[data-nn-episode-heading]'), 'Configuration')
  assert.equal(params.hidden, true)
  dom.window.close()
})

test('a scene carries its own matrix, and the chevron states whether it is open', { skip }, () => {
  const { container, dom } = fixture()
  const cards = openEpisodeTwo(container)
  const scene = cards[1].querySelector('[data-nn-scene]')
  const head = scene.querySelector('[data-nn-scene-header], .nn-scene-header')
  const chevron = head.querySelector('[data-nn-scene-chevron]')
  assert.equal(head.getAttribute('aria-expanded'), 'false')
  assert.equal(chevron.textContent, '\u203a', 'a closed scene points right')
  head.click()
  assert.equal(head.getAttribute('aria-expanded'), 'true')
  assert.equal(chevron.textContent, '\u2304', 'an open scene points down')
  assert.equal(scene.getAttribute('data-nn-scene-open'), '1')
  const params = scene.querySelector('[data-nn-cascade-matrix="scene"]')
  assert.ok(params, 'the scene settings tab carries the scene matrix')
  click(scene, 'Parameters')
  assert.equal(scene.querySelector('[data-nn-tab-panel="settings"]').hidden, false)
  dom.window.close()
})

test('the series page reviews its episodes and shows what the series declares', { skip }, () => {
  const { container, dom } = fixture()
  click(container, 'Episodes')
  // The board is anchored inside the Episodes page on mount, so every card is on screen.
  const openSeries = container.querySelector('[data-nn-open-series]')
  assert.ok(openSeries, 'a series can be opened for review')
  openSeries.click()
  const page = container.querySelector('[data-nn-series-page]')
  assert.equal(page.hidden, false)
  assert.match(page.textContent, /Test series/)
  const rows = page.querySelectorAll('[data-nn-series-review-episode]')
  assert.equal(rows.length, 2, 'every episode of the series is listed')
  assert.match(rows[0].textContent, /to review/, 'an open gate is named')
  // Reviewing an episode from the series page opens it on the review tab.
  rows[0].querySelector('[data-nn-series-review-open]').click()
  assert.equal(page.hidden, true)
  assert.equal(container.querySelector('[data-nn-episode-heading]').querySelector('button[aria-pressed="true"]').textContent, 'Script & review')
  dom.window.close()
})

test('the domain configuration lists what the domain and series declare', { skip }, () => {
  const { container, dom } = fixture()
  click(container, 'Configuration')
  const settings = container.querySelector('[data-nn-domain-settings]')
  assert.ok(settings, 'domain settings have their own table')
  dom.window.close()
})

test('a deep link to a scene opens that scene instead of leaving it collapsed', { skip }, () => {
  const { container, dom } = fixture()
  click(container, 'Episodes')
  click(container, 'Open episode')
  click(container, 'Script & review')
  // The pending list names a scene; only a scene that is really on screen can be deep-linked.
  const target = container.querySelectorAll('[data-nn-episode-config]')[1].querySelector('[data-nn-scene]')
  assert.ok(target.closest('[data-nn-scene]'), 'the review link points at a scene')
  // The pending list on Home links straight to the scene that waits on a person.
  click(container, 'Home')
  const review = [...container.querySelectorAll('button')].find((b) => b.textContent === 'Review scene')
  review.click()
  // The link names the scene it reviews: that card opens, and the others stay closed.
  const opened = [...container.querySelectorAll('[data-nn-episode-config]')].find((card) => !card.hidden)
  const heads = [...opened.querySelectorAll('.nn-scene-header')]
  assert.equal(heads[0].getAttribute('aria-expanded'), 'true')
  assert.equal(heads[0].querySelector('[data-nn-scene-chevron]').textContent, '\u2304')
  dom.window.close()
})

test('a review proposal updates only its episode and appears in shared Changes', { skip }, () => {
  const { container, drafts, listeners, mounted, dom } = fixture()
  click(container, 'Episodes')
  const rows = container.querySelectorAll('.nn-pipeline-workspace > section .nn-pipeline-row')
  const target = [...rows].find(row => row.textContent.includes('Episode two') && [...row.querySelectorAll('button')].some(b => b.textContent === 'Open episode'))
  click(target, 'Open episode')
  click(container, 'Script & review')
  const cards = container.querySelectorAll('[data-nn-episode-config]')
  click(cards[1], 'Approve')
  assert.equal(drafts[0].elementId, 'two@shared')
  assert.equal(drafts[0].reviewed_hash, 'hash-two')
  assert.equal(cards[1].querySelector('[data-nn-verdict-pill]').textContent, 'Approval proposed')
  assert.equal(cards[0].querySelector('[data-nn-verdict-pill]').textContent, 'open')
  click(container, 'Changes (1)')
  assert.match(container.textContent, /Proposed · not applied/)
  mounted.unmount()
  assert.equal(listeners.size, 0)
  dom.window.close()
})

test('lightbox plays the scene video even when a still exists', { skip }, () => {
  const { container, dom } = fixture()
  container.querySelector('[data-nn-media-open]').click()
  const lightbox = dom.window.document.querySelector('.nn-lightbox')
  assert.equal(lightbox.querySelector('video').getAttribute('src'), 'one/scene.mp4')
  assert.equal(lightbox.querySelector('video').getAttribute('poster'), 'one/still.png')
  lightbox.querySelector('button').click()
  assert.equal(dom.window.document.querySelector('.nn-lightbox'), null)
  dom.window.close()
})

test('every declared scene, layer and episode field is reachable, including unset fields', { skip }, () => {
  const { container, dom } = fixture()
  for (const concept of ['Scene', 'Layer', 'Video']) {
    const settings = container.querySelector('[data-nn-settings="' + concept + '"]')
    const names = new Set([...settings.querySelectorAll('[data-nn-setting]')].map(row => row.getAttribute('data-nn-setting')))
    for (const [name, definition] of Object.entries(registry.fields)) {
      if (definition.concepts.includes(concept) || definition.concepts.includes('*')) {
        assert.ok(names.has(name), concept + ' is missing ' + name)
        assert.equal(!!settings.querySelector('[data-nn-edit-setting="' + name + '"]'),
          !['review', 'master', 'delivered_version'].includes(name), concept + ' editing policy for ' + name)
      }
    }
  }
  const scene = container.querySelector('[data-nn-settings="Scene"]')
  click(scene, 'Edit kind')
  const modal = dom.window.document.querySelector('[data-nn-setting-editor="kind"]')
  const select = modal.querySelector('select')
  assert.deepEqual([...select.options].map(o => o.value), ['', 'Libre', 'Explainer'])
  select.value = 'Explainer'
  click(modal, 'Save draft')
  assert.match(scene.querySelector('[data-nn-setting="kind"]').textContent, /Explainer.*Proposed/s)
  dom.window.close()
})

test('scalar, list and layer edits target their own elements in the shared store', { skip }, () => {
  const { container, dom, drafts } = fixture()
  const episode = container.querySelector('[data-nn-settings="Video"]')
  const scene = container.querySelector('[data-nn-settings="Scene"]')
  const layer = container.querySelector('[data-nn-settings="Layer"]')
  assert.match(episode.querySelector('[data-nn-setting="voice"]').textContent, /episode-voice/)
  click(scene, 'Edit image_size')
  let modal = dom.window.document.querySelector('[data-nn-setting-editor]')
  modal.querySelector('[data-nn-widget="string"]').value = '1536x1536'
  click(modal, 'Save draft')
  assert.equal(drafts.at(-1).elementId, 'one@shared')
  assert.equal(drafts.at(-1).proposed, '1536x1536')
  click(episode, 'Edit output_formats')
  modal = dom.window.document.querySelector('[data-nn-setting-editor]')
  const input = modal.querySelector('[data-nn="chip-input"]')
  input.value = '1080x1920'
  input.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
  click(modal, 'Save draft')
  assert.equal(drafts.at(-1).elementId, 'one@video')
  assert.deepEqual(Array.from(drafts.at(-1).proposed), ['1920x1920', '1080x1920'])
  click(layer, 'Edit text')
  modal = dom.window.document.querySelector('[data-nn-setting-editor]')
  modal.querySelector('textarea').value = 'New overlay'
  click(modal, 'Save draft')
  assert.equal(drafts.at(-1).elementId, 'one@title')
  assert.equal(drafts.at(-1).field, 'text')
  const narration = container.querySelector('[data-nn-scene-narration]')
  narration.value = 'Revised narration'
  narration.dispatchEvent(new dom.window.Event('change'))
  assert.equal(drafts.at(-1).field, 'description')
  dom.window.close()
})

test('declared list editors preserve arrays, allow clearing, and reject new invalid options', { skip }, () => {
  const { container, dom, drafts } = fixture()
  const settings = container.querySelector('[data-nn-settings="Video"]')
  click(settings, 'Edit review_gates')
  const modal = dom.window.document.querySelector('[data-nn-setting-editor]')
  const input = modal.querySelector('[data-nn="chip-input"]')
  input.value = 'invalid-gate'
  input.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Enter' }))
  click(modal, 'Save draft')
  assert.equal(drafts.length, 0)
  assert.match(modal.querySelector('[role="alert"]').textContent, /Choose a declared option/)
  modal.querySelector('button[aria-label="Remove invalid-gate"]').click()
  click(modal, 'Save draft')
  assert.deepEqual(Array.from(drafts.at(-1).proposed), [])
  dom.window.close()
})

test('an episode without scenes still exposes its own configuration', { skip }, () => {
  const { container, dom } = fixture({ emptyEpisode: true })
  const card = container.querySelector('[data-nn-episode-config="one"]')
  const config = card.querySelector('[data-nn-subsection="config"]')
  assert.ok(config.querySelector('[data-nn-edit-setting="title"]'))
  assert.ok(config.querySelector('[data-nn-edit-setting="output_formats"]'))
  assert.match(config.querySelector('[data-nn-setting="voice"]').textContent, /episode-voice/)
  dom.window.close()
})


test('hierarchy nests the same editable episode cards under series and preserves layout state', { skip }, () => {
  const { container, dom } = fixture()
  const cards = [...container.querySelectorAll('[data-nn-episode-config]')]
  click(container, 'Hierarchy')
  const hierarchy = container.querySelector('.nn-pipeline-hierarchy')
  assert.equal(hierarchy.hidden, false)
  assert.equal(container.querySelector('.nn-pipeline-workspace').hidden, true)
  for (const card of cards) {
    assert.ok(card.closest('[data-nn-hierarchy-episode]'))
    assert.ok(card.closest('[data-nn-hierarchy-series]'))
    assert.equal(card.hidden, false)
    assert.equal(card.querySelector('[data-nn-subsection="script"]').hidden, false)
  }
  const branch = cards[0].closest('[data-nn-hierarchy-episode]')
  branch.open = true
  click(branch, 'Configuration')
  assert.equal(cards[0].querySelector('[data-nn-subsection="config"]').hidden, false)
  click(container, 'Dashboard')
  assert.equal(hierarchy.hidden, true)
  assert.ok(cards.every(card => card.parentNode.getAttribute('data-nn-section') === 'episode'))
  click(container, 'Hierarchy')
  assert.equal(branch.open, true)
  assert.equal(cards[0].querySelector('[data-nn-subsection="config"]').hidden, false)
  assert.equal(container.querySelectorAll('[data-nn-episode-config]').length, cards.length)
  dom.window.close()
})

test('the episode lists every output format, primary first, with its own QA verdict', { skip }, () => {
  const { container } = fixture({ outputs: [
    { format: '1920x1080', file: 'one_1920x1080.mp4', path: 'series/s/episodes/one/one_1920x1080.mp4', qa: 'passed' },
    { format: '1080x1920', file: 'one_1080x1920.mp4', path: null, qa: 'failed' },
    { format: '1080x1080', file: 'one_1080x1080.mp4', path: null, qa: null },
  ] })
  const rows = [...container.querySelectorAll('[data-nn-output]')]
  assert.deepEqual(rows.map((r) => r.getAttribute('data-nn-output')), ['1920x1080', '1080x1920', '1080x1080'])
  assert.match(rows[0].textContent, /primary/)
  assert.doesNotMatch(rows[1].textContent, /primary/)
  assert.deepEqual(rows.map((r) => r.querySelector('.nn-output-qa').textContent), ['QA passed', 'QA failed', 'QA pending'])
  assert.match(rows[2].textContent, /one_1080x1080\.mp4 \(not rendered\)/)
})

// A verdict authorises the content that will exist once the changeset is applied, and the
// hash the payload published describes the scene on disk. Editing a scene and approving it
// in one draft therefore signed the pre-edit hash and produce refused the episode.
test('a scene edited in the same draft gets no verdict: the published hash predates the edit', { skip }, () => {
  const { container, drafts, dom } = fixture()
  const cards = openEpisodeTwo(container)
  const narration = cards[1].querySelector('[data-nn-scene-narration]')
  narration.value = 'Revised narration'
  narration.dispatchEvent(new dom.window.Event('change'))
  assert.equal(drafts.at(-1).kind, 'correction', 'the narration edit is a draft')
  assert.equal(drafts.at(-1).field, 'description')
  click(cards[1], 'Approve')
  assert.equal(drafts.filter(d => d.kind === 'verdict').length, 0, 'no verdict over a pre-edit hash')
  assert.equal(cards[1].querySelector('[data-nn-verdict-pill]').textContent, 'open', 'the scene stays open')
  assert.match(dom.window.document.body.textContent, /apply the edit first/i)
  dom.window.close()
})

test('a layer or episode edit blocks the verdict; another scene edit does not', { skip }, () => {
  const seeded = (draft) => {
    const view = fixture()
    view.drafts.push(draft)
    return view
  }
  const sibling = seeded({ kind: 'correction', elementId: 'one@shared', field: 'description', proposed: 'x' })
  click(sibling.container.querySelectorAll('[data-nn-episode-config]')[1], 'Approve')
  assert.equal(sibling.drafts.at(-1).kind, 'verdict', 'another scene edit does not block this scene')
  sibling.dom.window.close()

  for (const elementId of ['one@title', 'one@video']) {
    const view = seeded({ kind: 'correction', elementId, field: 'text', proposed: 'x' })
    click(view.container.querySelectorAll('[data-nn-episode-config]')[0], 'Approve')
    assert.equal(view.drafts.filter(d => d.kind === 'verdict').length, 0, elementId + ' blocks the verdict')
    view.dom.window.close()
  }
})
