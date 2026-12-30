/* coNNtent/assets/console-view-conntent.js — Video Studio (replaces the legacy Pipeline view),
   rendered over the console's shared element sheets (Video, Series, Scene, Layer, Preset).

   Workflow: Pending (open gates) — Domain (platform, catalog, cascade settings) — Series
   (board of episodes) — Episode (Overview, Script & review, Parameters, Configuration,
   Deliveries). Edits go through the shared store (`ctx.store.propose`); the view never
   writes a model, a changeset or a gate verdict. */

/* global registerView */
;(function () {
  'use strict'

  registerView({
    id: 'conntent',
    title: 'Video Studio',
    icon: 'play',
    order: 15,
    kind: 'editable',
    mount: function (ctx) {
      var doc = ctx.container.ownerDocument
      var wholeMap = (ctx.payload && ctx.payload.viewData) || {}
      var viewData = (ctx.viewData && ctx.viewData.tree ? ctx.viewData : null) || wholeMap.conntent || (ctx.viewData && ctx.viewData.conntent) || ctx.viewData || {}
      var data = viewData.tree || { series: [] }
      var seriesList = Array.isArray(data.series) ? data.series : []
      var pending = Array.isArray(viewData.pending) ? viewData.pending : []
      var domainFields = (data.config && data.config.fields) || []
      var elementCatalog = Array.isArray(ctx.payload && ctx.payload.model && ctx.payload.model.elements)
        ? ctx.payload.model.elements
        : []
      var meta = (ctx.payload && ctx.payload.meta) || ((ctx.payload && ctx.payload.model && ctx.payload.model.meta) || {})

      var state = { page: 'Pending', series: null, episode: null, tab: 'Overview', scene: null }

      var container = ctx.container
      container.innerHTML = ''
      container.classList.add('nn-pipeline2-view')
      var root = el('div', 'nn-pipeline2-dashboard')
      container.appendChild(root)

      function el(tag, className, text) {
        var node = doc.createElement(tag)
        if (className) node.className = className
        if (text !== undefined && text !== null) node.textContent = String(text)
        return node
      }
      function prop(obj, key) {
        return obj && obj[key] !== undefined && obj[key] !== null ? obj[key] : ''
      }
      function formatValue(value) {
        if (value === undefined || value === null || value === '') return '—'
        if (Array.isArray(value)) return value.join(', ')
        if (typeof value === 'object') {
          if ('value' in value) return formatValue(value.value)
          return Object.keys(value).map(function (k) { return k + '=' + formatValue(value[k]) }).join(' · ')
        }
        return String(value)
      }
      function fieldValue(subject, name) {
        var bag = (subject && subject.fields) || {}
        var entry = bag[name]
        if (entry !== undefined && entry !== null && typeof entry === 'object' && !Array.isArray(entry) && 'value' in entry) {
          return entry.value
        }
        if (entry !== undefined && entry !== null) return entry
        var rec = (subject && subject.recordFields) || {}
        return rec[name]
      }

      function modelRef(facts) {
        return (facts && (facts.modelId || facts.model)) || meta.modelId || meta.model || meta.domainId || 'coNNtent'
      }
      function unitKu(kind, ref) {
        if (ctx.ui && typeof ctx.ui.Ku === 'function') {
          var unit = ctx.ui.Ku(kind, ref, { doc: doc })
          // A static identity belongs inside headings and disclosures. Keep the
          // shared KU markup and styling while leaving its surrounding control usable.
          unit.querySelectorAll('.nn-ku-more, .nn-ku-actions, .nn-ku-change-pip').forEach(function (node) { node.remove() })
          return unit
        }
        var fallback = el('span', 'nn-ku', ref.label || ref.name || ref.id || kind)
        fallback.setAttribute('data-ku-kind', kind)
        return fallback
      }
      function unitBadges(concept, facts, label) {
        var group = el('div', 'nn-card-badges')
        var model = modelRef(facts)
        var id = facts && (facts.elementId || facts.slug || facts.id) || label
        group.appendChild(unitKu('section', { model: model, concept: concept, label: concept }))
        group.appendChild(unitKu('element', { model: model, id: id, concept: concept, label: label || (facts && (facts.title || facts.name || facts.slug)) || id }))
        return group
      }
      function elementMini(concept, facts, label, detail, status) {
        var model = modelRef(facts)
        var id = facts && (facts.elementId || facts.slug || facts.id) || label
        var name = label || (facts && (facts.title || facts.name || facts.slug)) || id
        var data = { id: id, name: name, concept: concept, conceptId: concept, modelId: model, meta: detail || '', status: status || '' }
        if (ctx.ui && typeof ctx.ui.ElementMini === 'function') {
          return ctx.ui.ElementMini(data, { doc: doc, modelId: model })
        }
        var fallback = el('div', 'nn-mini')
        fallback.appendChild(unitBadges(concept, facts, name))
        if (detail) fallback.appendChild(el('span', 'nn-mini-meta', detail))
        return fallback
      }
      function gridScroll(table) {
        var scroll = el('div', 'nn-grid-scroll')
        scroll.appendChild(table)
        return scroll
      }

      function toast(title, body) {
        try {
          if (ctx.ui && typeof ctx.ui.Toast === 'function') {
            var box = ctx.ui.Toast({ title: title, body: body }, { doc: doc, onClose: function () {} })
            setTimeout(function () {
              if (box && typeof box.close === 'function') box.close()
              if (box && typeof box.remove === 'function') box.remove()
            }, 6000)
          }
        } catch (e) { /* the toast is optional */ }
      }
      function showMessage(title, body) { toast(title, body) }

      // Mounts the console's sheet tabs (custom sheet first, generic last) for the element.
      // `element` is the model's own record: the sheet reads `unitData.fields` and builds
      // from it. An element not yet in the export's element catalog is matched by its
      // address (`elementId`, e.g. series/episode@scene) and completed from the facts.
      function recordFor(facts, concept) {
        if (!facts) return null
        var key = facts.elementId || ''
        // A fact row carries its fields as { name: { value, source } }; a sheet reads plain
        // { name: value }. Flatten without losing the nested source records.
        function flatten(bag) {
          var out = {}
          Object.keys(bag || {}).forEach(function (name) {
            var v = bag[name]
            out[name] = v !== null && typeof v === 'object' && !Array.isArray(v) && 'value' in v ? v.value : v
          })
          return out
        }
        // The model's element record for the same address wins: it is the unit the console
        // opens everywhere (fields already plain, location, relations resolved).
        if (key) {
          for (var i = 0; i < elementCatalog.length; i++) {
            var row = elementCatalog[i]
            if (row && (row.elementId === key || (row.id && row.id === key))) return row
          }
        }
        if (!key) return null
        var fields = flatten(facts.fields)
        Object.keys(facts.recordFields || {}).forEach(function (name) {
          if (fields[name] === undefined) fields[name] = facts.recordFields[name]
        })
        var out = {
          id: key,
          elementId: key,
          concept: concept,
          name: facts.name || facts.title || facts.slug || key,
          slug: facts.slug,
          fields: fields,
          recordFields: facts.recordFields || {},
        }
        if (concept === 'Scene') {
          out.description = facts.narration || ''
          out.relations = (facts.layers || []).map(function (l) {
            return { target: l.slug, targetLabel: l.name || l.slug, field: l.type }
          })
        }
        if (concept === 'Preset' && facts.name) out.fields.name = facts.name
        return out
      }

      function mountSheet(host, facts, concept) {
        var api = typeof window !== 'undefined' && window.nnConsole ? window.nnConsole : null
        if (!api || typeof api.elementSheetMount !== 'function' || !facts) return false
        var record = recordFor(facts, concept)
        if (!record) return false
        // The export facts carry root-relative `media`, `still` and `assetKind` paths the
        // console can load; the model's own `asset` is relative to the episode folder, so
        // the sheet must not build an <img> from it. Copy the facts onto the unit handed
        // over (not on the preserved catalog record object itself).
        if (concept === 'Layer') {
          record = Object.assign({}, record, {
            media: facts.media || null,
            still: facts.still || null,
            assetKind: facts.assetKind || null,
            assetPresent: facts.assetPresent === true,
          })
        }
        var mounter = api.elementSheetMount(doc, record)
        if (typeof mounter !== 'function') return false
        try {
          mounter(host)
          return true
        } catch (err) {
          host.appendChild(el('p', 'empty-state text-xs', 'Sheet failed: ' + (err && err.message ? err.message : err)))
          return false
        }
      }

      function showPage(page, series, episode, tab, scene) {
        state.page = page
        if (series !== undefined) state.series = series
        if (episode !== undefined) state.episode = episode
        if (tab !== undefined) state.tab = tab
        state.scene = scene !== undefined ? scene : null
        render()
        if (page === 'Episode' && state.scene) openScene(state.scene)
      }
      // Opening a scene means flipping the <details>; the CSS shows the body on [open].
      function openScene(slug) {
        var node = root.querySelector('[data-nn-scene="' + slug + '"]')
        if (!node) return
        node.open = true
      }
      function findSeries(slug) {
        for (var i = 0; i < seriesList.length; i++) if (seriesList[i].slug === slug) return seriesList[i]
        return null
      }
      function findEpisode(series, slug) {
        var eps = (series && series.episodes) || []
        for (var i = 0; i < eps.length; i++) if (eps[i].slug === slug) return eps[i]
        return null
      }

      // ------------------------------------------------------------- shared bits
      function gateLabel(gate) {
        var labels = { script: 'Script', preview: 'Preview', budget: 'Budget', daily_budget: 'Daily budget', qa: 'QA' }
        return labels[gate] || gate
      }
      function gateSummary(episode) {
        var states = (episode.gates || []).filter(function (g) { return g && g.gate !== 'qa' })
        var open = states.filter(function (g) { return g.state !== 'approved' })
        return { states: states, open: open, next: states.filter(function (g) { return g.state !== 'approved' })[0] || null }
      }
      function gateBadge(episode) {
        var summary = gateSummary(episode)
        if (!summary.states.length && !(episode.gates || []).length) return el('span', 'nn-p2-badge', 'no gates')
        if (summary.open.length) return el('span', 'nn-p2-badge nn-p2-badge--warn', summary.open.length + ' open')
        return el('span', 'nn-p2-badge nn-p2-badge--ok', 'approved')
      }
      function seriesBadge(series) {
        var open = 0
        ;(series.episodes || []).forEach(function (ep) { open += gateSummary(ep).open.length })
        var n = (series.episodes || []).length
        if (open) return el('span', 'nn-p2-badge nn-p2-badge--warn', open + ' open')
        return el('span', 'nn-p2-badge nn-p2-badge--ok', 'approved')
      }

      function nav() {
        var bar = el('div', 'nn-view-tabs nn-pipeline2-nav')
        ;[['Pending', 'Pending' + (pending.length ? ' (' + pending.length + ')' : '')],
          ['Domain', 'Domain'],
          ['Series', 'Series (' + seriesList.length + ')']].forEach(function (pair) {
          var b = el('button', 'nn-view-tab', pair[1])
          b.type = 'button'
          b.setAttribute('role', 'tab')
          b.setAttribute('data-nn-pipeline2-nav', pair[0])
          if (state.page === pair[0]) {
            b.setAttribute('aria-current', 'page')
            b.classList.add('active')
          }
          b.addEventListener('click', function () { showPage(pair[0], null, null, 'Overview', null) })
          bar.appendChild(b)
        })
        return bar
      }

      // ------------------------------------------------------------- Pending (home)
      function pendingView() {
        var host = el('section', 'nn-pipeline2-section')
        host.setAttribute('data-nn-section', 'pending')
        host.setAttribute('data-nn-home', '')
        host.appendChild(el('h2', null, 'Pending'))
        if (!pending.length) {
          host.appendChild(el('p', 'empty-state', 'Nothing waits on you. Every gate is approved or no episode has one open.'))
          return host
        }
        pending.forEach(function (item) {
          var row = el('article', 'nn-card nn-pipeline2-row')
          row.setAttribute('data-nn-gate', prop(item, 'gate'))
          row.setAttribute('data-nn-state', prop(item, 'state'))
          var series = findSeries(item.series)
          var episode = series && findEpisode(series, item.episode)
          var identityFacts = episode || { slug: prop(item, 'episode') }
          var identityLabel = episode
            ? episode.title || episode.slug
            : prop(item, 'series') + ' / ' + prop(item, 'episode')
          var identity = el('div', 'nn-pipeline2-grow nn-pipeline2-pending-identity')
          identity.appendChild(unitBadges('Video', identityFacts, identityLabel))
          identity.appendChild(el('span', 'nn-pipeline2-meta', gateLabel(prop(item, 'gate')) + (item.cause ? ' · ' + String(item.cause) : '')))
          row.appendChild(identity)
          row.appendChild(el('span', 'nn-p2-badge nn-p2-badge--warn', prop(item, 'state')))
          var open = el('button', 'nn-p2-btn nn-p2-btn--action', 'Review')
          open.type = 'button'
          open.addEventListener('click', function () {
            if (episode) showPage('Episode', series, episode, 'Script & review', item.scene || null)
          })
          row.appendChild(open)
          host.appendChild(row)
        })
        return host
      }

      // ------------------------------------------------------------- Domain
      function domainView() {
        var host = el('section', 'nn-pipeline2-section')
        host.setAttribute('data-nn-section', 'domain')
        host.appendChild(el('h2', null, 'Domain'))
        var episodeCount = seriesList.reduce(function (sum, s) { return sum + (s.episodes || []).length }, 0)
        var summary = el('div', 'nn-params-grid')
        ;[['Domain', String((meta.domain && meta.domain.title) || meta.model || '—')],
          ['Domain id', String(meta.domainId || '—')],
          ['Series', String(seriesList.length)],
          ['Episodes', String(episodeCount)]].forEach(function (pair) {
          var param = el('div', 'nn-param')
          param.appendChild(el('span', 'nn-param-label', pair[0]))
          param.appendChild(el('span', 'nn-cascade-value', pair[1]))
          summary.appendChild(param)
        })
        host.appendChild(summary)

        host.appendChild(el('h3', null, 'Domain and series settings'))
        var box = el('div', 'nn-pipeline2-domain-settings')
        box.setAttribute('data-nn-domain-settings', '')
        if (!domainFields.length) {
          box.appendChild(el('p', 'empty-state', 'No settings are declared at the domain or series level.'))
        } else {
          var table = el('table', 'nn-grid')
          var thead = el('thead')
          var hr = el('tr')
          ;['Setting', 'Value', 'Declared by', 'Cascade'].forEach(function (label) {
            var th = el('th', null, label)
            th.scope = 'col'
            hr.appendChild(th)
          })
          thead.appendChild(hr)
          table.appendChild(thead)
          var tbody = el('tbody')
          domainFields.forEach(function (entry) {
            var tr = el('tr')
            tr.setAttribute('data-nn-domain-field', entry.name)
            var nameCell = el('th', null, '')
            nameCell.scope = 'row'
            nameCell.appendChild(unitKu('field', { model: meta.modelId || meta.model || 'coNNtent', name: entry.name, label: entry.name }))
            tr.appendChild(nameCell)
            tr.appendChild(el('td', 'nn-cascade-value', formatValue(entry.value)))
            tr.appendChild(el('td', null, String(entry.series || '—')))
            tr.appendChild(el('td', null, entry.cascading ? 'yes' : 'no'))
            tbody.appendChild(tr)
          })
          table.appendChild(tbody)
          box.appendChild(gridScroll(table))
        }
        host.appendChild(box)
        host.appendChild(el('p', 'empty-state', 'Catalog prices and registered voices are in the Catalog tab.'))
        return host
      }

      // ------------------------------------------------------------- Series
      function episodeRow(series, ep) {
        var summary = gateSummary(ep)
        var row = el('article', 'nn-card nn-pipeline2-row')
        row.setAttribute('data-nn-episode', ep.slug)
        var label = elementMini('Video', ep, ep.title || ep.slug,
          (ep.scenes || []).length + ' scene' + ((ep.scenes || []).length === 1 ? '' : 's'), ep.status || 'idea')
        label.classList.add('nn-pipeline2-grow')
        row.appendChild(label)
        row.appendChild(gateBadge(ep))
        var go = el('button', 'nn-p2-btn' + (summary.open.length ? ' nn-p2-btn--action' : ''),
          summary.open.length ? 'Review' : 'Open')
        go.type = 'button'
        go.setAttribute('data-nn-series-review-open', ep.slug)
        go.addEventListener('click', function () {
          showPage('Episode', series, ep, summary.open.length ? 'Script & review' : 'Overview', summary.next ? summary.next.scene : null)
        })
        row.appendChild(go)
        return row
      }

      function seriesView() {
        var host = el('section', 'nn-pipeline2-section')
        host.setAttribute('data-nn-section', 'series')
        host.appendChild(el('h2', null, 'Series'))
        if (!seriesList.length) {
          host.appendChild(el('p', 'empty-state', 'No series yet.'))
          return host
        }
        seriesList.forEach(function (series) {
          var card = el('article', 'nn-card nn-pipeline2-row nn-pipeline2-col')
          card.setAttribute('data-nn-series', series.slug)
          var head = el('div', 'nn-pipeline2-series-head')
          head.appendChild(elementMini('Series', series, series.title || series.slug,
            (series.episodes || []).length + ' episode' + ((series.episodes || []).length === 1 ? '' : 's')))
          head.appendChild(seriesBadge(series))
          var open = el('button', 'nn-p2-btn ml-auto', 'Review series')
          open.type = 'button'
          open.setAttribute('data-nn-open-series', series.slug)
          open.addEventListener('click', function () { showPage('Series', series) })
          head.appendChild(open)
          card.appendChild(head)
          var eps = el('div', 'nn-pipeline2-episodes')
          ;(series.episodes || []).forEach(function (ep) {
            var li = el('div', 'nn-pipeline2-episode-row')
            li.appendChild(elementMini('Video', ep, ep.title || ep.slug,
              (ep.scenes || []).length + ' scene' + ((ep.scenes || []).length === 1 ? '' : 's'), ep.status || 'idea'))
            li.appendChild(gateBadge(ep))
            var go = el('button', 'nn-p2-btn nn-p2-btn--sm', 'Open')
            go.type = 'button'
            go.addEventListener('click', function () { showPage('Episode', series, ep, 'Overview', null) })
            li.appendChild(go)
            eps.appendChild(li)
          })
          card.appendChild(eps)
          host.appendChild(card)
        })
        return host
      }

      function seriesPage(series) {
        var host = el('section', 'nn-pipeline2-section')
        host.setAttribute('data-nn-section', 'series-page')
        host.setAttribute('data-nn-series-open', series.slug)
        var head = el('div', 'nn-pipeline2-head')
        var back = el('button', 'nn-p2-btn nn-p2-btn--back', '← Series')
        back.type = 'button'
        back.addEventListener('click', function () { showPage('Series', null, null, 'Overview', null) })
        head.appendChild(back)
        head.appendChild(unitBadges('Series', series, series.title || series.slug))
        head.appendChild(seriesBadge(series))
        host.appendChild(head)

        // The Series sheet (custom series sheet + generic), read from the element record.
        var sheetBox = el('div', 'nn-pipeline2-sheet-host')
        sheetBox.setAttribute('data-nn-sheet-host', 'series')
        if (!mountSeriesSheet(sheetBox, series)) {
          sheetBox.appendChild(el('p', 'empty-state', 'This series has no element record in this export.'))
        }
        host.appendChild(sheetBox)

        host.appendChild(el('h3', null, 'Episodes'))
        var listBox = el('div')
        ;(series.episodes || []).forEach(function (ep) { listBox.appendChild(episodeRow(series, ep)) })
        if (!(series.episodes || []).length) listBox.appendChild(el('p', 'empty-state', 'This series has no episodes yet.'))
        host.appendChild(listBox)

        var declarations = domainFields.filter(function (entry) { return entry.series === series.slug })
        host.appendChild(el('h3', null, 'Settings this series declares'))
        if (!declarations.length) {
          host.appendChild(el('p', 'empty-state', 'This series declares no settings of its own: its episodes inherit from the domain.'))
        } else {
          var table = el('table', 'nn-grid')
          var tbody = el('tbody')
          declarations.forEach(function (entry) {
            var tr = el('tr')
            tr.setAttribute('data-nn-series-field', entry.name)
            var th = el('th', null, '')
            th.scope = 'row'
            th.appendChild(unitKu('field', { model: meta.modelId || meta.model || 'coNNtent', name: entry.name, label: entry.name }))
            tr.appendChild(th)
            tr.appendChild(el('td', 'nn-cascade-value', formatValue(entry.value)))
            tbody.appendChild(tr)
          })
          table.appendChild(tbody)
          host.appendChild(gridScroll(table))
        }
        return host
      }

      // The series' own element record is not part of the episode facts; it is read from
      // the model's element catalog by its address (`<series>@<series>` or `<series>`).
      function hasSeriesElement(slug) { return slug }
      function mountSeriesSheet(host, series) {
        var key = series.elementId || series.slug
        var record = null
        for (var i = 0; i < elementCatalog.length; i++) {
          var row = elementCatalog[i]
          if (!row) continue
          var id = row.elementId || row.id || ''
          if (id === key || id === series.slug || id.split('@')[0] === series.slug) { record = row; break }
        }
        if (!record) return false
        var api = typeof window !== 'undefined' && window.nnConsole ? window.nnConsole : null
        if (!api || typeof api.elementSheetMount !== 'function') return false
        var mounter = api.elementSheetMount(doc, record)
        if (typeof mounter !== 'function') return false
        try { mounter(host); return true } catch (err) {
          host.appendChild(el('p', 'empty-state text-xs', 'Sheet failed: ' + (err && err.message ? err.message : err)))
          return false
        }
      }

      // ------------------------------------------------------------- Episode
      var EPISODE_TABS = ['Overview', 'Script & review', 'Parameters', 'Configuration', 'Deliveries']
      function episodeCascadeOf(episode) {
        var fromScenes = (episode.scenes || []).map(function (s) { return s.episodeCascade }).filter(Boolean)[0]
        return fromScenes || episode.cascade || null
      }
      function episodePage(series, item) {
        var host = el('section', 'nn-pipeline2-section')
        host.setAttribute('data-nn-section', 'episode')
        host.setAttribute('data-nn-episode-config', item.slug)
        var head = el('div', 'nn-pipeline2-head')
        var back = el('button', 'nn-p2-btn nn-p2-btn--back', '← ' + (series.title || series.slug))
        back.type = 'button'
        back.addEventListener('click', function () { showPage('Series', series, null, 'Overview', null) })
        head.appendChild(back)
        head.appendChild(unitBadges('Video', item, item.title || item.slug))
        head.appendChild(el('span', 'nn-p2-badge', (item.status || 'idea') + ' · ' + (item.scenes || []).length + ' scenes'))
        head.appendChild(gateBadge(item))
        host.appendChild(head)
        var tabs = el('div', 'nn-view-tabs nn-pipeline2-nav')
        tabs.setAttribute('role', 'tablist')
        EPISODE_TABS.forEach(function (name) {
          var b = el('button', 'nn-view-tab', name)
          b.type = 'button'
          b.setAttribute('role', 'tab')
          b.setAttribute('aria-selected', name === state.tab ? 'true' : 'false')
          if (name === state.tab) {
            b.setAttribute('aria-current', 'page')
            b.classList.add('active')
          }
          b.addEventListener('click', function () { showPage('Episode', series, item, name, null) })
          tabs.appendChild(b)
        })
        host.appendChild(tabs)

        if (state.tab === 'Overview') host.appendChild(overviewTab(series, item))
        else if (state.tab === 'Script & review') host.appendChild(scriptTab(series, item))
        else if (state.tab === 'Parameters') host.appendChild(paramsTab(item))
        else if (state.tab === 'Configuration') host.appendChild(configTab(series, item))
        else host.appendChild(deliveriesTab(item))
        return host
      }

      function overviewTab(series, item) {
        var box = el('div', 'nn-pipeline2-tab')
        box.setAttribute('data-nn-subsection', 'overview')
        var sheetBox = el('div', 'nn-pipeline2-sheet-host')
        sheetBox.setAttribute('data-nn-sheet-host', 'episode')
        if (!mountSheet(sheetBox, item, 'Video')) {
          sheetBox.appendChild(el('p', 'empty-state', 'This episode has no element record in this export.'))
        }
        box.appendChild(sheetBox)
        return box
      }

      function gateStrip(item) {
        var strip = el('div', 'flex gap-2 flex-wrap mb-3')
        strip.setAttribute('data-nn-subsection', 'review')
        ;(item.gates || []).forEach(function (g) {
          var cell = el('span', 'nn-p2-badge ' + (g.state === 'approved' ? 'nn-p2-badge--ok' : 'nn-p2-badge--warn'))
          cell.setAttribute('data-nn-gate-cell', g.gate)
          cell.setAttribute('data-nn-gate-cell-state', g.state || '')
          cell.textContent = gateLabel(g.gate) + ': ' + (g.state || 'unknown')
          strip.appendChild(cell)
        })
        return strip
      }

      function scriptTab(series, item) {
        var box = el('div', 'nn-pipeline2-tab')
        box.setAttribute('data-nn-subsection', 'script')
        box.appendChild(gateStrip(item))
        var scenes = item.scenes || []
        scenes.forEach(function (scene) { box.appendChild(sceneCard(series, item, scene)) })
        if (!scenes.length) box.appendChild(el('p', 'empty-state', 'This episode has no scenes yet.'))
        return box
      }

      // One Scene card: a plain <details> in the console's card language (--nn-surface
      // border and radius), header with the scene thumbnail when there is a still or a
      // video, body with the console's Scene sheet on top, layers (each with its own
      // sheet), then verdicts and the cascade matrix the sheet does not own.
      function sceneCard(series, item, scene) {
        var card = el('details', 'collapse collapse-arrow nn-card nn-pipeline2-scene')
        card.setAttribute('data-nn-scene', scene.slug)
        card.open = false
        var summary = el('summary', 'collapse-title nn-pipeline2-scene-head')
        // Thumbnail (still) or first frame (video), like the coNNtent view draws it.
        if (scene.still || scene.video) {
          var thumb = el('span', 'nn-scene-thumb')
          thumb.setAttribute('data-nn-scene-thumb', '')
          thumb.setAttribute('aria-hidden', 'true')
          if (scene.still) {
            var thumbImg = doc.createElement('img')
            thumbImg.src = scene.still
            thumbImg.alt = ''
            thumbImg.loading = 'lazy'
            thumb.appendChild(thumbImg)
          } else {
            var thumbVideo = doc.createElement('video')
            thumbVideo.src = scene.video
            thumbVideo.muted = true
            thumbVideo.preload = 'metadata'
            thumbVideo.setAttribute('playsinline', '')
            thumb.appendChild(thumbVideo)
          }
          summary.appendChild(thumb)
        }
        var titleGroup = el('div', 'nn-pipeline2-grow')
        titleGroup.appendChild(unitBadges('Scene', scene, scene.name || scene.slug))
        titleGroup.appendChild(el('div', 'nn-pipeline2-meta', scene.narration ? String(scene.narration).slice(0, 90) : 'No narration'))
        summary.appendChild(titleGroup)
        if (scene.kind) summary.appendChild(el('span', 'nn-p2-badge', scene.kind))
        if (scene.stale) summary.appendChild(el('span', 'nn-p2-badge nn-p2-badge--warn', 'stale'))
        if (scene.gates && scene.gates.length) {
          scene.gates.forEach(function (g) {
            summary.appendChild(el('span', 'nn-p2-badge ' + (g.state === 'approved' ? 'nn-p2-badge--ok' : 'nn-p2-badge--warn'),
              gateLabel(g.gate) + ': ' + (g.state || 'open')))
          })
        }
        card.appendChild(summary)

        var body = el('div', 'collapse-content nn-pipeline2-scene-body')
        // Scene media: the still or the rendered video, plus the narration audio.
        var media = el('div', 'nn-review-media')
        if (scene.still || scene.video) {
          var visual = el('div', 'nn-visual-card')
          var mediaBtn = el('button', 'nn-visual-thumb nn-media-open')
          mediaBtn.type = 'button'
          mediaBtn.setAttribute('data-nn-media-open', scene.slug)
          mediaBtn.title = 'Open the full media'
          if (scene.still) {
            var fullImg = doc.createElement('img')
            fullImg.src = scene.still
            fullImg.alt = ''
            fullImg.loading = 'lazy'
            mediaBtn.appendChild(fullImg)
          } else {
            var fullVideo = doc.createElement('video')
            fullVideo.src = scene.video
            fullVideo.muted = true
            fullVideo.preload = 'metadata'
            fullVideo.setAttribute('playsinline', '')
            mediaBtn.appendChild(fullVideo)
          }
          visual.appendChild(mediaBtn)
          var visualDetails = el('div', 'nn-visual-details')
          visualDetails.appendChild(el('div', 'nn-visual-title', scene.kind || scene.slug))
          var mediaFile = scene.still || scene.video
          visualDetails.appendChild(el('div', 'nn-visual-sub', mediaFile ? mediaFile.split('/').pop() : ''))
          visual.appendChild(visualDetails)
          media.appendChild(visual)
        }
        if (scene.audio) {
          var audio = doc.createElement('audio')
          audio.className = 'nn-review-audio'
          audio.controls = true
          audio.preload = 'metadata'
          audio.src = scene.audio
          audio.setAttribute('data-nn-narration-audio', '')
          media.appendChild(audio)
        }
        if (media.childNodes.length) body.appendChild(media)

        // Scene sheet (custom scene sheet + generic).
        var sheetBox = el('div', 'nn-pipeline2-sheet-host')
        sheetBox.setAttribute('data-nn-sheet-host', 'scene')
        if (!mountSheet(sheetBox, scene, 'Scene')) {
          sheetBox.appendChild(el('p', 'empty-state', 'This scene has no element record in this export.'))
        }
        body.appendChild(sheetBox)

        // Layers: the chips to jump to them, then one <details> block per layer with its
        // sheet inside. Opening a layer box mounts its sheet once and switches to its tab.
        var layers = scene.layers || []
        if (layers.length) {
          var lSection = el('div')
          lSection.setAttribute('data-nn-subsection', 'layers')
          var lHead = el('h4', null, 'Layers')
          lSection.appendChild(lHead)
          var pills = el('div', 'nn-pipeline2-verdicts')
          var layerBoxes = {}
          layers.forEach(function (layer) {
            var label = (layer.type || 'layer') + (layer.style ? ' — ' + layer.style : '')
            var chip = el('button', 'nn-p2-btn nn-p2-btn--chip', label)
            chip.type = 'button'
            chip.setAttribute('data-nn-layer', layer.slug)
            chip.title = layer.text || layer.asset || layer.slug
            chip.addEventListener('click', function () {
              var box = layerBoxes[layer.slug]
              if (!box) return
              box.open = true
              var tab = box.querySelector('.nn-sheet-tab[data-sheet-id="layer"]')
              if (tab) tab.click()
              if (box.scrollIntoView) box.scrollIntoView({ block: 'nearest' })
            })
            pills.appendChild(chip)
          })
          lSection.appendChild(pills)
          layers.forEach(function (layer) {
            var layerBox = el('details', 'collapse collapse-arrow nn-card nn-pipeline2-layer')
            layerBox.setAttribute('data-nn-layer-settings', layer.slug)
            var layerSummary = el('summary', 'collapse-title', '')
            layerSummary.appendChild(unitBadges('Layer', layer, layer.name || layer.slug))
            layerBox.appendChild(layerSummary)
            var layerSheet = el('div', 'collapse-content nn-pipeline2-sheet-host')
            layerSheet.setAttribute('data-nn-sheet-host', 'layer')
            if (mountSheet(layerSheet, layer, 'Layer')) {
              layerBox.appendChild(layerSheet)
            } else {
              layerBox.appendChild(el('p', 'empty-state text-xs', 'This layer has no element record in this export.'))
            }
            layerBoxes[layer.slug] = layerBox
            lSection.appendChild(layerBox)
          })
          body.appendChild(lSection)
        }

        // Verdict row: the gate state of this scene, when it has one.
        var verdict = el('div', 'nn-pipeline2-verdicts')
        verdict.setAttribute('data-nn-subsection', 'verdict')
        ;(scene.gates || []).forEach(function (g) {
          verdict.appendChild(el('span', 'nn-p2-badge ' + (g.state === 'approved' ? 'nn-p2-badge--ok' : 'nn-p2-badge--warn'),
            gateLabel(g.gate) + ': ' + (g.state || 'open')))
        })
        if (verdict.childNodes.length) body.appendChild(verdict)

        if (scene.cascade) {
          var cBox = el('div')
          cBox.setAttribute('data-nn-subsection', 'cascade')
          cBox.appendChild(el('h4', null, 'Parameters'))
          cBox.appendChild(cascadeMatrix(scene.cascade, 'scene', scene.fields))
          body.appendChild(cBox)
        }
        card.appendChild(body)
        return card
      }

      // Cascade matrix: one row per field, one column per cascade level; the level that
      // supplies the effective value carries the chip, the rest stay empty.
      function cascadeMatrix(matrix, position, effectiveFields) {
        var box = el('div', 'nn-pipeline2-cascade')
        box.setAttribute('data-nn-cascade-matrix', position || '')
        var columns = (matrix && matrix.c) || []
        var fields = (matrix && matrix.f) || []
        if (!fields.length) {
          box.appendChild(el('p', 'empty-state text-xs', 'No cascade fields at this position.'))
          return box
        }
        var wrap = el('div', 'nn-grid-scroll nn-pipeline2-cascade-scroll')
        wrap.setAttribute('data-pin-first', 'true')
        var table = el('table', 'nn-grid nn-pipeline2-cascade-table')
        var thead = el('thead')
        var hr = el('tr')
        hr.appendChild(el('th', 'nn-grid-corner', ''))
        columns.forEach(function (col) {
          var th = el('th', null, levelLabel(col, matrix))
          th.setAttribute('data-nn-cascade-level', col)
          hr.appendChild(th)
        })
        thead.appendChild(hr)
        table.appendChild(thead)
        var tbody = el('tbody')
        fields.forEach(function (name) {
          var tr = el('tr')
          tr.setAttribute('data-nn-cascade-field', name)
          var th = el('th', 'nn-grid-rowhead', '')
          th.scope = 'row'
          th.appendChild(unitKu('field', { model: meta.modelId || meta.model || 'coNNtent', name: name, label: name }))
          tr.appendChild(th)
          var resolved = (effectiveFields || {})[name]
          var source = resolved && typeof resolved === 'object' ? resolved.source : null
          columns.forEach(function (col) {
            var cell = el('td', null, '')
            cell.setAttribute('data-nn-cascade-cell', col)
            var winsHere = source === col || (Array.isArray(source) && source.indexOf(col) !== -1)
            if (!winsHere && resolved && resolved.origins) {
              winsHere = Object.keys(resolved.origins).some(function (key) { return resolved.origins[key] === col })
            }
            if (winsHere) {
              // The compact cascade export intentionally omits per-cell values. `fields`
              // on the owning episode/scene carries the resolved value and source.
              var chip = unitKu('value', {
                model: meta.modelId || meta.model || 'coNNtent',
                matrix: position || 'cascade',
                row: name,
                col: col,
                label: formatValue(fieldValue({ fields: effectiveFields || {} }, name)),
              })
              chip.setAttribute('data-nn-cascade-chip', name)
              cell.appendChild(chip)
            }
            tr.appendChild(cell)
          })
          tbody.appendChild(tr)
        })
        table.appendChild(tbody)
        wrap.appendChild(table)
        box.appendChild(wrap)
        return box
      }
      // The matrix columns are level ids: a scope level (`scene`, `video`, `series`, `domain`)
      // or a preset node (`series:preset:<Name>`). A human label says which level it is.
      function levelLabel(col, matrix) {
        var labels = (matrix && matrix.labels) || {}
        if (labels[col]) return labels[col]
        var raw = String(col || '')
        var preset = /^series:preset:(.+)$/.exec(raw)
        if (preset) return 'preset: ' + preset[1]
        return raw || 'level'
      }

      function paramsTab(item) {
        var box = el('div', 'nn-pipeline2-tab')
        box.setAttribute('data-nn-subsection', 'params')
        box.appendChild(el('p', 'text-xs text-base-content/60',
          'Each scene starts from these values; its own Scene Kind, scene and Layer values override them. The same cascade the Pipeline view reads.'))
        var epCascade = episodeCascadeOf(item)
        if (epCascade) box.appendChild(cascadeMatrix(epCascade, 'episode', item.fields))
        else box.appendChild(el('p', 'empty-state', 'No episode cascade in this export.'))
        ;(item.scenes || []).forEach(function (scene) {
          if (!scene.cascade) return
          box.appendChild(el('h3', 'nn-section-label', 'Scene: ' + (scene.name || scene.slug)))
          box.appendChild(cascadeMatrix(scene.cascade, 'scene', scene.fields))
        })
        return box
      }

      function configTab(series, item) {
        var box = el('div', 'nn-pipeline2-tab')
        box.setAttribute('data-nn-subsection', 'config')
        box.appendChild(el('h3', 'nn-section-label', 'Episode configuration'))
        var sheetBox = el('div', 'nn-pipeline2-sheet-host')
        sheetBox.setAttribute('data-nn-sheet-host', 'episode-config')
        if (!mountSheet(sheetBox, item, 'Video')) {
          sheetBox.appendChild(el('p', 'empty-state', 'This episode has no element record in this export.'))
        }
        box.appendChild(sheetBox)
        return box
      }

      function deliveriesTab(item) {
        var box = el('div', 'nn-pipeline2-tab')
        box.setAttribute('data-nn-subsection', 'deliveries')
        var outs = item.outputs || []
        if (outs.length) {
          var list = el('div', 'nn-delivery-list nn-output-list')
          outs.forEach(function (output, index) {
            var row = el('div', 'nn-delivery-row nn-output-row')
            row.setAttribute('data-nn-output', output.format || '')
            row.appendChild(el('span', 'nn-p2-badge', output.format || ''))
            if (index === 0) row.appendChild(el('span', 'nn-p2-badge nn-p2-badge--info', 'primary'))
            row.appendChild(el('span', 'nn-p2-badge ' + (output.qa === 'passed' ? 'nn-p2-badge--ok' : output.qa === 'failed' ? 'nn-p2-badge--error' : 'nn-p2-badge--warn'),
              output.qa === 'passed' ? 'QA passed' : output.qa === 'failed' ? 'QA failed' : 'QA pending'))
            row.appendChild(el('code', 'nn-delivery-path', output.path || output.file || ''))
            list.appendChild(row)
          })
          box.appendChild(list)
        }
        var deliveries = item.deliveries || []
        if (deliveries.length) {
          box.appendChild(el('h3', 'nn-section-label', 'Delivered versions'))
          deliveries.forEach(function (delivery) {
            var line = el('div', 'nn-delivery-row')
            line.appendChild(el('span', 'nn-p2-badge', delivery.version || ''))
            line.appendChild(el('code', 'nn-delivery-path', delivery.path || ''))
            box.appendChild(line)
          })
        }
        if (!outs.length && !deliveries.length) {
          box.appendChild(el('p', 'empty-state', 'No delivery files in this export.'))
        }
        return box
      }

      // ------------------------------------------------------------- render
      function render() {
        root.innerHTML = ''
        root.appendChild(nav())
        if (state.page === 'Pending') root.appendChild(pendingView())
        else if (state.page === 'Domain') root.appendChild(domainView())
        else if (state.page === 'Episode' && state.episode && state.series) {
          root.appendChild(episodePage(state.series, state.episode))
        } else if (state.page === 'Series' && state.series) root.appendChild(seriesPage(state.series))
        else root.appendChild(seriesView())
      }

      render()
      return { ok: true, unmount: function () { container.innerHTML = '' } }
    },
  })
})()

