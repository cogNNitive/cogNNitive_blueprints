/**
 * Seals human console changeset fixtures the way the domaiNN console does.
 *
 * The engine refuses a changeset that claims a human console decision (`origin: console`
 * or `author_kind: human`) unless it carries a `console_nonce` / `console_seal` made with
 * the domaiNN's console secret (`.cognnitive/console-secret`). Tests that hand-write such a
 * changeset write it through `writeSealedChangeset`, which installs a test secret in the
 * workspace and seals the document with the core mirror's own primitives.
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const {
  CONSOLE_SECRET_FILE,
  computeConsoleChangesetSeal,
  deriveConsoleNonce,
  parseChangeset,
} = require('../../scripts/lib/nn-core.generated.cjs');

export const TEST_CONSOLE_SECRET = '0123456789abcdef'.repeat(4);

/** Writes the test console secret into a workspace root (idempotent). */
export function ensureConsoleSecret(rootDir, secret = TEST_CONSOLE_SECRET) {
  const file = path.join(rootDir, CONSOLE_SECRET_FILE);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${secret}\n`, 'utf8');
  return file;
}

function claimsConsoleOrigin(frontmatter = {}) {
  const origin = String(frontmatter.origin ?? '').trim().toLowerCase();
  const authorKind = String(frontmatter.author_kind ?? '').trim().toLowerCase();
  return origin === 'console' || authorKind === 'human';
}

/**
 * Returns `text` with a valid console seal in its frontmatter. A changeset that claims no
 * human console decision, or one already sealed, is returned unchanged.
 */
export function sealChangesetText(text, secret = TEST_CONSOLE_SECRET) {
  const doc = parseChangeset(text);
  const fm = doc.frontmatter || {};
  if (!claimsConsoleOrigin(fm) || fm.console_seal) return text;
  const nonce = deriveConsoleNonce({ fallbackSeed: 'nn-conntent-test' });
  const reviewer = String(fm.reviewer ?? '').trim() || String(fm.author ?? '').trim();
  const seal = computeConsoleChangesetSeal({
    secret,
    nonce,
    authorKind: String(fm.author_kind ?? '').trim(),
    origin: String(fm.origin ?? '').trim(),
    reviewer,
    changes: doc.changes || [],
  });
  const lines = `console_nonce: "${nonce}"\nconsole_seal: "${seal}"\n`;
  const match = /^---\r?\n[\s\S]*?\r?\n---/.exec(text);
  if (!match) throw new Error('sealChangesetText: changeset has no frontmatter');
  const close = match[0].lastIndexOf('---');
  const at = match.index + close;
  return `${text.slice(0, at)}${lines}${text.slice(at)}`;
}

/** Installs the test secret in `rootDir` and writes `text` sealed to `filePath`. */
export function writeSealedChangeset(rootDir, filePath, text, secret = TEST_CONSOLE_SECRET) {
  ensureConsoleSecret(rootDir, secret);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, sealChangesetText(text, secret), 'utf8');
  return filePath;
}
