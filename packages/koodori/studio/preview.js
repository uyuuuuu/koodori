import { durationOf, isMotionClass, measure, motionClass, previewSelection, previewSlider } from '../core/index.js';

const RUNTIME = ['data-anim-preview', 'data-anim-run', 'data-anim-seen', 'data-anim-trial', 'data-anim-hold', 'data-anim-ghosted', 'data-anim-lead', 'data-anim-bare'];
const NOT_COPIED = /^(animation|transition|cursor|pointer-events|translate|scale|rotate|content-visibility|interpolate-size|isolation|--)/;
const FLIPS = { true: 'false', false: 'true', checked: 'unchecked', unchecked: 'checked', on: 'off', off: 'on' };
const wait = (steps, run) => { const ids = run.map(([ms, action]) => setTimeout(action, ms)); steps.push(() => ids.forEach(clearTimeout)); };

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---- the page's own state, changed for a moment and put back ---- */

const inputOf = el => el.matches('input') ? el : el.querySelector('input[type=checkbox],input[type=radio]');
export function isOn(el) {
  const input = inputOf(el);
  return input ? input.checked : el.matches('[aria-pressed="true"],[aria-checked="true"],[data-state="checked"],[data-state="on"]');
}
/** Changes only the state marks. No click happens, so nothing is saved or sent. */
function flip(el) {
  const undo = [];
  const input = inputOf(el);
  if (input) {
    const peers = input.type === 'radio' && input.name ? [...document.querySelectorAll(`input[type=radio][name="${CSS.escape(input.name)}"]`)].filter(peer => peer.form === input.form) : [input];
    const before = peers.map(peer => peer.checked);
    input.checked = !input.checked;
    undo.push(() => peers.forEach((peer, i) => { peer.checked = before[i]; }));
  }
  for (const node of [el, ...el.querySelectorAll('[aria-pressed],[aria-checked],[data-state]')]) for (const name of ['aria-pressed', 'aria-checked', 'data-state']) {
    const value = node.getAttribute(name);
    if (!FLIPS[value]) continue;
    node.setAttribute(name, FLIPS[value]);
    undo.push(() => node.setAttribute(name, value));
  }
  return () => undo.reverse().forEach(restore => restore());
}
function trial(el) {
  el.setAttribute('data-anim-trial', '');
  const restore = flip(el);
  // The page's observer reads the marks after this task, so the note has to outlive it.
  return () => { restore(); setTimeout(() => el.removeAttribute('data-anim-trial'), 0); };
}

/** Opens a closed layer or section, and returns how to close it. Undefined if it is already open or cannot be opened from outside. */
export function open(el, { quietly = false } = {}) {
  let close;
  if (quietly) el.setAttribute('data-anim-hold', '');
  if (el.matches('details:not([open])')) {
    const others = el.name ? [...document.querySelectorAll(`details[open][name="${CSS.escape(el.name)}"]`)] : [];
    el.open = true;
    close = () => { el.open = false; others.forEach(other => { other.open = true; }); };
  } else if (el.hidden) {
    el.hidden = false;
    close = () => { el.hidden = true; };
  } else if (el.showPopover && el.matches('[popover]:not(:popover-open)')) {
    el.showPopover();
    close = () => { if (el.matches(':popover-open')) el.hidePopover(); };
  }
  return close && (() => { close(); if (quietly) el.removeAttribute('data-anim-hold'); });
}

const putBack = (el, style) => { if (style === null) el.removeAttribute('style'); else el.setAttribute('style', style); };

/* ---- copies of the real element ---- */

