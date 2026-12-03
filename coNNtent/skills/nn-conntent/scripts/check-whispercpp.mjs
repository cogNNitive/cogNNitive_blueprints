#!/usr/bin/env node

/**
 * nn-conntent/scripts/check-whispercpp.mjs
 *
 * Checks whether local `whisper.cpp` (`whisper-cli`) and at least one `ggml-*.bin` model
 * are installed and discoverable.
 *
 * Discovery order for `whisper-cli`:
 *   1. `NN_WHISPER_CLI` environment variable (direct binary path or directory)
 *   2. `PATH` entries (`whisper-cli.exe` on Windows, `whisper-cli` on POSIX)
 *   3. Common local install locations:
 *      - Windows: `D:\whisper.cpp\Release\whisper-cli.exe`,
 *        `D:\whisper.cpp\build\bin\Release\whisper-cli.exe`, `D:\whisper.cpp\whisper-cli.exe`,
 *        `C:\whisper.cpp\Release\whisper-cli.exe`,
 *        `C:\whisper.cpp\build\bin\Release\whisper-cli.exe`, `C:\whisper.cpp\whisper-cli.exe`,
 *        `C:\Program Files\whisper.cpp\whisper-cli.exe`
 *      - POSIX: `/usr/local/bin/whisper-cli`, `/opt/homebrew/bin/whisper-cli`,
 *        `~/whisper.cpp/build/bin/whisper-cli`
 *
 * Discovery order for `ggml-*.bin` models:
 *   1. `NN_WHISPER_MODELS_DIR` environment variable
 *   2. Sibling `models/` folders derived from the discovered `whisper-cli` path
 *      (`<cliDir>/models`, `<cliDir>/../models`, `<cliDir>/../../models`)
 *   3. HyperFrames whisper cache (`~/.cache/hyperframes/whisper/models`)
 *
 * Usage:
 *   node check-whispercpp.mjs [--check] [--json]
 *
 * Exit codes:
 *   0  `whisper-cli` AND at least one `ggml-*.bin` model found
 *   1  binary or model missing
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MODEL_FILE_RE = /^ggml-(.+)\.bin$/i;

function isFile(filePath, { existsSync = fs.existsSync, statSync = fs.statSync } = {}) {
  try {
    return Boolean(filePath) && existsSync(filePath) && statSync(filePath).isFile();
  } catch {
    return false;
  }
}

function isDir(dirPath, { existsSync = fs.existsSync, statSync = fs.statSync } = {}) {
  try {
    return Boolean(dirPath) && existsSync(dirPath) && statSync(dirPath).isDirectory();
  } catch {
    return false;
  }
}

/**
 * Well-known default locations for `whisper-cli` when not on PATH.
 * @param {{ platform?: string, homedir?: string }} [options]
 * @returns {string[]}
 */
export function defaultCliCandidates({ platform = process.platform, homedir = os.homedir() } = {}) {
  if (platform === 'win32') {
    return [
      'D:\\whisper.cpp\\Release\\whisper-cli.exe',
      'D:\\whisper.cpp\\build\\bin\\Release\\whisper-cli.exe',
      'D:\\whisper.cpp\\whisper-cli.exe',
      'C:\\whisper.cpp\\Release\\whisper-cli.exe',
      'C:\\whisper.cpp\\build\\bin\\Release\\whisper-cli.exe',
      'C:\\whisper.cpp\\whisper-cli.exe',
      'C:\\Program Files\\whisper.cpp\\whisper-cli.exe',
    ];
  }
  return [
    '/usr/local/bin/whisper-cli',
    '/opt/homebrew/bin/whisper-cli',
    path.join(homedir, 'whisper.cpp', 'build', 'bin', 'whisper-cli'),
    path.join(homedir, 'whisper.cpp', 'whisper-cli'),
  ];
}

/**
 * Locates `whisper-cli` via `NN_WHISPER_CLI`, `PATH`, and well-known install directories.
 * @param {{
 *   env?: NodeJS.ProcessEnv,
 *   platform?: string,
 *   homedir?: string,
 *   existsSync?: typeof fs.existsSync,
 *   statSync?: typeof fs.statSync,
 *   extraCandidates?: string[],
 * }} [options]
 * @returns {{ found: boolean, path: string|null, source: 'env'|'path'|'known-dir'|null, checked: string[] }}
 */
export function findWhisperCli(options = {}) {
  const env = options.env || process.env;
  const platform = options.platform || process.platform;
  const homedir = options.homedir || os.homedir();
  const fsOps = {
    existsSync: options.existsSync || fs.existsSync,
    statSync: options.statSync || fs.statSync,
  };
  const exeNames = platform === 'win32' ? ['whisper-cli.exe', 'whisper-cli'] : ['whisper-cli'];
  const pathMod = platform === 'win32' ? path.win32 : path.posix;
  const checked = [];

  // 1. Explicit NN_WHISPER_CLI env var (file path or directory)
  const fromEnv = String(env.NN_WHISPER_CLI || '').trim();
  if (fromEnv) {
    checked.push(fromEnv);
    if (isFile(fromEnv, fsOps)) {
      return { found: true, path: fromEnv, source: 'env', checked };
    }
    if (isDir(fromEnv, fsOps)) {
      for (const exe of exeNames) {
        const candidate = pathMod.join(fromEnv, exe);
        checked.push(candidate);
        if (isFile(candidate, fsOps)) {
          return { found: true, path: candidate, source: 'env', checked };
        }
      }
    }
  }

  // 2. PATH entries
  const pathSep = platform === 'win32' ? ';' : ':';
  const rawPath = String(env.PATH || env.Path || '');
  for (const rawDir of rawPath.split(pathSep)) {
    const dir = rawDir.trim().replace(/^"|"$/g, '');
    if (!dir) continue;
    for (const exe of exeNames) {
      const candidate = pathMod.join(dir, exe);
      checked.push(candidate);
      if (isFile(candidate, fsOps)) {
        return { found: true, path: candidate, source: 'path', checked };
      }
    }
  }

  // 3. Well-known install locations
  const known = [
    ...(options.extraCandidates || []),
    ...defaultCliCandidates({ platform, homedir }),
  ];
  for (const candidate of known) {
    checked.push(candidate);
    if (isFile(candidate, fsOps)) {
      return { found: true, path: candidate, source: 'known-dir', checked };
    }
  }

  return { found: false, path: null, source: null, checked };
}

