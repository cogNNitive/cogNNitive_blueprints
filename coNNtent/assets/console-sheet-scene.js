/* coNNtent/assets/console-sheet-scene.js - a custom sheet for the Scene concept.

   The generic card lists every field as a row; a Scene is a unit of prose with a cast
   around it (kind, frame, avatar, background, audio), and a reviewer reads it as one.
   This sheet shows the body first, then the cast grouped by what each field drives, and
   keeps the generic card one tab away for the raw rows, citations and history.

   The mechanism is the one a view uses: `registerSheet` is bound by
   `nnConsole.sheetRegistrar`, the same classic-script wrapper runs it, and `ctx` carries
   the element the console holds (`unitData`, untouched) plus the same store, changeset
   and modal a view mounts with. */

/* global registerSheet */
registerSheet({
  id: 'scene',
  title: 'Scene',
  unit: 'element',
  concept: 'Scene',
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

    function line(className, value) {
      var node = doc.createElement('p')
      node.className = className
      node.textContent = value
      return node
    }

    var head = doc.createElement('header')
    head.className = 'nn-scene-sheet-head'
    var title = doc.createElement('h3')
    title.textContent = text(unit.name || unit.slug || 'Scene')
    head.appendChild(title)
    if (text(fields.kind)) {
      var badge = doc.createElement('span')
      badge.className = 'nn-scene-sheet-badge'
      badge.textContent = text(fields.kind)
      head.appendChild(badge)
    }
    if (text(fields.review)) {
      var review = doc.createElement('span')
      review.className = 'nn-scene-sheet-badge nn-scene-sheet-badge--review'
      review.textContent = text(fields.review)
      head.appendChild(review)
    }
    root.appendChild(head)

    // The body prose is the scene document's paragraph, which the model exposes as
    // `description`; the field rows keep the structured values.
    var body = text(unit.description).trim()
    if (body) root.appendChild(line('nn-scene-sheet-body', body))

    // The cast is the scene's own layers, which the model keeps as relations rather than
    // fields: a scene reads as prose plus what the person sees and hears.
    var layers = (ctx.relations || []).filter(function (relation) {
      return relation && relation.target
    })
    if (layers.length) {
      var cast = doc.createElement('section')
      cast.className = 'nn-scene-sheet-group'
      var castHead = doc.createElement('h4')
      castHead.textContent = 'Layers'
      cast.appendChild(castHead)
      var list = doc.createElement('ul')
      list.className = 'nn-scene-sheet-layers'
      layers.forEach(function (relation) {
        var item = doc.createElement('li')
        var label = doc.createElement('span')
        label.className = 'nn-scene-sheet-layer-name'
        label.textContent = text(relation.targetLabel || relation.target)
        item.appendChild(label)
        if (relation.field) {
          var where = doc.createElement('span')
          where.className = 'nn-scene-sheet-layer-where'
          where.textContent = text(relation.field)
          item.appendChild(where)
        }
        list.appendChild(item)
      })
      cast.appendChild(list)
      root.appendChild(cast)
    }

    // Every field, grouped by what it drives, so a director reads a cast instead of an
    // alphabetical wall. A field the sheet does not name still shows, last.
    var GROUPS = [
      {
        title: 'Cast',
        keys: ['character', 'avatar', 'pose', 'avatar_model', 'avatar_resolution', 'frame'],
      },
      {
        title: 'Visual',
        keys: [
          'asset',
          'background',
          'background_audio',
          'background_audio_volume',
          'fit',
          'image_model',
          'image_size',
          'transition',
        ],
      },
      { title: 'Voice', keys: ['voice', 'voice_model', 'voice_speed', 'voice_emotion'] },
      { title: 'Rules', keys: ['kind', 'review', 'presets'] },
    ]
    var placed = {}
    function grid(keys) {
      var list = doc.createElement('dl')
      list.className = 'nn-scene-sheet-grid'
      keys.forEach(function (key) {
        var term = doc.createElement('dt')
        term.textContent = key
        var value = doc.createElement('dd')
        var raw = text(fields[key])
        // A path or a slug is a token the reviewer scans, not prose: keep it monospaced.
        if (raw.indexOf('/') >= 0 || raw.indexOf('.') >= 0 || raw.length > 40) {
          value.className = 'nn-scene-sheet-token'
        }
        value.textContent = raw
        list.appendChild(term)
        list.appendChild(value)
      })
      return list
    }
    GROUPS.forEach(function (group) {
      var keys = group.keys.filter(function (key) {
        return text(fields[key]).trim() !== ''
      })
      if (!keys.length) return
      keys.forEach(function (key) {
        placed[key] = true
      })
      var section = doc.createElement('section')
      section.className = 'nn-scene-sheet-group'
      var heading = doc.createElement('h4')
      heading.textContent = group.title
      section.appendChild(heading)
      section.appendChild(grid(keys))
      root.appendChild(section)
    })
    var rest = Object.keys(fields).filter(function (key) {
      return !placed[key] && key !== 'sources' && key !== 'source'
    })
    if (rest.length) {
      var other = doc.createElement('section')
      other.className = 'nn-scene-sheet-group'
      var otherHead = doc.createElement('h4')
      otherHead.textContent = 'Other fields'
      other.appendChild(otherHead)
      other.appendChild(grid(rest))
      root.appendChild(other)
    }

    // Where the unit lives: a reviewer cites it and a change names it.
    if (text(unit.location) || text(unit.modelFile)) {
      root.appendChild(line('nn-scene-sheet-where', text(unit.location || unit.modelFile)))
    }

    // Live count from the shared store: the scene's own pending changes.
    var count = line('nn-scene-sheet-where', '')
    root.appendChild(count)
    function refreshCount() {
      var drafts =
        ctx.store && typeof ctx.store.drafts === 'function' ? ctx.store.drafts() : []
      var mine = drafts.filter(function (draft) {
        return draft && draft.elementId === unit.id
      })
      count.textContent = mine.length
        ? mine.length + ' pending change(s) on this scene'
        : 'No pending change on this scene'
    }
    refreshCount()

    return { onShow: refreshCount, onHide: function () {} }
  },
})
