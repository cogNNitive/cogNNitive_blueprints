# cogNNitive_blueprints

Distribution home for the bluepriNNts that no longer live in the core repository.
A bluepriNNt is a level-2 schema; this repository publishes each one as a
**package**: an immutable zip plus a version index, addressed by a stable URL.

```
base = https://raw.githubusercontent.com/cogNNitive/cogNNitive_blueprints/main
package address = <base>/<name>
```

## Repository layout

```
<name>/versions.json          the version index the installer reads
<name>/<name>_<version>.zip   the immutable archive of that version
<name>/spec_NN.md             the schema, extracted from the published zip
<name>/blueprint.json         the manifest, extracted from the published zip
<name>/procedures/*_NN.md     procedures (when the bluepriNNt has them)
<name>/skills/<skill>/...     embedded executable capabilities (when present)
<name>/samples/*_NN.md        samples, when the bluepriNNt ships them
catalog.json                  hand-maintained list of the curated packages (see below)
```

The zip is the source of truth for what gets installed. The extracted tree beside
it exists so the blueprint is browsable and reviewable in the repository without
downloading an archive; it is regenerated from the zip, never edited in place.

## versions.json

`<name>/versions.json` is the only file the installer fetches before it decides
what to install:

```json
{
  "versions": [
    {
      "version": "V_0-4-2",
      "file": "analysis_V_0-4-2.zip",
      "digest": "sha256:8ebde50a73eea0f37f7c26cf0b3145ebf5210c730aebb9ad5c7d657aab22073d"
    }
  ]
}
```

- `version` - the bluepriNNt version, matching `blueprint.json` and `spec_NN.md`.
- `file` - the archive name, resolved relative to the same directory.
- `digest` - `sha256:<hex>` of the archive bytes.

The installer picks the highest version, downloads `<base>/<name>/<file>`, and
refuses to install unless the served bytes hash to exactly the declared `digest`.
A version that has been published never changes: new content means a new version.

Entries accumulate. Publishing a new version appends to the list and leaves the
earlier entries and their archives in place, so the highest entry is the one that
gets installed and every earlier archive stays downloadable at its own name.

## Install

```bash
node ~/.agents/skills/nn-skills-lifecycle/scripts/skills-manager.js install \
  --blueprint-url https://raw.githubusercontent.com/cogNNitive/cogNNitive_blueprints/main/analysis
```

`--blueprint-url` takes the **package address**, not the zip: the installer appends
`/versions.json`, verifies the digest, and installs into `~/.agents/bluepriNNts/<name>/`.

Add `--replace` to overwrite an existing copy that came from a different origin
(the old catalog channel, or another address). Without it, the install is refused
when a unit of that name is already present from elsewhere.

Local archives use `--blueprint-file <path-to.zip>` with the same digest checks.

## catalog.json

`catalog.json` at the repository root is a hand-maintained list of the curated
packages: one entry per package with its name, description, address and versions URL. It
carries no version or digest on purpose. The latest version and its digest live only in
`<name>/versions.json`, the single source the installer and the landing pages read, so
there is no second copy to drift.

## Publishing a package

The owning domaiNN keeps the source under `specs/bluepriNNts/<name>/`. To publish:

1. Set `distribution_url` in `<domain>/specs/bluepriNNts/<name>/blueprint.json` to
   `<base>/<name>`. That field travels inside the archive, so `status` can find the
   published index from the installed copy.
2. Run the publisher, which installs the candidate into a throwaway domaiNN,
   validates its samples, creates one instance per distributed concept, and only
   writes the zip and `versions.json` when `check_domain` is clean:

   ```bash
   node ~/.agents/skills/nn-skills-lifecycle/scripts/skills-manager.js publish <name> \
     --domain <path-to-domain> --out <path-to-out-dir>
   ```

3. Copy the produced `<name>_<version>.zip` and `versions.json` into `<name>/`,
   extract the zip into `<name>/`. Edit `catalog.json` only when the package is added to or
   removed from the curated list. Keep every earlier
   archive: a published version is immutable, so a new build is a new version.

## Pull-request gate

The checks and the landing generator run from cogNNitive's `main`, so a change merged there can change this repository's gate and pages without a commit here.

`.github/workflows/verify.yml` runs cogNNitive's `scripts/blueprint-repo-verify.mjs` on
every pull request to `main`. It fails when:

- an archive's sha256 does not match the digest its `versions.json` lists, or a listed
  archive is missing;
- a package the PR changes has no `name` in its `versions.json`, or a different one;
- the archive of an already published version changed, or a published version left the
  index;
- a changed package, installed and hydrated into a copy of the showcase domaiNN, makes
  `check_domain` report an error with an empty global store.

## Site

`.github/workflows/pages.yml` publishes this repository at
`https://blueprints.cognnitive.com` on every push to `main`. It generates, with cogNNitive's
`scripts/blueprint-landings.mjs`, a landing `<name>/index.html` and an agent manifest
`<name>/use.md` per package plus the gallery `index.html`; they are never committed. A
landing URL is also the package address, so `I want to use https://blueprints.cognnitive.com/<name>`
installs that package.

The showcase domaiNN `showcase/brightwater-cooperative_NN/` holds one model per catalog
bluepriNNt; its console is linked from every landing.

## music-bands

`music-bands/` is the blueprint this repository originally served through the
catalog-and-release-tag mechanism. It is kept at the root for continuity but is
**not** a package address: it has no `blueprint.json`, no `versions.json` and no
owning domaiNN here yet, so it does not appear in `catalog.json` and cannot be
installed with `--blueprint-url`. The fifteen packages above are the published
catalogue.