/**
 * Discovers candidate directories and installed `ggml-*.bin` model files.
 * @param {{
 *   cliPath?: string|null,
 *   env?: NodeJS.ProcessEnv,
 *   platform?: string,
 *   homedir?: string,
 *   existsSync?: typeof fs.existsSync,
 *   statSync?: typeof fs.statSync,
 *   readdirSync?: typeof fs.readdirSync,
 * }} [options]
 * @returns {{ searchedDirs: string[], existingDirs: string[], models: Array<{ name: string, file: string, path: string, dir: string }> }}
 */
export function findWhisperModels(options = {}) {
  const env = options.env || process.env;
  const platform = options.platform || process.platform;
  const homedir = options.homedir || os.homedir();
  const pathMod = platform === 'win32' ? path.win32 : path.posix;
  const fsOps = {
    existsSync: options.existsSync || fs.existsSync,
    statSync: options.statSync || fs.statSync,
  };
  const readdirSync = options.readdirSync || fs.readdirSync;

  const rawDirs = [];
  const envModelsDir = String(env.NN_WHISPER_MODELS_DIR || '').trim();
  if (envModelsDir) rawDirs.push(envModelsDir);

  if (options.cliPath) {
    const cliDir = pathMod.dirname(options.cliPath);
    rawDirs.push(pathMod.join(cliDir, 'models'));
    rawDirs.push(pathMod.resolve(cliDir, '..', 'models'));
    rawDirs.push(pathMod.resolve(cliDir, '..', '..', 'models'));
  }

  rawDirs.push(pathMod.join(homedir, '.cache', 'hyperframes', 'whisper', 'models'));

  // Deduplicate directories preserving priority order
  const searchedDirs = [];
  const seenDirs = new Set();
  for (const dir of rawDirs) {
    const norm = platform === 'win32' ? dir.toLowerCase() : dir;
    if (seenDirs.has(norm)) continue;
    seenDirs.add(norm);
    searchedDirs.push(dir);
  }

  const existingDirs = [];
  const models = [];
  const seenNames = new Set();

  for (const dir of searchedDirs) {
    if (!isDir(dir, fsOps)) continue;
    existingDirs.push(dir);
    let entries = [];
    try {
      entries = readdirSync(dir).map(String).sort();
    } catch {
      continue;
    }
    for (const file of entries) {
      const m = MODEL_FILE_RE.exec(file);
      if (!m) continue;
      const name = m[1];
      if (seenNames.has(name)) continue;
      seenNames.add(name);
      models.push({ name, file, path: pathMod.join(dir, file), dir });
    }
  }

  return { searchedDirs, existingDirs, models };
}

/**
 * Full whisper.cpp readiness check (CLI binary + installed `ggml-*.bin` models).
 * @param {object} [options]
 */
export function checkWhisperCpp(options = {}) {
  const cli = findWhisperCli(options);
  const modelScan = findWhisperModels({ ...options, cliPath: cli.path });
  const missing = [];
  if (!cli.found) missing.push('whisper-cli');
  if (modelScan.models.length === 0) missing.push('ggml-model');
  return {
    ok: cli.found && modelScan.models.length > 0,
    cli,
    models: modelScan.models,
    modelsDirs: modelScan.existingDirs,
    searchedModelDirs: modelScan.searchedDirs,
    missing,
  };
}

/**
 * Runs the CLI report and returns exit code `0` (ready) or `1` (missing).
 * @param {{ json?: boolean, print?: (line: string) => void } & object} [options]
 * @returns {0|1}
 */
export function runCheckWhisperCpp(options = {}) {
  const print = options.print || ((line) => console.log(line));
  const report = checkWhisperCpp(options);

  if (options.json) {
    print(
      JSON.stringify(
        {
          ok: report.ok,
          cliPath: report.cli.path,
          cliSource: report.cli.source,
          modelsDirs: report.modelsDirs,
          models: report.models,
          missing: report.missing,
        },
        null,
        2,
      ),
    );
    return report.ok ? 0 : 1;
  }

  if (report.cli.found) {
    print(`✅ check-whispercpp: whisper-cli found at ${report.cli.path} (${report.cli.source}).`);
  } else {
    print(
      '❌ check-whispercpp: whisper-cli not found (checked NN_WHISPER_CLI, PATH, and standard whisper.cpp folders).',
    );
  }

  if (report.models.length > 0) {
    const names = report.models.map((m) => m.name).join(', ');
    print(
      `✅ check-whispercpp: ${report.models.length} ggml model(s) found (${names}) in ${report.modelsDirs.join(', ')}.`,
    );
  } else {
    print(
      `❌ check-whispercpp: no ggml-*.bin models found (checked: ${report.searchedModelDirs.join(', ')}).`,
    );
  }

  return report.ok ? 0 : 1;
}

function main() {
  const args = process.argv.slice(2);
  const code = runCheckWhisperCpp({
    json: args.includes('--json'),
  });
  process.exit(code);
}

const isMain =
  process.argv[1] &&
  fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));

if (isMain) {
  main();
}