let known = { length: -1 };
/** Browsers list the same few hundred names for every element, and reading that list is slow. */
function namesOf(style) {
  if (style.length !== known.length || style[style.length - 1] !== known.last) {
    const names = Array.from(style);
    known = { length: names.length, last: names.at(-1), copied: names.filter(name => !NOT_COPIED.test(name)) };
  }
  return known.copied;
}
function stylesOf(el, trigger) {
  return [el, ...el.querySelectorAll('*')].map((node, i) => {
    const style = getComputedStyle(node), copied = {};
    for (const name of namesOf(style)) copied[name] = style.getPropertyValue(name);
    // A knob moves because of a state the copy does not have. Other motions set these themselves.
    if (trigger === 'toggle' && i) for (const name of ['translate', 'scale', 'rotate']) copied[name] = style.getPropertyValue(name);
    if (node.getAttribute('data-anim-seen') === 'wait') copied.opacity = '1';
    return copied;
  });
}
/** A check mark can appear as if it were written. A dot or a filled heart cannot. */
function drawnWithLines(el, styles) {
  const nodes = [el, ...el.querySelectorAll('*')];
  const shapes = nodes.flatMap((node, i) => {
    const icon = node.closest?.('svg');
    if (!icon || !node.matches('path,line,polyline,polygon,circle,ellipse,rect') || styles[nodes.indexOf(icon)]?.display === 'none') return [];
    return [styles[i]];
  });
  return shapes.length > 0 && shapes.every(({ fill, stroke }) => fill === 'none' && stroke && stroke !== 'none');
}

/** Reads the page as it is when nothing is moving, without disturbing what is playing. */
function atRest(el, read) {
  const playing = (el.getAnimations?.({ subtree: true }) ?? []).map(animation => [animation, animation.effect]);
  for (const [animation] of playing) animation.effect = null;
  try { return read(); } finally { for (const [animation, effect] of playing) animation.effect = effect; }
}
/** The box without the empty space that a grid or flex parent adds under plain text. */
function snugBox(el) {
  const box = el.getBoundingClientRect(), style = getComputedStyle(el);
  const plain = /^(rgba\(0, 0, 0, 0\)|transparent)$/.test(style.backgroundColor) && style.backgroundImage === 'none' && !parseFloat(style.borderBottomWidth) && style.boxShadow === 'none';
  const range = document.createRange();
  range.selectNodeContents(el);
  const inner = plain && range.getBoundingClientRect?.();
  const height = inner?.height ? inner.bottom - box.top : box.height;
  return box.height - height < 40 ? box : new DOMRect(box.left, box.top, box.width, height);
}
/** Reads the look once. Toggles are read in both states, closed layers while briefly open. */
/** A slider is as clear at a third of its width, and the whole way of the thumb stays in sight. */
const shownBox = el => { const box = snugBox(el); return el.matches('input[type=range]') ? new DOMRect(box.left, box.top, Math.min(box.width, 180), box.height) : box; };
export function capture(el, trigger) {
  const close = ['open', 'expand', 'notify'].includes(trigger) ? open(el, { quietly: true }) : undefined;
  el.setAttribute('data-anim-hold', '');
  const look = atRest(el, () => ({ rect: shownBox(el), node: el.cloneNode(true), styles: stylesOf(el, trigger) }));
  if (trigger === 'toggle') {
    look.part = el.querySelector('[data-anim-part],svg,input,span')?.getBoundingClientRect();
    const still = [el, ...el.querySelectorAll('*')].filter(node => node.style);
    const before = still.map(node => node.getAttribute('style'));
    still.forEach(node => { node.style.transition = 'none'; });
    const restore = trial(el);
    look.other = stylesOf(el, trigger);
    restore();
    still.forEach((node, i) => putBack(node, before[i]));
    look.on = isOn(el);
    const changed = new Set(look.other.flatMap((styles, i) => Object.keys(styles).filter(name => styles[name] !== look.styles[i]?.[name])));
    look.lines = drawnWithLines(el, look.on ? look.styles : look.other);
    look.shaped = [...el.querySelectorAll('svg *')].some(node => node.matches('path,line,polyline,polygon,rect'));
    look.changes = changed.size > 0;
    look.moves = ['translate', 'scale', 'rotate', 'transform', 'left', 'top', 'right', 'bottom'].some(name => changed.has(name));
  }
  el.removeAttribute('data-anim-hold');
  close?.();
  return look;
}
function paint(nodes, styles) {
  nodes.forEach((node, i) => { for (const [name, value] of Object.entries(styles[i] ?? {})) node.style?.setProperty(name, value); });
}
/** Writing hundreds of styles on every element is slow, so it is done once for each look, and candidates get a clone. */
function patternOf(look) {
  const copy = look.node.cloneNode(true);
  const nodes = [copy, ...copy.querySelectorAll('*')];
  paint(nodes, look.styles);
  for (const node of nodes) {
    if (node.matches('script,iframe,object,embed,style,link,[data-koodori-studio]')) { node.remove(); continue; }
    for (const { name } of [...node.attributes]) if (/^(id|href|name|for|popover|popovertarget|commandfor|autofocus|tabindex|aria-controls|data-motion-id|data-koodori-.*|on.*)$/.test(name) || RUNTIME.includes(name)) node.removeAttribute(name);
    node.classList.remove(...[...node.classList].filter(isMotionClass));
    if (node instanceof HTMLButtonElement) node.type = 'button';
  }
  Object.assign(copy.style, {
    position: 'absolute', inset: 'auto', margin: '0', boxSizing: 'border-box', opacity: '1', pointerEvents: 'none',
    width: `${look.rect.width}px`, height: `${look.rect.height}px`, maxWidth: 'none', maxHeight: 'none', minWidth: '0', minHeight: '0',
  });
  // Some elements were left out. The rest still have to be found by their old number.
  return { copy, places: nodes.flatMap((node, i) => copy.contains(node) ? [i] : []) };
}
function build(look) {
  const { copy: pattern, places } = look.pattern ??= patternOf(look);
  const copy = pattern.cloneNode(true), nodes = [];
  [copy, ...copy.querySelectorAll('*')].forEach((node, i) => { nodes[places[i]] = node; });
  return { copy, nodes, look };
}

