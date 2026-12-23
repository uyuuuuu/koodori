import { trackSelection } from './select.js';
import { trackSliders } from './slider.js';
import { durationOf } from './time.js';

export { presets, triggers, getPreset, motionClass, needsScript, recommend, isMotionClass, belongsTo } from './presets.js';
export { durationOf } from './time.js';
export { chosenItem, choiceItems, hasSelectedLook, previewSelection } from './select.js';
export { previewSlider } from './slider.js';

const baseName = name => name.split(':').at(-1).replace(/^!|!$/g, '');
const has = (el, prefix) => [...el.classList].some(name => baseName(name).startsWith(prefix));
const isOn = el => {
  const input = el.matches('input') ? el : el.querySelector('input[type=checkbox],input[type=radio]');
  return input ? input.checked : el.matches('[aria-pressed="true"],[aria-checked="true"],[data-state="checked"],[data-state="on"]');
};
const STATE = ['aria-pressed', 'aria-checked', 'aria-selected', 'aria-current', 'data-state'];

/** Marks an element while a one-off motion plays. The attribute survives React re-renders. */
const timers = new WeakMap();
export function play(el, name, ms) {
  const tokens = timers.get(el) ?? new Map();
  timers.set(el, tokens);
  clearTimeout(tokens.get(name));
  const write = () => tokens.size ? el.setAttribute('data-anim-run', [...tokens.keys()].join(' ')) : el.removeAttribute('data-anim-run');
  tokens.delete(name); write();
  void el.getBoundingClientRect();
  tokens.set(name, setTimeout(() => { tokens.delete(name); write(); }, ms));
  write();
}

/** Nothing shows where the box ends: no colour, picture, line or shadow of its own. */
export function isBare(el) {
  const style = getComputedStyle(el), clear = value => /^(rgba\(0, 0, 0, 0\)|transparent|)$/.test(value);
  return clear(style.backgroundColor) && !/url|gradient/.test(style.backgroundImage) && style.boxShadow.replace('none', '') === ''
    && ['Left', 'Right'].every(side => !parseFloat(style[`border${side}Width`]) || clear(style[`border${side}Color`]));
}
/** Where the words end, so that uncovering them from the left does not run through empty space. */
function reachOf(el) {
  const range = document.createRange(), box = el.getBoundingClientRect();
  if (!el.childNodes.length || !isBare(el) || ['borderTopWidth', 'borderBottomWidth'].some(side => parseFloat(getComputedStyle(el)[side]))) return '100%';
  range.selectNodeContents(el);
  const words = range.getBoundingClientRect?.();
  return words?.width && box.width ? `${Math.min(100, (words.right - box.left + 4) / box.width * 100).toFixed(1)}%` : '100%';
}
/** Tells a motion what CSS cannot know about the element it is on. Called just before it plays. */
export function measure(el) {
  const size = Math.max(el.offsetWidth, el.offsetHeight) || 300;
  if (has(el, 'anim-hover-follow')) {
    // A button needs a larger angle than a card for the same tilt to be seen.
    el.style.setProperty('--anim-follow-angle', `${Math.min(18, Math.max(5, 3000 / size)).toFixed(1)}deg`);
    el.style.setProperty('--anim-follow-depth', `${Math.max(240, size * 2)}px`);
  }
  if (has(el, 'anim-reveal-wipe') || has(el, 'anim-reveal-soft')) el.style.setProperty('--anim-reach', reachOf(el));
  // A ripple that ends at an edge nobody can see looks cut off.
  if (has(el, 'anim-press-ripple')) el.toggleAttribute('data-anim-bare', isBare(el));
}

/**
 * Handles what CSS cannot see: entering the viewport, the moment a state changes, and where a selection came from.
 * Content stays visible without it.
 */
