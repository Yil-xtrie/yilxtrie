import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';

const directory = process.argv[2] || '.migration/framer/media';
const data = await readFile('seed/seed.json', 'utf8');
const urls = [...new Set(data.match(/https:\/\/framerusercontent\.com\/(?:images|assets)\/[^"\s]+/g))].sort();
const curl = promisify(execFile);
await mkdir(directory, { recursive: true });

let next = 0;
const results = [];
await Promise.all(Array.from({ length: 8 }, async () => {
  while (next < urls.length) {
    const url = urls[next++];
    const filename = new URL(url).pathname.split('/').pop();
    const path = join(directory, filename);
    try {
      let bytes = await readFile(path).catch(() => undefined);
      if (!bytes?.length) {
        await curl('curl', ['--fail', '--silent', '--show-error', '--location', '--retry', '2', '--max-time', '45', url, '--output', path]);
        bytes = await readFile(path);
      }
      results.push({ url, filename, size: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') });
    } catch (error) {
      results.push({ url, filename, error: error.message });
    }
  }
}));
results.sort((a, b) => a.url.localeCompare(b.url));
await writeFile(join(directory, 'manifest.json'), JSON.stringify(results, null, 2) + '\n');
const failed = results.filter(result => result.error);
console.log(`Archived ${results.length - failed.length}/${results.length} media files in ${directory}.`);
if (failed.length) process.exitCode = 1;
