#!/usr/bin/env node
/**
 * render-lineup-svg.mjs — diagrama banda -> músico -> instrumento de un documento
 * de nivel 3 del bluepriNNt `music-bands`.
 *
 * Uso:
 *   node render-lineup-svg.mjs <modelo_NN.md> [salida.svg] [changeset.json]
 *
 * Lee el modelo, escribe el SVG y, si se pide, escribe el changeset que materializa los
 * campos derivados (`members-count`, `instruments-count`, `players-count`). No toca el
 * modelo. Sin dependencias: sólo módulos nativos de Node.
 */

import fs from 'node:fs'
import path from 'node:path'

const EMPTY = new Set(['', '-', '—', 'x', 'X'])

/** Elementos `## NN <Concept>: <Name>` con sus `key:: value`. */
function parseElements(text) {
  const out = { 'Music Group': [], Person: [], Instrument: [] }
  let concept = null
  let current = null
  for (const line of text.split(/\r?\n/)) {
    if (/^# NN /.test(line)) {
      const m = /^# NN (?:matrices: )?(.+)$/.exec(line)
      concept = /^# NN matrices:/.test(line) ? null : m[1].trim()
      current = null
      continue
    }
    const e = /^## NN ([^:]+?): (.+)$/.exec(line)
    if (e) {
      const c = e[1].trim()
      current = { concept: c, name: e[2].trim(), fields: {} }
      if (out[c]) out[c].push(current)
      continue
    }
    if (!current) continue
    const f = /^([a-z0-9_-]+):: (.*)$/.exec(line)
    if (f) current.fields[f[1]] = f[2].trim()
  }
  for (const list of Object.values(out)) {
    for (const el of list) {
      if (!el.fields.slug) el.fields.slug = slugify(el.name)
    }
  }
  return out
}

/** Matrices `# NN matrices: <ident>` con cabecera `| Origen \ Destino | col | col |`. */
function parseMatrices(text) {
  const out = {}
  let ident = null
  let header = null
  for (const raw of text.split(/\r?\n/)) {
    const h = /^# NN matrices: (.+)$/.exec(raw)
    if (h) {
      ident = h[1].trim()
      out[ident] = { cols: [], rows: {} }
      header = null
      continue
    }
    if (/^# NN /.test(raw)) {
      ident = null
      header = null
      continue
    }
    if (!ident || !raw.trim().startsWith('|')) continue
    const cells = raw.split('|').slice(1, -1).map((c) => c.trim())
    if (!header) {
      header = cells
      out[ident].cols = cells.slice(1)
      continue
    }
    if (cells.every((c) => /^:?-{2,}:?$/.test(c))) continue
    out[ident].rows[cells[0]] = cells.slice(1)
  }
  return out
}

function cell(matrix, row, col) {
  if (!matrix) return ''
  const i = matrix.cols.indexOf(col)
  if (i === -1) return ''
  const cells = matrix.rows[row]
  return cells && cells[i] ? cells[i] : ''
}

const filled = (v) => v !== undefined && !EMPTY.has(String(v).trim())