/** Keeps the page's own arrangement, unless the copies would be too small to compare. */
function arrange(rects, { width, height, scale }) {
  const order = rects.map((_, i) => i).sort((a, b) => rects[a].top - rects[b].top || rects[a].left - rects[b].left);
  const gap = 14;
  const grid = columns => {
    const widths = [], heights = [];
    order.forEach((i, at) => { const column = at % columns, row = Math.floor(at / columns); widths[column] = Math.max(widths[column] ?? 0, rects[i].width); heights[row] = Math.max(heights[row] ?? 0, rects[i].height); });
    const sum = list => list.reduce((total, size) => total + size + gap, 0);
    const boxes = [];
    order.forEach((i, at) => { boxes[i] = { left: sum(widths.slice(0, at % columns)), top: sum(heights.slice(0, Math.floor(at / columns))) }; });
    return { boxes, w: sum(widths) - gap, h: sum(heights) - gap };
  };
  // Long rows are mostly empty on the right, so they are stacked and read from the left.
  if (rects.filter(rect => rect.width / rect.height > 5).length * 2 > rects.length) {
    const stack = grid(1), size = Math.min(1, Math.max(.3, height / stack.h, width / stack.w));
    return { ...stack, scale: size, shift: Math.max(0, (stack.w * size - width) / 2) };
  }
  const packed = rects.map((_, i) => grid(i + 1)).map(option => ({ ...option, scale: Math.min(1.6, width / option.w, height / option.h) })).sort((a, b) => b.scale - a.scale)[0];
  return packed.scale > scale * 1.3 ? packed : undefined;
}

