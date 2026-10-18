/**
 * Keeps contracts/ identical to the API repository's copy, which owns it.
 *
 *   pnpm contracts:sync    copy ../stayledger-api/contracts over contracts/
 *   pnpm contracts:check   exit 1 when the two differ
 *
 * CONTRACTS_SOURCE overrides the source folder. Build output and installed
 * dependencies are never copied.
 */
import { createHash } from 'node:crypto';
import { cp, readdir, readFile, rm, stat } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const target = join(root, 'contracts');
const source = resolve(root, process.env.CONTRACTS_SOURCE ?? '../stayledger-api/contracts');
const SKIPPED = new Set(['dist', 'node_modules', '.DS_Store']);
const check = process.argv.includes('--check');

const hash = async (path) =>
  createHash('sha256')
    .update(await readFile(path))
    .digest('hex');

/** Relative path → content hash of every file under dir, minus SKIPPED names. */
async function files(dir) {
  const found = new Map();
  async function walk(current) {
    for (const entry of await readdir(current, { withFileTypes: true })) {
      if (SKIPPED.has(entry.name)) continue;
      const path = join(current, entry.name);
      if (entry.isDirectory()) await walk(path);
      else found.set(relative(dir, path), await hash(path));
    }
  }
  await walk(dir);
  return found;
}

const exists = (path) =>
  stat(path).then(
    () => true,
    () => false,
  );

if (!(await exists(join(source, 'package.json')))) {
  const message = `No contracts package at ${source}. Clone stayledger-api next to this repository or set CONTRACTS_SOURCE.`;
  if (check) {
    console.log(`Contracts check skipped: ${message}`);
    process.exit(0);
  }
  console.error(message);
  process.exit(1);
}

const [wanted, current] = await Promise.all([files(source), files(target)]);
const changed = [...wanted]
  .filter(([path, hash]) => current.get(path) !== hash)
  .map(([path]) => path);
const removed = [...current.keys()].filter((path) => !wanted.has(path));

if (!changed.length && !removed.length) {
  console.log(`contracts/ matches ${source}`);
  process.exit(0);
}

if (check) {
  console.error(`contracts/ differs from ${source}:`);
  for (const path of changed)
    console.error(`  ${current.has(path) ? 'changed' : 'missing'}  ${path}`);
  for (const path of removed) console.error(`  extra    ${path}`);
  console.error('Run `pnpm contracts:sync` to update it.');
  process.exit(1);
}

for (const path of removed) await rm(join(target, path));
for (const path of changed) await cp(join(source, path), join(target, path));
console.log(
  `Updated contracts/ from ${source}: ${changed.length} copied, ${removed.length} removed.`,
);