function slugify(name) {
  return String(name)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

function buildSvg(model, membership, personInstrument) {
  const groups = model['Music Group']
  const persons = model.Person
  const instruments = model.Instrument

  const byPerson = new Map(persons.map((p) => [p.name, p]))
  const instrumentsOf = (person) =>
    instruments
      .filter((i) => filled(cell(personInstrument, person, i.name)))
      .map((i) => i.name)

  const rowH = 30
  const headH = 46
  const padX = 24
  const colGap = 28
  const colW = 340
  const width = padX * 2 + Math.max(1, groups.length) * (colW + colGap) - colGap
  const maxRows = Math.max(
    1,
    ...groups.map((g) => persons.filter((p) => filled(cell(membership, g.name, p.name))).length * 2 + 1),
  )
  const height = headH + maxRows * rowH + padX + 28

  const parts = []
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="ui-sans-serif, system-ui, sans-serif">`,
  )
  parts.push(`<rect width="${width}" height="${height}" fill="#0b1020"/>`)
  parts.push(
    `<text x="${padX}" y="30" fill="#e8ecf8" font-size="18" font-weight="600">Formaciones — ${esc(model.title || '')}</text>`,
  )

  groups.forEach((g, gi) => {
    const x = padX + gi * (colW + colGap)
    const members = persons.filter((p) => filled(cell(membership, g.name, p.name)))
    parts.push(
      `<text x="${x}" y="${headH + 18}" fill="#9fb3ff" font-size="15" font-weight="700">${esc(g.name)}</text>`,
    )
    const meta = [g.fields['formed-year'], g.fields['origin-city'], g.fields.status]
      .filter(Boolean)
      .join(' · ')
    parts.push(`<text x="${x}" y="${headH + 36}" fill="#7f8aa8" font-size="11">${esc(meta)}</text>`)
    let y = headH + 62
    for (const p of members) {
      const tenure = cell(membership, g.name, p.name)
      parts.push(
        `<text x="${x}" y="${y}" fill="#e8ecf8" font-size="13">${esc(p.name)}</text>` +
          `<text x="${x + 196}" y="${y}" fill="#7f8aa8" font-size="11">${esc(tenure === 'X' ? '' : tenure)}</text>`,
      )
      y += rowH - 8
      const played = instrumentsOf(p.name)
      if (played.length) {
        parts.push(
          `<text x="${x + 14}" y="${y}" fill="#5ee0b0" font-size="11">${esc(played.join(' · '))}</text>`,
        )
      } else {
        parts.push(`<text x="${x + 14}" y="${y}" fill="#4a5470" font-size="11">—</text>`)
      }
      y += 8
    }
    if (!byPerson.size) parts.push(`<text x="${x}" y="${y}" fill="#4a5470" font-size="11">sin músicos</text>`)
  })

  const legend = instruments.map((i) => `${i.name} (${i.fields.family || '—'})`).join('   ·   ')
  parts.push(
    `<text x="${padX}" y="${height - 14}" fill="#7f8aa8" font-size="11">Instrumentos en el modelo: ${esc(legend)}</text>`,
  )
  parts.push('</svg>')
  return parts.join('\n') + '\n'
}

function main() {
  const [modelPath = 'kNNowledge/idi-music-bands_NN.md', outPath = 'artifacts/music/lineup.svg', changesetPath] =
    process.argv.slice(2)

  if (!fs.existsSync(modelPath)) {
    console.error(`render-lineup-svg: modelo no encontrado: ${modelPath}`)
    process.exit(2)
  }
  const text = fs.readFileSync(modelPath, 'utf-8')
  const title = /^title: "?(.*?)"?$/m.exec(text)?.[1] ?? ''
  const model = parseElements(text)
  model.title = title
  const matrices = parseMatrices(text)
  const membership = matrices[Object.keys(matrices).find((k) => k.startsWith('band-membership')) ?? '']
  const personInstrument =
    matrices[Object.keys(matrices).find((k) => k.startsWith('person-instrument')) ?? '']

  if (!model['Music Group'].length) {
    console.error('render-lineup-svg: el modelo no tiene elementos Music Group')
    process.exit(1)
  }

  const svg = buildSvg(model, membership, personInstrument)
  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  fs.writeFileSync(outPath, svg, 'utf-8')

  // Campos derivados: se calculan acá y se proponen, nunca se escriben.
  // El id del modelo es el stem del archivo (`<name>_<blueprint>_NN.md`).
  const modelId = path.basename(modelPath).replace(/_NN\.md$/i, '')
  const evidence = `${modelPath.replace(/\\/g, '/')}@## NN matrices: band-membership`
  const operations = []
  for (const g of model['Music Group']) {
    const n = model.Person.filter((p) => filled(cell(membership, g.name, p.name))).length
    operations.push({
      op: 'update_field',
      target: `${modelId}@${g.fields.slug}&members-count`,
      to: String(n),
      evidence,
    })
  }
  for (const p of model.Person) {
    const n = model.Instrument.filter((i) => filled(cell(personInstrument, p.name, i.name))).length
    operations.push({
      op: 'update_field',
      target: `${modelId}@${p.fields.slug}&instruments-count`,
      to: String(n),
      evidence,
    })
  }
  for (const i of model.Instrument) {
    const n = model.Person.filter((p) => filled(cell(personInstrument, p.name, i.name))).length
    operations.push({
      op: 'update_field',
      target: `${modelId}@${i.fields.slug}&players-count`,
      to: String(n),
      evidence,
    })
  }

  if (changesetPath) {
    fs.mkdirSync(path.dirname(changesetPath), { recursive: true })
    fs.writeFileSync(
      changesetPath,
      JSON.stringify({ title: 'Derived counts from the lineup', operations }, null, 2) + '\n',
      'utf-8',
    )
  }

  console.log(
    `render-lineup-svg: ${model['Music Group'].length} banda(s), ${model.Person.length} persona(s), ` +
      `${model.Instrument.length} instrumento(s) -> ${outPath}`,
  )
  if (changesetPath) console.log(`render-lineup-svg: ${operations.length} campo(s) derivados -> ${changesetPath}`)
}

main()
