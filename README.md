# cogNNitive_blueprints

Distribución de bluepriNNts que no viven en el repositorio central. Un bluepriNNt es la
unidad independiente de este repositorio: un esquema de nivel 2 con las carpetas que el
motor ya conoce (`procedures/`, `skills/`), publicado con el mismo catálogo y el mismo
instalador que el resto del ecosistema.

## Forma del repositorio

```
iNNfo/specs/bluepriNNts/
  catalog.json                        catálogo generado, no escrito a mano
  <blueprint>/spec_NN.md              el esquema (nivel 2)
  <blueprint>/procedures/*_NN.md      procedimientos (nivel 3, bluepriNNt procedures)
  <blueprint>/skills/<name>/SKILL.md  capacidad ejecutable embebida
```

La ruta `iNNfo/specs/bluepriNNts/<name>/spec_NN.md` no es una elección de este repositorio:
es la ruta que `skills-manager.js install --blueprint` busca en cualquier repositorio.

## BluepriNNts publicados

| Nombre | Versión | Qué modela |
|---|---|---|
| `music-bands` | `V_0-1-0` | Bandas, músicos e instrumentos, con matrices de membresía y de instrumentos |

## Instalar

```bash
COGNNITIVE_CATALOG=https://raw.githubusercontent.com/cogNNitive/cogNNitive_blueprints/main/iNNfo/specs/bluepriNNts/catalog.json \
  node ~/.agents/skills/nn-skills-lifecycle/scripts/skills-manager.js install \
  --blueprint music-bands --repo cogNNitive/cogNNitive_blueprints --yes
```

El instalador baja el tarball del `release_tag` que declara el catálogo, copia la carpeta del
paquete a `~/.agents/bluepriNNts/music-bands/` y proyecta la skill embebida. En un domaiNN,
el paquete también se puede dejar directamente en `specs/bluepriNNts/music-bands/`: ésa es la
primera capa de resolución y no necesita red.

## Regenerar el catálogo

```bash
node <cogNNitive>/scripts/blueprint-catalog.mjs \
  --root iNNfo/specs/bluepriNNts \
  --out  iNNfo/specs/bluepriNNts/catalog.json
```

`release_tag` sale del tag `blueprints-v*` cuyo árbol coincide con `HEAD`, así que el orden es
commit, tag, regenerar. Un `release_tag: null` significa que el instalador va a rechazar el
blueprint con "not yet released".

## Lo que este repositorio no hace

- No define un formato nuevo: cada paquete es la misma carpeta de bluepriNNt que el motor ya
  resuelve.
- No publica versiones históricas por carpeta: el contenido que se instala es el de un tag.
