import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const base = new URL('../src/app/core/api/', import.meta.url);
async function snapshot(url) {
  const files = [];
  for (const entry of await readdir(url, { withFileTypes: true })) {
    const child = new URL(entry.name + (entry.isDirectory() ? '/' : ''), url);
    if (entry.isDirectory()) files.push(...(await snapshot(child)));
    else
      files.push([
        child.href,
        createHash('sha256')
          .update(await readFile(child))
          .digest('hex'),
      ]);
  }
  return files.sort(([a], [b]) => a.localeCompare(b));
}
const before = [
  ...(await snapshot(new URL('generated/', base))),
  ['contract', await readFile(new URL('contract.gen.ts', base), 'utf8')],
];
execFileSync(process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm', ['generate:api'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
const after = [
  ...(await snapshot(new URL('generated/', base))),
  ['contract', await readFile(new URL('contract.gen.ts', base), 'utf8')],
];
if (JSON.stringify(before) !== JSON.stringify(after))
  throw new Error('Generated API drift detected. Review regenerated files.');
console.info('API generation is byte-for-byte reproducible.');
