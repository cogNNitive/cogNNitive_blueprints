# Core mirror and tests

The blueprint is self-sufficient: it regenerates its engine copy and runs its tests without touching the cogNNitive engine and without depending on its internal layout. Run everything from `skills/nn-conntent/`.

## Core mirror (`scripts/lib/nn-core.generated.cjs`)

The mirror is a zero-dependency CommonJS bundle of the engine code the skill reuses (scope, parser, changeset, apply). The blueprint owns every input:

| File | Role |
| --- | --- |
| `scripts/core-mirror/coNNtent.entry.ts` | The bundle entry: the exact engine symbols the skill consumes. |
| `core-mirror.lock.json` | The pinned public engine release (tag, commit, tarball sha256) and the exact build toolchain versions. |
| `scripts/build-core-mirror.mjs` | The builder. |

```
npm run build:core-mirror          # download the pinned release, rebuild, overwrite the mirror
npm run check:mirror               # rebuild into a temp dir, compare byte for byte; exit 1 on drift
node scripts/build-core-mirror.mjs --engine-dir <path>   # use a local engine checkout as the source (read only; offline source)
node scripts/build-core-mirror.mjs --update-lock         # after bumping engine.tag in the lock: record the new tarball sha256
```

The builder works in a temp directory outside the blueprint: it downloads `https://codeload.github.com/<repo>/tar.gz/refs/tags/<tag>`, verifies the sha256 from the lock, extracts only the engine sources the entry needs, installs the pinned toolchain with `npm install` (esbuild, typescript, yaml, zod, the MCP SDK), compiles nn-core, and bundles the entry. Network and npm are needed even with `--engine-dir` (the toolchain install); the engine sources are not.

To move to a newer engine release: edit `engine.tag` and `engine.commit` in the lock, run `node scripts/build-core-mirror.mjs --update-lock`, then `npm run build:core-mirror`, and run the suites.

## Tests

```
npm test            # skill suite: test/**/*.test.mjs
npm run test:repo   # blueprint-level tests: ../../../../../dev/tests/repo/{test,scripts} (the tests live in the owning domaiNN, `coNNtent_NN/dev/tests`, not in the published package)
npm run test:all    # both
```

`dev/tests/repo` (in the owning domaiNN, outside the published package) resolves the blueprint from its own location and uses the installed toolchain (`~/.agents/console`, override with `INNFO_CONSOLE_DIR`; `~/.agents/mcp/nn-mcp.bundle.js`). Layout: `dev/tests/repo/test` (suites and `helpers/`), `dev/tests/repo/scripts` (dev tooling and its tests), `dev/tests/fixtures` (vendored frozen fixtures such as `video-golden`). The console tests boot the installed `nn-console.bundle.js` in jsdom (`test/helpers/console-env.mjs`; jsdom is a pinned devDependency of this package, so run `npm install` in `skills/nn-conntent/` first). Only the `blueprintVerdict` sub-cases of the p6/p7 clean-room tests need engine sources: they skip with a clear reason unless `NN_ENGINE_DIR` points to an engine checkout. The mirror freshness test (a network build) runs only with `NN_MIRROR_CHECK=1`.
