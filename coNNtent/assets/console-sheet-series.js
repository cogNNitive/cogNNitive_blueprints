/* coNNtent/assets/console-sheet-series.js - the Series concept, read as the format it is.

   A Series is where the production defaults live: a character, a voice, a look and a
   budget that its videos inherit. This sheet leads with the format and the inheritance
   line, and files the parameters the way the Video sheet does.
   The generic card stays one tab away.

   Mechanism: `registerSheet`, the same classic-script wrapper a view uses. `ctx` carries
   the element untouched (`unitData`), its relations and the shared store. */

/* global registerSheet */
registerSheet({
  id: 'series',
  title: 'Series',
  unit: 'element',
  concept: 'Series',
  order: 90,
  mount: function (ctx) {
    var doc = ctx.container.ownerDocument
    var unit = ctx.unitData || {}
    var fields = unit.fields || {}
    var root = doc.createElement('div')
    root.className = 'nn-scene-sheet'
    ctx.container.appendChild(root)

    function text(value) {
      if (value === undefined || value === null) return ''
      return String(value)
    }
    function el(tag, className, content) {
      var node = doc.createElement(tag)
      if (className) node.className = className
      if (content !== undefined) node.textContent = content
      return node
    }
    function badge(value, extra) {
      return el('span', 'nn-badge ' + (extra || ''), text(value))
    }
    function grid(keys) {
      var list = el('dl', 'nn-params-grid')
      keys.forEach(function (key) {
        list.appendChild(el('dt', 'nn-section-label', key))
        var value = el('dd', 'nn-cascade-value', text(fields[key]))
        if (/[/\\]/.test(text(fields[key])) || text(fields[key]).length > 40) {
          value.classList.add('nn-scene-sheet-token')
        }
        list.appendChild(value)
      })
      return list
    }
    function nonEmpty(keys) {
      return keys.filter(function (key) {
        return text(fields[key]).trim() !== ''
      })
    }

    // ── Head: title, status, delivery ────────────────────────────────────────────────
    var head = el('div', 'nn-scene-sheet-headbar')
    var titleGroup = el('div', 'nn-scene-title-group')
    titleGroup.appendChild(el('span', 'nn-scene-title', text(fields.title || unit.name || unit.slug)))
    var summary = text(fields.description).trim().slice(0, 140) || 'No description'
    titleGroup.appendChild(el('span', 'nn-scene-summary', summary))
    head.appendChild(titleGroup)
    if (text(fields.status)) head.appendChild(badge(fields.status, 'nn-verdict-pill'))
    if (text(fields.delivered_version)) {
      head.appendChild(badge('delivered ' + fields.delivered_version, 'nn-src-badge'))
    }
    if (text(fields.language)) head.appendChild(badge(fields.language))
    root.appendChild(head)

    // ── Tabs ─────────────────────────────────────────────────────────────────────────
    var tabList = el('div', 'nn-scene-tabs')
    tabList.setAttribute('role', 'tablist')
    tabList.setAttribute('aria-label', 'Video details for ' + (unit.name || unit.slug))
    var panels = []
    var tabs = []
    function addTab(label, hint) {
      var panel = el('section', 'nn-scene-panel')
      panel.setAttribute('role', 'tabpanel')
      var tab = el('button', 'nn-scene-tab', label)
      tab.type = 'button'
      tab.setAttribute('role', 'tab')
      if (hint) tab.title = hint
      var index = tabs.length
      tab.addEventListener('click', function () {
        show(index)
      })
      tabList.appendChild(tab)
      tabs.push(tab)
      panels.push(panel)
      return panel
    }
    function show(index) {
      tabs.forEach(function (tab, i) {
        var on = i === index
        tab.setAttribute('aria-selected', on ? 'true' : 'false')
        panels[i].hidden = !on
      })
    }

    // Format: what every episode of this series inherits.
    var formatPanel = addTab('Format', 'What every video of this series inherits')
    var formatKeys = nonEmpty(['language', 'presets', 'transition', 'frame', 'intro', 'sounds', 'output_formats'])
    if (formatKeys.length) formatPanel.appendChild(grid(formatKeys))
    else formatPanel.appendChild(el('p', 'empty-state', 'No format declared yet.'))

    // Production: what the video is made of, grouped.
    var productionPanel = addTab('Production', 'Voice, avatar, background and output')
    var GROUPS = [
      { title: 'Voice', keys: ['narration_mode', 'voice', 'voice_model', 'voice_speed', 'voice_emotion', 'captions', 'caption_model'] },
      { title: 'Visual', keys: ['avatar', 'character', 'pose', 'avatar_model', 'avatar_resolution', 'background', 'frame', 'transition', 'components', 'sounds', 'background_audio', 'background_audio_volume', 'fit', 'image_model', 'image_size'] },
      { title: 'Output', keys: ['output_formats', 'thumbnail_formats', 'thumbnail_base', 'thumbnail_title', 'thumbnail_badge'] },
      { title: 'Budget', keys: ['budget', 'daily_budget'] },
    ]
    GROUPS.forEach(function (group) {
      var keys = nonEmpty(group.keys)
      if (!keys.length) return
      productionPanel.appendChild(el('h4', 'nn-section-label font-bold text-base', group.title))
      productionPanel.appendChild(grid(keys))
    })

    // Review: the gates and where the review signs came from.
    var reviewPanel = addTab('Review', 'Gates and review origins')
    var reviewKeys = nonEmpty(['review_gates', 'review_origins', 'status', 'delivered_version', 'translation_of'])
    if (reviewKeys.length) reviewPanel.appendChild(grid(reviewKeys))
    else reviewPanel.appendChild(el('p', 'empty-state', 'No review configured.'))

    // Everything the groups did not name, so no field is ever lost.
    var placed = {}
    GROUPS.forEach(function (g) {
      g.keys.forEach(function (k) {
        placed[k] = true
      })
    })
    reviewKeys.concat(['title', 'description', 'script', 'thumbnail', 'presets', 'language', 'source']).forEach(function (k) {
      placed[k] = true
    })
    var rest = Object.keys(fields).filter(function (k) {
      return !placed[k] && k !== 'sources' && k !== 'source'
    })
    if (rest.length) {
      productionPanel.appendChild(el('h4', 'nn-section-label font-bold text-base', 'Other'))
      productionPanel.appendChild(grid(rest))
    }

    root.appendChild(tabList)
    panels.forEach(function (panel) {
      root.appendChild(panel)
    })
    show(0)
    if (text(unit.location)) root.appendChild(el('p', 'nn-source-from', text(unit.location)))
    return { onShow: function () {} }
  },
})
