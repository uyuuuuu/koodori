import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { belongsTo, getPreset, isMotionClass, motionClass, needsScript, presets, recommend, triggers } from '../packages/koodori/core/index.js';

// Git on Windows can check the files out with CRLF.
const file = async name => (await readFile(new URL(`../packages/koodori/${name}`, import.meta.url), 'utf8')).replace(/\r\n/g, '\n');

test('every preset has one trigger, a class and a rule in the CSS', async () => {
  const css = await file('motions.css');
  assert.equal(new Set(presets.map(preset => preset.id)).size, presets.length);
  for (const preset of presets) {
    assert.ok(preset.trigger in triggers, preset.id);
    assert.ok(css.includes(`.${motionClass(preset.id)} {`), preset.id);
    assert.ok(isMotionClass(motionClass(preset.id)));
    assert.equal(getPreset(preset.id), preset);
  }
  assert.throws(() => motionClass('unknown'));
});

test('the times in the manifest match the CSS', async () => {
  const css = await file('tailwind.css');
  // The selection is moved by JS. It keeps its own times, so the labels in the manifest stay out of the page's bundle.
  const select = await file('core/select.js'), slider = await file('core/slider.js');
  for (const { id, duration } of presets.filter(preset => preset.trigger === 'value')) assert.ok(slider.includes(`${id.slice(6)}: ${duration}`), id);
  for (const { id, duration } of presets.filter(preset => preset.trigger === 'select')) assert.ok(select.includes(`${id.slice(7)}: ${duration}`), id);
  // The scroll position decides the time of the rest.
  for (const { id, duration, out } of presets.filter(preset => !['select', 'value', 'scroll'].includes(preset.trigger))) {
    const rule = css.slice(css.indexOf(`@utility anim-${id} {`)).split('\n@utility')[0];
    assert.ok(rule.includes(`${duration}ms`), `${id} ${duration}`);
    if (out) assert.ok(rule.includes(`--anim-out-default: ${out}ms`) || (id.startsWith('expand') && css.includes(`var(--anim-out, ${out}ms)`)), `${id} ${out}`);
  }
});

test('candidates follow the kind of element', () => {
  const names = (...args) => [...new Set(recommend(...args).map(preset => preset.trigger))];
  assert.deepEqual(names('button'), ['hover', 'press', 'reveal', 'scroll']);
  assert.deepEqual(names('toggle'), ['hover', 'toggle', 'reveal', 'scroll']);
  assert.deepEqual(names('card'), ['hover', 'press', 'add', 'reveal', 'scroll']);
  assert.deepEqual(names('slider'), ['hover', 'press', 'value', 'reveal', 'scroll']);
  assert.deepEqual(names('layer'), ['open']);
  assert.deepEqual(names('text'), ['reveal', 'scroll']);
  assert.deepEqual(recommend('badge').map(preset => preset.id), ['notify-bump', 'notify-roll']);
});

test('classes that travel with a motion are grouped by trigger', () => {
  assert.ok(belongsTo('reveal', 'anim-delay-3'));
  // Arriving and scrolling share the element's one animation.
  assert.ok(belongsTo('reveal', 'anim-scroll-rise') && belongsTo('scroll', 'anim-reveal-rise'));
  assert.ok(belongsTo('add', 'anim-reveal-rise'));
  assert.ok(belongsTo('open', 'anim-from-right') && belongsTo('notify', 'anim-from-right'));
  assert.ok(!belongsTo('hover', 'anim-from-right') && !belongsTo('hover', 'anim-press-pop'));
  assert.ok(!isMotionClass('animate-spin') && !isMotionClass('anim-wobble-x'));
});

const build = (mode, words) => execFileSync(process.execPath, ['--input-type=module', '-e', `
  import postcss from 'postcss'; import tailwind from '@tailwindcss/postcss';
  const css = '@import "tailwindcss" source(none);@source inline("${words}");@import "koodori";';
  process.stdout.write((await postcss([tailwind()]).process(css, { from: process.cwd() + '/demo/src/app/x.css' })).css);
`], { cwd: new URL('..', import.meta.url), env: { ...process.env, NODE_ENV: mode }, encoding: 'utf8', maxBuffer: 1e8 });
const built = css => new Set([...css.matchAll(/\.((?:md\\:)?anim-[a-z0-9-]+)(?=[\s{:,])/g)].map(match => match[1]));

test('a production build gets only the motions in use, and development gets all of them', () => {
  assert.deepEqual([...built(build('production', 'md:anim-hover-tilt'))], ['md\\:anim-hover-tilt']);
  const all = built(build('development', 'p-4'));
  for (const name of [...presets.map(preset => motionClass(preset.id)), 'anim-delay-7', 'anim-stagger-reverse', 'anim-from-left']) assert.ok(all.has(name), name);
});

test('the motions that are only CSS do not wait for a mark that a script writes', async () => {
  const css = await file('motions.css');
  for (const preset of presets) {
    const rule = css.slice(css.indexOf(`\n  .${motionClass(preset.id)} {`)).split('\n  }\n')[0];
    const marked = /data-anim-(run|seen)|--anim-p[xy]/.test(rule) || ['select', 'value'].includes(preset.trigger);
    assert.equal(needsScript(preset), marked, preset.id);
  }
});
