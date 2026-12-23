/** Run after `next build`: nothing that belongs to Studio may be in what the browser or the server gets. */
import { readdir, readFile } from 'node:fs/promises';

const build = new URL('../demo/.next/', import.meta.url);
const ours = ['koodori-tray', 'mountStudio', '__koodori', 'koodori-auto:', 'M PLUS Rounded'];
const found = [];
for (const folder of ['static', 'server/app']) {
  for (const entry of await readdir(new URL(`${folder}/`, build), { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !/\.(js|css|html|rsc)$/.test(entry.name)) continue;
    const file = `${entry.parentPath}/${entry.name}`, text = await readFile(file, 'utf8');
    for (const word of ours) if (text.includes(word)) found.push(`${file.split('.next/').at(-1)}: ${word}`);
  }
}
if (found.length) { console.error(`Studio is in the production build:\n${found.join('\n')}`); process.exit(1); }
console.log('No Studio in the production build.');