const DISTANCES = { lift: -2, nudge: 3, rise: 12, slide: 16, drop: -6, shake: 4, sink: 2, far: 40, magnet: 6, wave: -6 };
/** A small, inert version of the selection that can play one motion. */
export function miniature(looks, preset, { delays, side, lead, width, height }) {
  const left = Math.min(...looks.map(({ rect }) => rect.left)), top = Math.min(...looks.map(({ rect }) => rect.top));
  const w = Math.max(1, Math.max(...looks.map(({ rect }) => rect.right)) - left), h = Math.max(1, Math.max(...looks.map(({ rect }) => rect.bottom)) - top);
  const boxes = looks.map(({ rect }) => ({ left: rect.left - left, top: rect.top - top }));
  const group = looks.length > 1 ? arrange(looks.map(({ rect }) => rect), { width, height, scale: Math.min(1.6, width / w, height / h) }) : undefined;
  if (group) return assemble(looks, preset, { delays, side, lead, ...group });
  // A switch at the end of a long row would shrink to nothing, so the view moves to the part that changes.
  const part = preset.trigger === 'toggle' && looks.length === 1 && w > width * 1.8 ? looks[0].part : undefined;
  // A long row is shown from its beginning, large enough to read.
  const long = !part && w / h > 5;
  const scale = part ? Math.min(1.6, height / h) : Math.min(1.6, long ? Math.max(.5, width / w) : width / w, height / h);
  const shift = part ? (left + w / 2 - part.left - part.width / 2) * scale : long ? Math.max(0, (w * scale - width) / 2) : 0;
  return assemble(looks, preset, { delays, side, lead, boxes, w, h, scale, shift });
}

/** Puts the copies in a frame that is scaled as a whole. */
function assemble(looks, preset, { delays, side, lead, boxes, w, h, scale, shift = 0 }) {
  const frame = document.createElement('span');
  frame.className = 'koodori-preview-frame';
  Object.assign(frame.style, { width: `${w}px`, height: `${h}px`, transform: `scale(${scale})`, margin: `${h * (scale - 1) / 2}px ${w * (scale - 1) / 2}px` });
  if (shift) frame.style.translate = `${shift}px`;
  const builds = looks.map((look, i) => {
    const made = build(look);
    made.copy.dataset.koodoriLeft = `${boxes[i].left}px`;
    made.copy.dataset.koodoriTop = `${boxes[i].top}px`;
    place(made);
    for (const [name, distance] of Object.entries(DISTANCES)) made.copy.style.setProperty(`--anim-${name}`, `${distance / scale}px`);
    if (preset.draws) for (const name of ['image', 'size', 'position', 'position-x', 'position-y', 'repeat', 'origin', 'clip']) made.copy.style.removeProperty(`background-${name}`);
    if (preset.id === 'reveal-soft') for (const name of ['image', 'size', 'position', 'repeat', 'origin', 'clip', 'mode', 'composite']) made.copy.style.removeProperty(`mask-${name}`);
    // The class decides what is clipped, not the copied style.
    if (preset.trigger === 'expand') for (const name of ['overflow-x', 'overflow-y', 'overflow-block', 'overflow-inline']) made.copy.style.removeProperty(name);
    if (preset.group) made.copy.toggleAttribute('data-anim-lead', i === lead);
    else made.copy.classList.add(...classesFor(preset, { delay: delays?.[i], side }));
    frame.append(made.copy);
    return made;
  });
  // A motion of a row belongs to what holds the items.
  if (preset.group) { frame.classList.add(motionClass(preset.id)); frame.style.setProperty('--anim-wave', `${DISTANCES.wave / scale}px`); }
  return { frame, play: () => preset.group ? perform([frame], preset) : perform(builds.map(({ copy }) => copy), preset, { builds }) };
}

export function classesFor(preset, { delay, side }) {
  const names = [motionClass(preset.id)];
  if (preset.side && side) names.push(`anim-from-${side}`);
  if (preset.trigger === 'reveal' && delay !== undefined) names.push(`anim-delay-${Math.min(delay, 7)}`);
  return names;
}

/* ---- playing ---- */

function mark(elements, value) {
  for (const el of elements) {
    el.removeAttribute('data-anim-preview');
    if (value === null) continue;
    // The same animation only starts again after the browser has seen it gone.
    const style = el.getAttribute('style');
    el.style.animation = 'none'; void el.getBoundingClientRect(); putBack(el, style);
    el.setAttribute('data-anim-preview', value);
  }
}

