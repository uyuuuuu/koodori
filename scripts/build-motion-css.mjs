import { readFile, writeFile } from 'node:fs/promises';
import { compile } from 'tailwindcss';
import { motionClass, presets } from '../packages/koodori/core/index.js';

const source = new URL('../packages/koodori/tailwind.css', import.meta.url);
const list = new URL('../packages/koodori/dev/every-class.txt', import.meta.url);
const output = new URL('../packages/koodori/motions.css', import.meta.url);
const candidates = [
  ...presets.map(preset => motionClass(preset.id)),
  ...['top', 'right', 'bottom', 'left'].map(side => `anim-from-${side}`),
  ...Array.from({ length: 8 }, (_, i) => `anim-delay-${i}`),
  'anim-stagger', 'anim-stagger-reverse', 'anim-once',
];
const compiler = await compile(`@tailwind utilities;\n${await readFile(source, 'utf8')}`, { loadModule: async () => ({ module: { handler() {} }, base: '' }) });
const css = compiler.build(candidates).replace(/^\/\*![^\n]+\*\/\n/, '').trim();
const result = `/* Generated from tailwind.css by npm run build:motion-css. */\n@layer components {\n${css.split('\n').map(line => line ? `  ${line}` : '').join('\n')}\n}\n`;

for (const [file, text] of [[output, result], [list, `${candidates.join('\n')}\n`]]) {
  if (!process.argv.includes('--check')) await writeFile(file, text);
  else if ((await readFile(file, 'utf8')).replace(/\r\n/g, '\n') !== text) throw new Error(`${file.pathname.split('/').at(-1)} is out of date. Run npm run build:motion-css.`);
}
