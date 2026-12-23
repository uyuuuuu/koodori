import { durationOf } from './time.js';

const TIMES = { slide: 220, stretch: 320, spring: 420 };

const CHOSEN = '[aria-selected="true"],[aria-pressed="true"],[aria-checked="true"],[aria-current]:not([aria-current="false"]),[data-state="active"],[data-state="on"],:checked';
const COPIED = ['background-color', 'background-image', 'box-shadow', 'border-top', 'border-right', 'border-bottom', 'border-left', 'border-radius'];
const groupOf = '[class*="anim-select-"]';
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The box that shows which choice is selected. A hidden input is represented by its label. */
export function chosenItem(group) {
  const found = group.querySelector(CHOSEN);
  return found?.matches('input') ? found.closest('label') ?? found : found;
}
export function choiceItems(group) {
  const items = [...group.querySelectorAll('[role=tab],[role=radio],[aria-selected],[aria-pressed],[aria-current],[data-state=active],[data-state=inactive],input[type=radio]')];
  if (items.length < 2) items.push(...group.querySelectorAll('a,button'));
  return [...new Set(items.map(el => el.matches('input') ? el.closest('label') ?? el : el))];
}
/** Measured in the group's own pixels, so it also works inside a scaled preview. */
function boxIn(group, el) {
  const outer = group.getBoundingClientRect(), inner = el.getBoundingClientRect();
  // `offsetWidth` is a whole number, so a small difference is only rounding.
  const ratio = outer.width / group.offsetWidth || 1, scale = Math.abs(ratio - 1) < .02 ? 1 : ratio;
  // The browser puts edges on whole pixels. The copy has to end on the same ones, or it is a pixel taller than what it turns into.
  const dots = globalThis.devicePixelRatio || 1, edge = value => scale === 1 ? Math.round(value * dots) / dots : value;
  const left = edge(inner.left), top = edge(inner.top);
  return {
    left: (left - outer.left) / scale - group.clientLeft + group.scrollLeft,
    top: (top - outer.top) / scale - group.clientTop + group.scrollTop,
    width: (edge(inner.right) - left) / scale, height: (edge(inner.bottom) - top) / scale,
  };
}
const px = box => Object.fromEntries(Object.entries(box).map(([key, value]) => [key, `${value}px`]));
const around = (a, b) => {
  const left = Math.min(a.left, b.left), top = Math.min(a.top, b.top);
  return { left, top, width: Math.max(a.left + a.width, b.left + b.width) - left, height: Math.max(a.top + a.height, b.top + b.height) - top };
};
function lookOf(el) {
  const inline = el.getAttribute('style');
  el.style.transition = 'none';
  const style = getComputedStyle(el);
  const look = Object.fromEntries(COPIED.map(name => [name, style.getPropertyValue(name)]));
  if (inline === null) el.removeAttribute('style'); else el.setAttribute('style', inline);
  return look;
}
/** Only a background, border or shadow can be carried from one choice to the next. */
export function hasSelectedLook(group) {
  const item = chosenItem(group);
  if (!item) return false;
  const other = choiceItems(group).find(el => el !== item);
  if (!other) return false;
  const a = lookOf(item), b = lookOf(other);
  return COPIED.some(name => name !== 'border-radius' && a[name] !== b[name]);
}

const running = new WeakMap();
function cancel(group) {
  const now = running.get(group);
  if (!now) return;
  now.animation.cancel();
  now.ghost.remove();
  now.hidden.removeAttribute('data-anim-ghosted');
  running.delete(group);
}
const EASE = 'cubic-bezier(.3,.7,.2,1)', SPRING = 'cubic-bezier(.3,1.5,.5,1)';
/** Keyframes for one trip, placed between two points of the whole animation. */
function trip(from, to, style, start, end) {
  if (style !== 'stretch') return [{ ...px(from), offset: start, easing: style === 'spring' ? SPRING : EASE }, { ...px(to), offset: end }];
  return [{ ...px(from), offset: start, easing: 'ease-out' }, { ...px(around(from, to)), offset: start + (end - start) * .45, easing: EASE }, { ...px(to), offset: end }];
}
/** Moves a copy of the selected look, then removes it. */
function travel(group, source, frames, duration) {
  cancel(group);
  const ghost = document.createElement('span');
  ghost.dataset.animGhost = '';
  ghost.setAttribute('aria-hidden', 'true');
  for (const [name, value] of Object.entries(lookOf(source))) ghost.style.setProperty(name, value);
  source.setAttribute('data-anim-ghosted', '');
  group.append(ghost);
  const animation = ghost.animate(frames, { duration, fill: 'both' });
  const run = { ghost, hidden: source, animation };
  running.set(group, run);
  animation.finished.then(() => { if (running.get(group) === run) cancel(group); }, () => {});
}

const optionsOf = group => {
  const style = group.className.match(/(?:^|[\s:])anim-select-(stretch|spring)/)?.[1] ?? 'slide';
  return { style, duration: durationOf(group, TIMES[style]) };
};

/** Remembers where the selection was, because the page only tells us after it has moved. */
export function trackSelection() {
  const last = new WeakMap();
  const remember = group => {
    const item = chosenItem(group);
    last.set(group, item && { item, box: boxIn(group, item) });
  };
  const update = group => {
    const before = last.get(group), item = chosenItem(group);
    if (before && item && before.item !== item && !reduced() && group.offsetWidth) {
      const now = running.get(group);
      const from = now ? boxIn(group, now.ghost) : before.item.isConnected ? boxIn(group, before.item) : before.box;
      const { style, duration } = optionsOf(group);
      travel(group, item, trip(from, boxIn(group, item), style, 0, 1), duration);
    }
    remember(group);
  };
  return {
    /** Takes note of a row that is new, or that has just got its class. */
    add(el) { if (el.matches(groupOf) && !last.has(el)) remember(el); },
    changed(el) { const group = el.closest?.(groupOf); if (group) update(group); },
  };
}

/** Shows the motion once without changing the page's state. */
export function previewSelection(group) {
  const items = choiceItems(group), item = chosenItem(group);
  const i = items.indexOf(item);
  const next = items[i + 1] ?? items[i - 1];
  if (!item || !next) return () => {};
  const { style, duration } = optionsOf(group);
  const from = boxIn(group, item), to = boxIn(group, next);
  const pause = 300, total = duration * 2 + pause;
  travel(group, item, [
    ...trip(from, to, style, 0, duration / total),
    ...trip(to, from, style, (duration + pause) / total, 1),
  ], total);
  return () => cancel(group);
}