registerView({
  id: 'conntent-delivery',
  title: 'Delivery',
  icon: 'play',
  order: 16,
  kind: 'readonly',
  mount: function (ctx) {
    var doc = ctx.container.ownerDocument

    function el(tag, className, text) {
      var node = doc.createElement(tag)
      if (className) node.className = className
      if (text !== undefined) node.textContent = text
      return node
    }

    function badge(text, extra) {
      return el('span', 'nn-badge' + (extra ? ' ' + extra : ''), text)
    }

    var root = el('div', 'nn-conntent-view nn-delivery-view')
    root.setAttribute('data-nn-delivery-view', '')
    ctx.container.appendChild(root)

    var viewData = ctx.viewData || {}
    var data = viewData['conntent-delivery'] || viewData.conntent || viewData.tree || viewData
    var tree = data.tree || data
    var scope = (ctx.payload && ctx.payload.meta && ctx.payload.meta.consoleScope) || (ctx.model && ctx.model.meta && ctx.model.meta.consoleScope) || {}

    var episode = null
    if (tree && tree.series) {
      for (var si = 0; si < tree.series.length; si++) {
        var s = tree.series[si]
        if (s.episodes) {
          for (var ei = 0; ei < s.episodes.length; ei++) {
            var ep = s.episodes[ei]
            if (!episode) {
              episode = ep
            }
            if (scope.models && (scope.models.includes(ep.knowledgeId) || scope.models.includes(ep.modelId))) {
              episode = ep
              break
            }
          }
        }
        if (episode && scope.models) break
      }
    }

    if (!episode) {
      root.appendChild(el('p', 'empty-state p-4', 'No episode delivery data found.'))
      return {}
    }

    var labelMatch = scope.label && scope.label.match(/v\d+/)
    var deliveryVersion = labelMatch ? labelMatch[0] : (episode && episode.latestDelivery) || 'v1'
    var delivery = null
    if (episode.deliveries) {
      delivery = episode.deliveries.find(function (d) { return d.version === deliveryVersion }) || episode.deliveries[0]
    }

    function sibling(p) {
      if (!p) return ''
      var base = String(p).split(/[/\\]/).pop()
      return './' + base
    }

    // Episode header
    var head = el('header', 'nn-episode-head flex justify-between items-start mb-4 pb-3 border-b')
    var titleBox = el('div', null)
    var titleLine = el('div', 'flex items-center gap-2')
    titleLine.appendChild(el('h2', 'text-2xl font-bold', episode.title || episode.slug))
    titleLine.appendChild(el('span', 'nn-cascade-chip', deliveryVersion))
    if (episode.language) {
      titleLine.appendChild(badge(episode.language))
    }
    titleBox.appendChild(titleLine)
    if (episode.description) {
      titleBox.appendChild(el('p', 'text-sm text-base-content/80 mt-1', episode.description))
    }
    if (delivery && (delivery.time || delivery.deliveredAt)) {
      titleBox.appendChild(el('p', 'text-xs text-base-content/60 mt-1', 'Delivered at: ' + (delivery.time || delivery.deliveredAt)))
    }
    head.appendChild(titleBox)
    root.appendChild(head)

    // Players section (one per format delivered)
    var files = (delivery && delivery.files) || []
    var videoFiles = files.filter(function (f) { return /\.(mp4|webm|mov)$/i.test(f) })
    if (videoFiles.length === 0) {
      videoFiles = [episode.slug + '.mp4']
    }
    var playerSection = el('section', 'nn-delivery-players flex flex-col gap-4 my-4')
    videoFiles.forEach(function (file) {
      var box = el('div', 'nn-player-box')
      var video = doc.createElement('video')
      video.src = sibling(file)
      video.controls = true
      video.preload = 'metadata'
      video.className = 'w-full rounded bg-black'
      box.appendChild(video)
      playerSection.appendChild(box)
    })
    root.appendChild(playerSection)

    // Automatic QA result
    var qaSection = el('div', 'nn-delivery-qa my-3 flex items-center gap-2')
    var qaState = 'passed'
    if (episode.gates) {
      var qaGate = episode.gates.find(function (g) { return g.gate === 'qa' })
      if (qaGate && qaGate.state) qaState = qaGate.state
    }
    qaSection.appendChild(el('span', 'font-semibold text-sm', 'QA Gate:'))
    qaSection.appendChild(badge('Automatic QA: ' + qaState, 'badge-success'))
    root.appendChild(qaSection)

    // Review history
    var reviewSection = el('div', 'nn-delivery-review-history my-3')
    reviewSection.appendChild(el('h4', 'font-semibold text-sm mb-2', 'Review history'))
    var historyList = el('ul', 'list-disc pl-5 text-sm')
    var hasHistory = false
    if (episode.gates) {
      episode.gates.forEach(function (g) {
        if (g.gate !== 'qa') {
          var item = el('li', null, g.gate + (g.scene ? ' · ' + g.scene : '') + ': ' + g.state + (g.reviewer ? ' by ' + g.reviewer : ''))
          historyList.appendChild(item)
          hasHistory = true
        }
      })
    }
    if (!hasHistory) {
      historyList.appendChild(el('li', 'opacity-60', 'No manual review gates recorded.'))
    }
    reviewSection.appendChild(historyList)
    root.appendChild(reviewSection)

    // Script per scene
    var scriptBox = el('div', 'nn-form-section mt-4')
    scriptBox.appendChild(el('span', 'nn-section-label font-bold text-base', 'Script'))
    ;(episode.scenes || []).forEach(function (scene) {
      var sceneCard = el('div', 'nn-scene-card border rounded p-4 my-3')
      sceneCard.setAttribute('data-nn-scene', scene.slug)

      var sceneHead = el('div', 'flex justify-between items-center mb-2')
      sceneHead.appendChild(el('h4', 'font-semibold', (scene.kind ? scene.kind + ' · ' : '') + (scene.name || scene.slug)))
      sceneCard.appendChild(sceneHead)

      var mediaBox = el('div', 'flex gap-3 items-center my-2')
      if (scene.still) {
        var img = doc.createElement('img')
        img.src = sibling(scene.still)
        img.alt = scene.slug
        img.className = 'w-24 h-24 object-cover rounded'
        mediaBox.appendChild(img)
      }
      if (scene.audio) {
        var audio = doc.createElement('audio')
        audio.controls = true
        audio.src = sibling(scene.audio)
        mediaBox.appendChild(audio)
      }
      if (mediaBox.childNodes.length > 0) {
        sceneCard.appendChild(mediaBox)
      }

      var narration = el('p', 'nn-narration my-2 text-sm leading-relaxed', scene.narration || '')
      sceneCard.appendChild(narration)

      if (scene.layers && scene.layers.length > 0) {
        var layerBox = el('div', 'nn-cascade-chips flex gap-1 flex-wrap my-2')
        scene.layers.forEach(function (l) {
          var chip = el('span', 'nn-cascade-chip', l.type + (l.style ? ' · ' + l.style : ''))
          layerBox.appendChild(chip)
        })
        sceneCard.appendChild(layerBox)
      }

      scriptBox.appendChild(sceneCard)
    })
    root.appendChild(scriptBox)

    return {}
  },
})
