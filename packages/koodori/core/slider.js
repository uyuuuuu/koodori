import { durationOf } from './time.js';

const TIMES = { slide: 220, spring: 420 };
const SLIDER = 'input[type=range][class*="anim-value-"]';
const curves = {
  slide: t => 1 - (1 - t) ** 3,
  // Passes the place once by about a tenth, then settles.
  spring: t => 1 - Math.exp(-5.2 * t) * Math.cos(5.4 * t) * (1 - t ** 4),
};
const styleOf = el => /(?:^|[\s:])anim-value-spring/.test(el.className) ? 'spring' : 'slide';
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const upright = el => el.offsetHeight > el.offsetWidth;

/** How far the thumb can travel, in pixels. A right-to-left slider runs the other way. */
function trackOf(el) {
  const thumb = parseFloat(getComputedStyle(el, '::-webkit-slider-thumb').width);
  const room = el.clientWidth - (thumb > 4 && thumb < el.clientWidth / 2 ? thumb : 18);
  return getComputedStyle(el).direction === 'rtl' ? -room : room;
}
const ratioOf = el => { const min = Number(el.min || 0), max = Number(el.max || 100); return max > min ? (Number(el.value) - min) / (max - min) : 0; };
/** The page may draw the filled part from a variable of its own, such as `--at: 30%`. */
const variablesOf = el => new Map(Array.from(el.style).filter(name => name.startsWith('--') && !name.startsWith('--anim-')).flatMap(name => {
  const [, number, unit] = el.style.getPropertyValue(name).trim().match(/^(-?[\d.]+)([a-z%]*)$/i) ?? [];
  return number === undefined ? [] : [[name, { number: Number(number), unit }]];
}));
const read = el => ({ ratio: ratioOf(el), variables: variablesOf(el) });

const running = new WeakMap();
/** Draws the thumb and the variables part of the way. `left` is 1 at the old place and 0 at the new one. */
function draw(el, { offset, variables }, left) {
  if (left) el.style.setProperty('--anim-thumb-x', `${(offset * left).toFixed(2)}px`); else el.style.removeProperty('--anim-thumb-x');
  for (const [name, { from, to, unit }] of variables) el.style.setProperty(name, `${to + (from - to) * left}${unit}`);
}
/** `leftAt` says how much of the way is left, from the start (0) to the end (1) of the time. */
function run(el, move, duration, leftAt) {
  const start = performance.now();
  const now = { move, left: 1, end: start + duration };
  const step = () => {
    const at = Math.min(1, (performance.now() - start) / duration);
    now.left = leftAt(at);
    draw(el, move, now.left);
    if (at < 1) now.frame = requestAnimationFrame(step); else if (!now.left) running.delete(el);
  };
  running.set(el, now);
  step();
}
export function stopSlider(el) {
  const now = running.get(el);
  if (!now) return;
  cancelAnimationFrame(now.frame);
  draw(el, now.move, 0);
  running.delete(el);
}

/** The value itself changes at once. Only what is seen starts from the old place. */
export function trackSliders(listen) {
  const last = new WeakMap(), waiting = new WeakSet();
  const sliderOf = event => event.target instanceof Element && event.target.matches(SLIDER) && !event.target.closest('[data-koodori-studio]') ? event.target : null;
  const remember = event => { const el = sliderOf(event); if (el && !running.has(el)) last.set(el, read(el)); };
  // Both come before the browser changes the value.
  listen('pointerdown', remember);
  listen('keydown', remember);
  listen('input', event => {
    const el = sliderOf(event), before = el && last.get(el);
    if (!before || reduced() || upright(el) || waiting.has(el)) return;
    // The page writes its own variables in answer to this event. They must not be drawn over before they are read.
    const now = running.get(el);
    cancelAnimationFrame(now?.frame);
    waiting.add(el);
    requestAnimationFrame(() => {
      waiting.delete(el);
      if (!el.isConnected) return;
      const style = styleOf(el), full = durationOf(el, TIMES[style]);
      const after = read(el);
      const offset = (before.ratio - after.ratio) * trackOf(el) + (now ? now.move.offset * now.left : 0);
      const variables = new Map([...after.variables].flatMap(([name, { number, unit }]) => {
        const old = before.variables.get(name);
        if (!old || old.unit !== unit) return [];
        const shown = now?.move.variables.get(name), from = shown ? shown.to + (shown.from - shown.to) * now.left : old.number;
        return from === number ? [] : [[name, { from, to: number, unit }]];
      }));
      last.set(el, after);
      if (!now && Math.abs(offset) < 6) return;
      const left = now ? Math.max(60, now.end - performance.now()) : full;
      run(el, { offset, variables }, Math.abs(offset) < 6 ? left : full, at => 1 - curves[style](at));
    });
  });
}

/** Shows the motion once: away to another place and back. The value stays. */
export function previewSlider(el) {
  stopSlider(el);
  const { ratio, variables } = read(el), style = styleOf(el), duration = durationOf(el, TIMES[style]);
  const away = ratio < .5 ? .4 : -.4, offset = away * trackOf(el);
  // A variable that says the same as the value moves with it.
  const own = [...variables].filter(([, { number, unit }]) => Math.abs((unit === '%' ? number / 100 : number) - ratio) < .02);
  const move = { offset, variables: new Map(own.map(([name, { number, unit }]) => [name, { from: number + away * (unit === '%' ? 100 : 1), to: number, unit }])) };
  run(el, move, duration, curves[style]);
  const timer = setTimeout(() => { cancelAnimationFrame(running.get(el)?.frame); run(el, move, duration, at => 1 - curves[style](at)); }, duration + 260);
  return () => { clearTimeout(timer); stopSlider(el); };
}
