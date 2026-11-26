---
level: 3
parent_spec:
  name: "procedures_V_0-6-1"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/procedures/spec_NN.md"
knowledge_version: "V_0-1-0"
title: "Add a Music Group"
slots:
  - { name: group, kind: value, required: true }
  - { name: model, kind: value, required: false, default: "kNNowledge/idi-music-bands_NN.md" }
  - { name: out, kind: value, required: false, default: "artifacts/music/lineup.svg" }
---

> [!NOTE]
> This is an **iNNfo document** — a plain-text Markdown file. Es un procedimiento: declara
> pasos ordenados sobre cualquier documento de nivel 3 que instancie el bluepriNNt
> `music-bands`. El slot `group` es el slug de la banda que se da de alta.

# NN index

* [[Work]]
* [[Artifact]]
* [[Tools]]

# NN Work

Los cuatro pasos del alta siguen este orden y no se reordenan: primero existe la banda,
después las personas, después los instrumentos, y sólo al final se cruzan en las matrices.
Los pasos 3b y 4b son de motor (`executor:: engine`) y corren scripts que viajan dentro del
paquete del bluepriNNt, en `specs/bluepriNNts/music-bands/skills/nn-music/scripts/`. Las
rutas son relativas a la raíz del domaiNN, que es el directorio de trabajo del motor.

## NN Work: Add a Music Group
slug:: add-a-music-group
step_type:: task
condition:: El domaiNN tiene el bluepriNNt music-bands instalado
input:: @music-bands-model
output:: @music-bands-model
output_status:: verified
tool:: @ai-agent
executor:: agent
scope:: internal
Da de alta una banda completa: crea el elemento de la banda, agrega a sus músicos, agrega
los instrumentos que usan y los cruza en las matrices.

## NN Work: Create the Band
slug:: create-the-band
parent:: @add-a-music-group
step_type:: task
next:: @add-the-musicians
condition:: El slug {group} no existe todavía en el modelo
input:: @music-bands-model
output:: @band-element
output_status:: verified
tool:: @ai-agent
executor:: agent
scope:: internal
Agrega un elemento `Music Group` con su `name`, `formed-year`, `origin-city`,
`origin-country`, `genres`, `status` y `active-years`. El `status` arranca en `active`
porque el ciclo de vida declarado no permite otro valor inicial.

## NN Work: Add the Musicians
slug:: add-the-musicians
parent:: @add-a-music-group
step_type:: task
next:: @add-the-instruments
condition:: La banda {group} existe
input:: @band-element
output:: @musicians-set
output_status:: verified
tool:: @ai-agent
executor:: agent
scope:: internal
Agrega un elemento `Person` por músico con `name`, `birth-date`, `nationality` y `role`.
Un músico que ya existe en el modelo no se duplica: se reutiliza su slug.

## NN Work: Add the Instruments
slug:: add-the-instruments
parent:: @add-a-music-group
step_type:: task
next:: @fetch-instrument-images
condition:: Los músicos están cargados
input:: @musicians-set
output:: @instruments-set
output_status:: verified
tool:: @ai-agent
executor:: agent
scope:: internal
Agrega un elemento `Instrument` por instrumento con `name`, `family` y `typical-role`.
La `family` es un enum cerrado de cuatro valores; un instrumento que no entra en ninguno
no se carga en este bluepriNNt.

## NN Work: Fetch Instrument Images
slug:: fetch-instrument-images
parent:: @add-a-music-group
step_type:: task
next:: @assign-instruments
condition:: Los instrumentos están cargados
input:: @instruments-set
output:: @instrument-images
output_status:: verified
tool:: @command-line-interface
executor:: engine
command:: node specs/bluepriNNts/music-bands/skills/nn-music/scripts/fetch-instrument-images.mjs "{model}" "library/instruments" "artifacts/music/image-changeset.json"
scope:: internal
Busca una imagen de cada instrumento en Wikimedia Commons, la guarda en
`library/instruments/<slug>.jpg` y deja escrito `artifacts/music/image-changeset.json` con
las operaciones que escriben `image` e `image-credit` de cada elemento. El script no escribe
el modelo: devuelve el changeset, y aplicarlo es una decisión aparte.

## NN Work: Assign Instruments
slug:: assign-instruments
parent:: @add-a-music-group
step_type:: task
next:: @render-lineup
condition:: Los instrumentos tienen imagen
input:: @instrument-images
output:: @music-bands-model
output_status:: verified
tool:: @ai-agent
executor:: agent
scope:: internal
Completa las tres matrices: `band-membership` con `tipo años` por celda,
`person-instrument` con los años de cada músico en cada instrumento, y `band-instruments`
con la proyección de la banda sobre cada instrumento.

## NN Work: Render the Lineup
slug:: render-lineup
parent:: @add-a-music-group
step_type:: task
condition:: Las matrices están completas
input:: @music-bands-model
output:: @lineup-svg
output_status:: verified
tool:: @command-line-interface
executor:: engine
command:: node specs/bluepriNNts/music-bands/skills/nn-music/scripts/render-lineup-svg.mjs "{model}" "{out}" "artifacts/music/derived-changeset.json"
scope:: internal
Dibuja el diagrama banda -> músico -> instrumento en SVG, y escribe en
`artifacts/music/derived-changeset.json` las operaciones que materializan los campos
derivados `members-count`, `instruments-count` y `players-count`.

# NN Artifact

## NN Artifact: Music Bands Model
slug:: music-bands-model
type:: input
required:: true
verify:: file:kNNowledge/*_music-bands_NN.md
description:: El documento de nivel 3 que instancia el bluepriNNt music-bands.

## NN Artifact: Band Element
slug:: band-element
type:: intermediate
verify:: element:@add-a-music-group
description:: El elemento Music Group de la banda que se está dando de alta.

## NN Artifact: Musicians Set
slug:: musicians-set
type:: intermediate
description:: Los elementos Person de la banda.

## NN Artifact: Instruments Set
slug:: instruments-set
type:: intermediate
description:: Los elementos Instrument que usa la banda.

## NN Artifact: Instrument Images
slug:: instrument-images
type:: intermediate
verify:: file:library/instruments/*.jpg
description:: Una imagen por instrumento, más el changeset que escribe image e image-credit.

## NN Artifact: Lineup Svg
slug:: lineup-svg
type:: output
verify:: file:artifacts/music/lineup.svg
description:: Diagrama SVG de la formación, generado por render-lineup-svg.mjs.

# NN Tools

## NN Tools: AI Agent
slug:: ai-agent
type:: agent
description:: Lee y escribe el modelo a través de changesets.

## NN Tools: Command Line Interface
slug:: command-line-interface
type:: script
description:: Ejecuta los scripts del paquete desde la raíz del domaiNN.

## NN Tools: Wikimedia Commons Api
slug:: wikimedia-commons-api
type:: api
description:: Fuente de las imágenes de instrumentos; no requiere credenciales.
