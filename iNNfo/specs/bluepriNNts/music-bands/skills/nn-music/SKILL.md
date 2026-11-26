---
name: nn-music
description: |
  Skill del bluepriNNt `music-bands`. Trae los dos scripts que el procedimiento
  `add-music-group` invoca: `render-lineup-svg.mjs` dibuja el diagrama banda -> músico ->
  instrumento y propone los campos derivados, y `fetch-instrument-images.mjs` busca una
  imagen por instrumento en Wikimedia Commons y propone los cambios que escriben `image` e
  `image-credit`. Los dos leen el mismo documento de nivel 3 y ninguno escribe el modelo:
  devuelven un changeset para que un agente lo aplique. Triggers: music-bands, lineup,
  instrumentos, imagen de instrumento, lineup svg.
version: "V_0-1-0"
last_updated: 2026-11-26
license: MIT
depends_on:
  binaries:
    - node
---

# nn-music

Dos scripts, un contrato: **leer el modelo, escribir un artefacto, proponer el changeset**.
Ninguno de los dos escribe `kNNowledge/`: los campos derivados y las imágenes se aplican
después, con `propose_changeset` / `apply_change`, para que quede el registro del cambio.

## Uso

Ambos se corren desde la raíz del domaiNN y sin dependencias externas (Node.js 18 o
superior, sólo módulos nativos).

```bash
# Diagrama SVG + campos derivados
node specs/bluepriNNts/music-bands/skills/nn-music/scripts/render-lineup-svg.mjs \
  kNNowledge/idi-music-bands_NN.md artifacts/music/lineup.svg artifacts/music/derived-changeset.json

# Imágenes de instrumentos + changeset de image e image-credit
node specs/bluepriNNts/music-bands/skills/nn-music/scripts/fetch-instrument-images.mjs \
  kNNowledge/idi-music-bands_NN.md library/instruments artifacts/music/image-changeset.json
```

## Contrato de los cambioset

El tercer argumento es opcional. Si se pasa, el script escribe un JSON con la forma que
acepta `propose_changeset`:

```json
{ "title": "...", "operations": [ { "op": "update_field", "target": "...", "to": "...", "evidence": "..." } ] }
```

Aplicarlo es una decisión del agente o de la persona: el script nunca la toma.

## Lo que no hace

- No crea elementos ni matrices: eso es el procedimiento, no el script.
- No inventa datos que el modelo no tenga. Un músico sin instrumento asignado no aparece en
  el diagrama y no suma a `instruments-count`.
- `fetch-instrument-images.mjs` no verifica licencias. Deja `image-credit` con la página del
  archivo en Commons; atribuir y revisar la licencia es trabajo de quien aplica. Si no
  encuentra imagen, deja el instrumento sin tocar y lo informa.