export function setupMotion(root = document) {
  const scope = root === document ? document.documentElement : root;
  const inStudio = el => el.closest('[data-koodori-studio]');
  const listeners = new AbortController();
  const options = { capture: true, signal: listeners.signal };
  const time = (el, fallback) => durationOf(el, fallback) + 60;

  // Entering the viewport
  const revealed = el => has(el, 'anim-reveal-');
  const watching = new Set();
  const viewport = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
    for (const { isIntersecting, target } of entries) if (isIntersecting && target.getAttribute('data-anim-seen') === 'wait') { measure(target); target.setAttribute('data-anim-seen', 'run'); }
  }, { threshold: .08, rootMargin: '0px 0px -3% 0px' });
  // Only an element that has gone completely below the window plays again. Scrolling back up never hides anything.
  const below = viewport && new IntersectionObserver(entries => {
    for (const { isIntersecting, target, boundingClientRect, rootBounds } of entries) {
      if (!isIntersecting && rootBounds && boundingClientRect.top >= rootBounds.bottom && target.getAttribute('data-anim-seen') !== 'wait' && !has(target, 'anim-once')) target.setAttribute('data-anim-seen', 'wait');
    }
  });
  const watch = el => { watching.add(el); viewport.observe(el); below.observe(el); };
  const unwatch = el => { watching.delete(el); viewport.unobserve(el); below.unobserve(el); };
  const revealDone = event => { if (event.target instanceof Element && event.target.getAttribute('data-anim-seen') === 'run' && !event.pseudoElement) event.target.setAttribute('data-anim-seen', 'done'); };
  document.addEventListener('animationend', revealDone, options);

  trackSliders((type, handler) => document.addEventListener(type, handler, options));

  const selections = trackSelection();
  /** Looks at one element: whether it arrives with a motion, and whether it is a row with a selection. */
  function check(el) {
    if (inStudio(el)) return;
    selections.add(el);
    if (!viewport) return;
    if (!revealed(el)) { el.removeAttribute('data-anim-seen'); if (watching.has(el)) unwatch(el); return; }
    if (watching.has(el)) return;
    // An earlier setup may have shown it already.
    if (!el.hasAttribute('data-anim-seen')) el.setAttribute('data-anim-seen', 'wait');
    watch(el);
  }
  const OURS = '[class*="anim-reveal-"],[class*="anim-select-"],[data-anim-seen]';
  // The whole page is read once. After that, only what has changed.
  for (const el of root.querySelectorAll(OURS)) check(el);

  /** What a motion is on. `*:`, `*:first:` and `*:last:` give it to the children, so a click there means the child. */
  const on = name => `[class*="${name}"],[class*="*:${name}"]>*,[class*="first:${name}"]>:first-child,[class*="last:${name}"]>:last-child`;
  const TOGGLED = on('anim-toggle-'), POPS = on('anim-press-pop'), RIPPLES = on('anim-press-ripple'), FOLLOWS = `${on('anim-hover-follow')},${on('anim-hover-magnet')}`;

  // The moment a state or a number changes
  const toggled = el => { if (el.matches(TOGGLED) && isOn(el)) play(el, 'on', time(el, 480)); };
  const mutations = new MutationObserver(records => {
    const states = new Set(), texts = new Set(), first = new Map(), added = new Set();
    const changed = new Set(), joined = new Set();
    let left = false;
    for (const { type, target, attributeName, oldValue, addedNodes, removedNodes } of records) {
      const el = target.nodeType === 3 ? target.parentElement : target;
      if (!el || inStudio(el)) continue;
      if (type === 'attributes') {
        if (attributeName === 'class') { changed.add(el); continue; }
        // Several changes can arrive at once. Only the difference from start to end counts.
        const seen = first.get(el) ?? new Set();
        if (seen.has(attributeName)) continue;
        first.set(el, seen.add(attributeName));
        if (el.getAttribute(attributeName) === oldValue || el.closest('[data-anim-trial]')) continue;
        if (attributeName !== 'aria-invalid') states.add(el);
        else if (el.getAttribute('aria-invalid') === 'true' && has(el, 'anim-notify-shake')) play(el, 'invalid', time(el, 300));
        continue;
      }
      if (type === 'childList') {
        left ||= removedNodes.length > 0;
        // Only what joins something already on the page. A list that is drawn as a whole does not move.
        for (const node of addedNodes) if (node.nodeType === 1) { joined.add(node); if (has(node, 'anim-add-')) added.add(node); }
      }
      const badge = el.closest('[class*="anim-notify-bump"],[class*="anim-notify-roll"]');
      if (badge) texts.add(badge);
    }
    if (left) for (const el of watching) if (!el.isConnected) unwatch(el);
    for (const el of joined) if (el.isConnected) { check(el); for (const child of el.querySelectorAll(OURS)) check(child); }
    for (const el of changed) if (el.isConnected) check(el);
    [...added].filter(el => el.isConnected).forEach((el, i) => {
      const delay = Math.min(i, 7) * 50;
      if (delay) el.style.setProperty('--anim-add-delay', `${delay}ms`);
      play(el, 'add', time(el, has(el, 'anim-add-flash') ? 1200 : 360) + delay);
    });
    for (const el of states) { toggled(el); selections.changed(el); }
    for (const el of texts) play(el, 'text', time(el, 280));
  });
  mutations.observe(scope, { subtree: true, childList: true, characterData: true, attributes: true, attributeOldValue: true, attributeFilter: ['class', 'aria-invalid', ...STATE] });

  document.addEventListener('change', event => {
    if (!(event.target instanceof HTMLInputElement) || inStudio(event.target)) return;
    const owner = event.target.closest(TOGGLED);
    if (owner) toggled(owner);
    selections.changed(event.target);
  }, options);
  document.addEventListener('click', event => {
    const el = event.target instanceof Element && event.target.closest(POPS);
    if (el && !inStudio(el)) play(el, 'press', time(el, 240));
    // A click from the keyboard has no pointer before it.
    if (event.detail === 0) ripple(event);
  }, options);
  const ripple = event => {
    const el = event.target instanceof Element && event.target.closest(RIPPLES);
    if (!el || inStudio(el) || el.matches(':disabled')) return;
    measure(el);
    const box = el.getBoundingClientRect(), pointed = event.type === 'pointerdown';
    el.style.setProperty('--anim-press-x', pointed ? `${event.clientX - box.left}px` : '50%');
    el.style.setProperty('--anim-press-y', pointed ? `${event.clientY - box.top}px` : '50%');
    play(el, 'press', time(el, 520));
  };
  document.addEventListener('pointerdown', ripple, options);

  // Motions that follow the pointer
  let followed = null, frame = 0;
  const rest = () => { cancelAnimationFrame(frame); followed?.style.removeProperty('--anim-px'); followed?.style.removeProperty('--anim-py'); followed = null; };
  document.addEventListener('pointermove', event => {
    const el = event.pointerType === 'mouse' && event.target instanceof Element ? event.target.closest(FOLLOWS) : null;
    if (el !== followed) rest();
    if (!el || inStudio(el)) return;
    if (el !== followed) measure(el);
    followed = el;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const box = el.getBoundingClientRect();
      const at = (now, start, size) => Math.max(-1, Math.min(1, (now - start) / size * 2 - 1)).toFixed(3);
      el.style.setProperty('--anim-px', at(event.clientX, box.left, box.width));
      el.style.setProperty('--anim-py', at(event.clientY, box.top, box.height));
    });
  }, { ...options, passive: true });
  document.documentElement.addEventListener('pointerleave', rest, { signal: listeners.signal });

  return () => {
    listeners.abort(); rest(); mutations.disconnect(); viewport?.disconnect(); below?.disconnect();
    for (const el of root.querySelectorAll('[data-anim-seen="wait"]')) el.removeAttribute('data-anim-seen');
  };
}
