#!/usr/bin/env node
/**
 * fetch-instrument-images.mjs — busca una imagen de cada instrumento del modelo en
 * Wikimedia Commons, la guarda en disco y deja el changeset que escribe `image` e
 * `image-credit`.
 *
 * Uso:
 *   node fetch-instrument-images.mjs <modelo_NN.md> [library/instruments] [changeset.json]
 *
 * No escribe el modelo. Sin dependencias: `fetch` global de Node 18 o superior.
 */

import fs from 'node:fs'
import path from 'node:path'

const API = 'https://commons.wikimedia.org/w/api.php'
const UA = 'nn-music/0.1 (bluepriNNt music-bands; instrument image fetch)'

function parseInstruments(text) {
  const out = []
  let concept = null
  let current = null
  for (const line of text.split(/\r?\n/)) {
    if (/^# NN /.test(line)) {
      concept = /^# NN matrices:/.test(line) ? null : line.replace(/^# NN /, '').trim()
      current = null
      continue
    }
    const e = /^## NN ([^:]+?): (.+)$/.exec(line)
    if (e) {
      current = e[1].trim() === concept ? { name: e[2].trim(), fields: {} } : null
      if (current) out.push(current)
      continue
    }
    if (!current) continue
    const f = /^([a-z0-9_-]+):: (.*)$/.exec(line)
    if (f) current.fields[f[1]] = f[2].trim()
  }
  return out.filter((el) => {
    const isInstrument = el.fields.family !== undefined
    if (!el.fields.slug) {
      el.fields.slug = el.name
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
    }
    return isInstrument
  })
}

async function searchCommons(query) {
  const url =
    `${API}?action=query&format=json&formatversion=2&generator=search` +
    `&gsrnamespace=6&gsrlimit=6&gsrsearch=${encodeURIComponent(query)}` +
    `&prop=imageinfo&iiprop=url|mime&iiurlwidth=640`
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } })
  if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`)
  const body = await res.json()
  const pages = body?.query?.pages ?? []
  for (const page of pages) {
    const info = page?.imageinfo?.[0]
    if (info?.thumburl && /^image\//.test(info.mime ?? '') && info.mime !== 'image/svg+xml') {
      return { thumburl: info.thumburl, mime: info.mime, title: page.title }
    }
  }
  return null
}

async function download(url, dest) {
  const res = await fetch(url, { headers: { 'User-Agent': UA } })
  if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`)
  const buf = Buffer.from(await res.arrayBuffer())
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  fs.writeFileSync(dest, buf)
  return buf.length
}

const extOf = (mime) =>
  ({ 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' })[mime] ?? '.jpg'

async function main() {
  const [modelPath = 'kNNowledge/idi-music-bands_NN.md', libraryDir = 'library/instruments', changesetPath] =
    process.argv.slice(2)

  if (!fs.existsSync(modelPath)) {
    console.error(`fetch-instrument-images: modelo no encontrado: ${modelPath}`)
    process.exit(2)
  }

  const instruments = parseInstruments(fs.readFileSync(modelPath, 'utf-8'))
  if (!instruments.length) {
    console.error('fetch-instrument-images: el modelo no declara elementos Instrument')
    process.exit(1)
  }

  const modelId = path.basename(modelPath).replace(/_NN\.md$/i, '')
  const operations = []
  const skipped = []
  let fetched = 0

  for (const inst of instruments) {
    const slug = inst.fields.slug
    const query = `${inst.fields.name} musical instrument filetype:bitmap`
    let found = null
    try {
      found = await searchCommons(query)
    } catch (err) {
      skipped.push(`${slug}: búsqueda falló (${err.message})`)
      continue
    }
    if (!found) {
      skipped.push(`${slug}: sin resultados en Commons`)
      continue
    }
    const dest = path.join(libraryDir, slug + extOf(found.mime)).split(path.sep).join('/')
    try {
      const size = await download(found.thumburl, dest)
      // El script es dueño de los archivos que nombra: borra un hermano del mismo slug
      // que quedó de una corrida anterior con otro formato.
      if (fs.existsSync(libraryDir)) {
        for (const name of fs.readdirSync(libraryDir)) {
          const stale = path.join(libraryDir, name).split(path.sep).join('/')
          if (stale !== dest && name.startsWith(`${slug}.`)) fs.rmSync(stale)
        }
      }
      console.log(`  ${slug}: ${(size / 1024).toFixed(0)} KB -> ${dest}`)
      fetched++
    } catch (err) {
      skipped.push(`${slug}: descarga falló (${err.message})`)
      continue
    }
    const credit = `https://commons.wikimedia.org/wiki/${encodeURIComponent(found.title.replace(/ /g, '_'))}`
    operations.push(
      { op: 'update_field', target: `${modelId}@${slug}&image`, to: dest, evidence: credit },
      { op: 'update_field', target: `${modelId}@${slug}&image-credit`, to: credit, evidence: credit },
    )
  }

  if (changesetPath && operations.length) {
    fs.mkdirSync(path.dirname(changesetPath), { recursive: true })
    fs.writeFileSync(
      changesetPath,
      JSON.stringify({ title: 'Instrument images from Wikimedia Commons', operations }, null, 2) + '\n',
      'utf-8',
    )
  }

  console.log(
    `fetch-instrument-images: ${instruments.length} instrumento(s), ${fetched} imagen(es) nueva(s), ` +
      `${operations.length / 2} changeset op(s)${changesetPath ? ` -> ${changesetPath}` : ''}`,
  )
  for (const s of skipped) console.log(`  omitido ${s}`)
  if (!operations.length) process.exit(1)
}

main()
