---
spec_version: "V_0-9-0"
spec_url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive_blueprints/main/iNNfo/specs/bluepriNNts/music-bands/spec_NN.md"
level: 2
parent_spec:
  name: "iNNfo_V_0-9-0"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/iNNfo_V_0-9-0_NN.md"
blueprint_name: "music-bands"
blueprint_version: "V_0-1-0"
title: "Music Bands App"
procedures:
  - id: "add-music-group"
    name: "Add a Music Group"
    path: "procedures/add_music_group_procedures_NN.md"
validation:
  conditional_fields:
    music-group: [dissolved_year]
    instrument: [typical_role]
relationship_types:
  hierarchy:
    enabled: true
    via: "index block"
  evaluable_matrix:
    enabled: true
  graph_edge:
    enabled: true
  sequence:
    enabled: false
---

> [!NOTE]
> This is an **iNNfo document** — a plain-text Markdown file. Open it with any text editor;
> [cogNNitive](https://cognnitive.com/innfo/) shows it in the domain console.
> It is a level 2 **bluepriNNt**: a domain schema, not domain data. The domain data that
> instantiates it is a separate level 3 kNNowledge document.

# NN index

* [[Music Group]]
* [[Person]]
* [[Instrument]]

# NN Concept Definition

## NN Concept Definition: Music Group
slug:: music-group
icon:: users
type:: list
color:: blue
weight:: 100

## NN Concept Definition: Person
slug:: person
icon:: user-round
type:: list
color:: purple
weight:: 90

## NN Concept Definition: Instrument
slug:: instrument
icon:: guitar
type:: list
color:: orange
weight:: 80

# NN Field Definition

## NN Field Definition: name
slug:: name
concept:: [Music Group, Person, Instrument]
type:: string
description:: Nombre propio del elemento tal como se lo conoce públicamente.

## NN Field Definition: formed-year
slug:: formed-year
concept:: Music Group
type:: number
description:: Año de formación de la banda (cuatro dígitos, sin mes ni día).

## NN Field Definition: origin-city
slug:: origin-city
concept:: Music Group
type:: string
description:: Ciudad donde la banda se formó.

## NN Field Definition: origin-country
slug:: origin-country
concept:: Music Group
type:: string
description:: País de origen de la banda.

## NN Field Definition: genres
slug:: genres
concept:: Music Group
type:: select
multiple:: true
options:: [rock, blues, rhythm-and-blues, hard-rock, folk, psychedelic-rock, pop, blues-rock, rock-and-roll]
description:: Géneros musicales asociados a la banda. Un elemento puede declarar más de uno.

## NN Field Definition: status
slug:: status
concept:: Music Group
type:: select
options:: [active, on-hiatus, disbanded, reunited]
transitions:: {"": ["active"], "active": ["on-hiatus", "disbanded"], "on-hiatus": ["active", "disbanded"], "disbanded": ["reunited"], "reunited": ["active", "disbanded"]}
description:: Estado actual de la banda. El ciclo de vida declarado impide saltar de disbanded a active sin pasar por reunited.

## NN Field Definition: dissolved-year
slug:: dissolved-year
concept:: Music Group
type:: number
description:: Año de disolución. Requerido cuando status es disbanded; lo declara validation.conditional_fields.

## NN Field Definition: active-years
slug:: active-years
concept:: Music Group
type:: string
description:: Rango de actividad en texto libre, por ejemplo 1962-1993 o 1962-present.

## NN Field Definition: homepage
slug:: homepage
concept:: Music Group
type:: url
description:: Sitio oficial de la banda.

## NN Field Definition: notes
slug:: notes
concept:: Music Group
type:: markdown_inline
description:: Nota curta de una línea que el autor agrega al elemento.

## NN Field Definition: members-count
slug:: members-count
concept:: Music Group
type:: number
description:: Derivado — no se escribe a mano. Cuenta las columnas marcadas en la matriz band-membership y lo materializa el script render-lineup-svg.mjs.

## NN Field Definition: birth-date
slug:: birth-date
concept:: Person
type:: string
description:: Fecha de nacimiento en formato ISO 8601 (AAAA-MM-DD). iNNfo no tiene un tipo date: una fecha es un string con formato declarado.

## NN Field Definition: nationality
slug:: nationality
concept:: Person
type:: string
description:: Nacionalidad del músico.

## NN Field Definition: role
slug:: role
concept:: Person
type:: select
options:: [vocals, guitar, bass, drums, keyboards, harmonica, saxophone, percussion]
description:: Rol principal del músico en la banda.

## NN Field Definition: instruments-count
slug:: instruments-count
concept:: Person
type:: number
description:: Derivado — no se escribe a mano. Cuenta las columnas marcadas en la matriz person-instrument y lo materializa el script render-lineup-svg.mjs.

## NN Field Definition: family
slug:: family
concept:: Instrument
type:: select
options:: [strings, percussion, keys, wind]
description:: Familia organológica del instrumento.

## NN Field Definition: typical-role
slug:: typical-role
concept:: Instrument
type:: string
description:: Función típica del instrumento dentro de una banda. Requerido para todo instrumento; lo declara validation.conditional_fields.

## NN Field Definition: image
slug:: image
concept:: Instrument
type:: image
description:: Imagen del instrumento, relativa a la raíz del domaiNN. La escribe el script fetch-instrument-images.mjs.

## NN Field Definition: image-credit
slug:: image-credit
concept:: Instrument
type:: url
description:: Origen de la imagen registrada en image, para poder atribuirla.

## NN Field Definition: players-count
slug:: players-count
concept:: Instrument
type:: number
description:: Derivado — no se escribe a mano. Es el tamaño de la unión de bandas y personas que usan el instrumento, calculado por render-lineup-svg.mjs.

## NN Field Definition: tags
slug:: tags
concept:: *
type:: select
multiple:: true
options:: [founder, session, touring, inducted, solo-career, producer]
description:: Etiquetas transversales a los tres conceptos.

# NN Matrix Definition

## NN Matrix Definition: band-membership
slug:: band-membership
source:: Music Group
target:: Person
widget:: text
widget_config:: {"max_length": 80}
description:: Quién integra cada banda. Cada celda es texto libre porque el vínculo lleva dos datos — el tipo de membresía y los años de alta y baja — y una celda de matriz es escalar: se escriben juntos, por ejemplo founder 1962-1993.

## NN Matrix Definition: person-instrument
slug:: person-instrument
source:: Person
target:: Instrument
widget:: text
widget_config:: {"max_length": 40}
description:: Qué instrumento toca cada músico, con los años. La celda es el rango de años; la columna ya nombra el instrumento.

## NN Matrix Definition: band-instruments
slug:: band-instruments
source:: Music Group
target:: Instrument
widget:: text
widget_config:: {"max_length": 120}
description:: Proyección de la relación de tres vías banda/persona/instrumento sobre dos ejes: cada celda lista los músicos de esa banda que tocan ese instrumento. Es una vista derivada y con pérdida, no un vínculo propio.

# Music Bands

Este bluepriNNt modela el núcleo de una escena musical: bandas, músicos e instrumentos.
No modela canciones, discos ni giras; si un domaiNN los necesita, agrega sus propios
Conceptos con `add_concept` en lugar de estirar este esquema.

## Objetivos

1. Separar el esquema (este archivo) de los datos (un documento de nivel 3). El esquema
   puede cambiar de versión sin tocar una sola fila de la escena.
2. Mantener las relaciones en matrices, no en campos de referencia: una banda tiene
   varios músicos y un músico puede tocar varios instrumentos.
3. Ser distribuible: el paquete completo — esquema, procedimiento, catálogo, skills y
   defaults — se instala copiando una carpeta.

## Philosophy

Una banda no es una lista de nombres: es un conjunto de vínculos con años. Por eso el
peso del modelo está en las matrices, y los campos de cada Concepto describen al elemento
en sí mismo (cuándo nació esa persona, cuándo se formó esa banda), nunca su participación.

# Concept Guidance Documentation

## Music Group

### Summary
Una banda: el contenedor de una formación y su historia.

### Description
Una banda reúne personas alrededor de un nombre, un origen y una época. No lleva la lista de
sus integrantes en un campo: la membresía vive en la matriz `band-membership`, porque cada
vínculo tiene años propios y una persona puede pertenecer a más de una banda.

### Identification Strategy
El slug es el nombre en kebab-case sin artículo (`the-rolling-stones`). El título del
elemento es el nombre público, y es sólo texto de presentación: toda dirección usa el slug.

### Fields Reference
- `formed-year`: año de formación. Número, no string, para poder ordenar y filtrar.
- `genres`: lista cerrada con `multiple:: true`. Un género nuevo se agrega al bluepriNNt,
  no al dato.
- `status`: ciclo de vida declarado. Un dato que salta una arista es `TRANSITION_NOT_ALLOWED`.
- `dissolved-year`: lo exige `validation.conditional_fields` cuando `status` es `disbanded`.
- `members-count`: derivado. No se escribe; lo materializa el script del paquete.

### Methodologies
1. Crear el elemento con `status` en `active`: es el único valor alcanzable desde vacío.
2. Cargar `genres` como lista entre corchetes, nunca como texto separado por comas.
3. Si la banda ya no existe, mover `status` a `disbanded` y recién entonces escribir
   `dissolved-year`.

### Prompts
- "¿En qué año y en qué ciudad se formó la banda?"
- "¿Qué géneros se le asocian? Elegí sólo valores del enum."
- "Si está disuelta, ¿en qué año fue y cuál es el último estado válido?"

## Person

### Summary
Un músico. Existe con independencia de la banda: puede integrar varias.

### Description
Una persona es un elemento propio, no un campo de la banda. Así el mismo músico puede figurar
en dos matrices de membresía sin duplicar sus datos biográficos.

### Identification Strategy
Slug kebab-case del nombre completo (`john-paul-jones`). El título es el nombre público.

### Fields Reference
- `birth-date`: iNNfo no tiene tipo `date`; se usa `string` con formato ISO 8601 declarado
  en la descripción. Un lector que necesite la fecha la parsea con ese contrato.
- `role`: enum cerrado del rol principal; los instrumentos concretos van en la matriz.
- `instruments-count`: derivado, igual que `members-count`.

### Methodologies
1. Buscar el slug antes de crear: un músico que ya existe se reutiliza.
2. Escribir `birth-date` como `AAAA-MM-DD`.
3. Asignar `role` con un valor del enum y dejar los instrumentos para la matriz.

### Prompts
- "¿Cómo se llama el músico y cuál es su slug?"
- "¿Fecha de nacimiento exacta, en formato ISO?"
- "¿Cuál es su rol principal en esta banda?"

## Instrument

### Summary
Un instrumento con su familia organológica y una imagen.

### Description
Un instrumento es un elemento de catálogo compartido: la misma guitarra eléctrica la usan
varias personas de varias bandas, y el elemento se escribe una sola vez.

### Identification Strategy
Slug kebab-case del nombre en inglés (`electric-guitar`), aunque el nombre visible esté en
otro idioma.

### Fields Reference
- `family`: enum cerrado de cuatro familias.
- `typical-role`: obligatorio; lo declara `validation.conditional_fields`.
- `image`: tipo `image`. La ruta es relativa a la raíz del domaiNN.
- `players-count`: derivado; mide el uso del instrumento en toda la escena.

### Methodologies
1. Crear el elemento con `family` y `typical-role`.
2. Correr `fetch-instrument-images.mjs` y aplicar el changeset que produce.
3. Revisar la licencia de la imagen en `image-credit` antes de publicar.

### Prompts
- "¿A qué familia pertenece: strings, percussion, keys o wind?"
- "¿Qué función cumple típicamente en una banda?"

# Package Slots

Un paquete de bluepriNNt es la carpeta que contiene `spec_NN.md`. El motor ya conoce las
carpetas que pueden acompañarlo; este paquete usa dos y documenta por qué no usa las otras:

| Carpeta | Qué aporta | Quién la lee |
|---|---|---|
| `procedures/` | Documentos de procedimiento en nivel 3 | `list_blueprint_procedures`, `procedure_start` |
| `skills/` | Skills embebidas con sus scripts | `list_blueprint_skills`, y el instalador las proyecta |

`catalog/` y `defaults/` no se usan acá. `catalog/` existe en `coNNtent` porque publica
precios de proveedores de modelos: es dato del dominio del bluepriNNt, no una ranura
genérica. `defaults/` es el piso de `resolve_effective`, y en `coNNtent` funciona porque ese
bluepriNNt declara un Concepto propio (`Video Defaults`) para colgar las claves; sin un
Concepto que las sostenga no hay dónde ponerlas, y agregar un cuarto Concepto sólo para un
piso vacío sería peor que no declararlo. `samples/` es material de ejemplo, no capacidad.