/** A `duration-*` on the element decides how long it is shown. */
export const lengthOf = (elements, preset) => preset.trigger === 'scroll' ? preset.duration : Math.max(...elements.map(el => durationOf(el, preset.duration)), 0) || preset.duration;

/** Plays a motion on the page. A closed layer is really opened, then closed again. */
export function performLive(elements, preset) {
  if (!['open', 'expand', 'notify'].includes(preset.trigger) || preset.plays) return perform(elements, preset);
  const closed = [], opened = [];
  for (const el of elements) { const close = open(el); if (close) closed.push(close); else opened.push(el); }
  const stops = [perform(opened, preset)];
  let done = false;
  const finish = () => { if (!done) { done = true; closed.forEach(close => close()); } };
  wait(stops, [[lengthOf(elements, preset) + 700, finish]]);
  return () => { stops.forEach(stop => stop()); finish(); };
}

/** Plays a motion once on elements that already have its class. Returns a function that stops it. */
export function perform(elements, preset, { builds, count = elements.length } = {}) {
  const stops = [];
  const clear = () => mark(elements, null);
  const { trigger, out = 0 } = preset, duration = preset.shows ?? lengthOf(elements, preset);
  const settle = 420;
  elements.forEach(measure);
  if (trigger === 'value') elements.forEach(el => stops.push(previewSlider(el)));
  else if (trigger === 'select') elements.forEach(el => stops.push(previewSelection(el)));
  else if (trigger === 'toggle') toggle(elements, preset, builds, stops, duration);
  else if (trigger === 'hover') { mark(elements, 'hover'); wait(stops, [[duration + settle, clear]]); }
  else if (trigger === 'press') { mark(elements, 'press'); wait(stops, [[duration + (preset.holds ? 120 : 40), clear]]); }
  else if (trigger === 'scroll') { mark(elements, 'scroll'); wait(stops, [[duration + 60, clear]]); }
  else if (trigger === 'add') { mark(elements, 'add'); wait(stops, [[duration + 60, clear]]); }
  else if (trigger === 'reveal') { mark(elements, 'reveal'); wait(stops, [[duration + Math.min(count - 1, 7) * 60 + 80, clear]]); }
  else if (preset.plays) { mark(elements, preset.plays); wait(stops, [[duration + 40, clear]]); }
  else if (trigger === 'expand') {
    mark(elements, 'expand'); wait(stops, [[duration + 60, clear]]);
  } else {
    // It goes first and comes back, so it ends as it is: open.
    const away = out + 140;
    mark(elements, 'close');
    wait(stops, [[away, () => mark(elements, 'open')], [away + duration + 60, clear]]);
  }
  return () => { stops.forEach(stop => stop()); clear(); };
}
function toggle(elements, preset, builds, stops, duration) {
  const set = (i, on) => {
    if (builds) { const { look, nodes } = builds[i]; paint(nodes, on === look.on ? look.styles : look.other); place(builds[i]); return; }
    if (on === isOn(elements[i])) return;
    stops.push(trial(elements[i]));
  };
  const onlyOn = !preset.compares;
  elements.forEach((el, i) => {
    const start = builds ? builds[i].look.on : isOn(el);
    if (onlyOn) {
      set(i, true); mark([el], 'on');
      wait(stops, [[duration + 500, () => { mark([el], null); if (builds) set(i, start); else stops.splice(0).forEach(stop => stop()); }]]);
    } else {
      void el.getBoundingClientRect();
      set(i, !start);
      wait(stops, [[duration + 380, () => { if (builds) set(i, start); else stops.splice(0).forEach(stop => stop()); }]]);
    }
  });
}
/** Repainting a copy also copies its page position, so it is put back in the frame. */
function place({ copy, look }) {
  Object.assign(copy.style, { position: 'absolute', margin: '0', right: 'auto', bottom: 'auto', left: copy.dataset.koodoriLeft, top: copy.dataset.koodoriTop, width: `${look.rect.width}px`, height: `${look.rect.height}px`, opacity: '1', pointerEvents: 'none' });
}
