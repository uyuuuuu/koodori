import { motionClass } from '../core/index.js';
import { scrollerOf } from './targets.js';

/** The page's own state selectors. An attribute has the same weight, so the cascade gives the same winner. */
const STATE = { hover: ':hover', press: ':active' };
const MARK = '[data-koodori-state]';
const PART = 'svg,[data-anim-part]';

/** What each motion changes, and whether on the element or on a part of it. */
const CHANGES = {
  'hover-lift': 'translate', 'hover-nudge': 'translate', 'hover-grow': 'scale', 'hover-tilt': 'rotate', 'hover-follow': 'transform',
  'hover-underline': 'background-size', 'hover-center': 'background-size', 'hover-fill': 'background-size', 'hover-flood': 'background-size',
  'hover-roll': 'animation-name', 'hover-icon': ['translate', PART], 'hover-swap': ['animation-name', PART], 'hover-turn': ['rotate', PART], 'hover-wiggle': ['animation-name', PART],
  'hover-zoom': ['scale', 'img'], 'press-squish': 'scale', 'press-sink': 'translate', 'press-pop': 'animation-name', 'press-ripple': 'animation-name',
  'toggle-smooth': 'transition-duration', 'toggle-spring': 'transition-duration',
};
const LINES = ['hover-underline', 'hover-center'];
const changeOf = ({ id, trigger }) => [CHANGES[id] ?? (['reveal', 'scroll', 'add'].includes(trigger) && !['reveal-settle', 'scroll-drift'].includes(id) ? 'animation-name' : null)].flat();

const SHORT = { 'animation-name': 'animation', 'background-size': 'background', 'transition-duration': 'transition' };
const declares = (style, property) => Boolean(style.getPropertyValue(property) || (SHORT[property] && style.getPropertyValue(SHORT[property])));

/** Every rule that is in force now, with its full selector. Rules inside rules are written out. */
export function rulesOf(sheets = document.styleSheets) {
  const found = [];
  const walk = (rules, owners, parent) => {
    for (const rule of rules) {
      if (rule.media && !matchMedia(rule.media.mediaText).matches) continue;
      if (rule.selectorText !== undefined) {
        const own = rule.selectorText;
        const selector = !parent ? own : own.includes('&') ? own.replaceAll('&', `:is(${parent})`) : `:is(${parent}) :is(${own})`;
        const chain = [...owners, rule];
        found.push({ selector, chain, style: rule.style });
        if (rule.cssRules?.length) walk(rule.cssRules, chain, selector);
      } else if (rule.cssRules) walk(rule.cssRules, owners, parent);
      // Declarations written after or inside a nested condition.
      else if (rule.style && owners.length) found.push({ selector: parent, chain: owners, style: rule.style });
    }
  };
  for (const sheet of sheets) {
    try { walk(sheet.cssRules, [], ''); } catch { /* A sheet from another site cannot be read. */ }
  }
  return found.filter(({ selector }) => !/(?:\.|\\:)anim-|\.koodori-|data-koodori-studio/.test(selector));
}

/** What lies over this element so that the pointer never reaches it, such as a link stretched over a whole card. */
export function coverOf(el) {
  if (!document.elementsFromPoint) return null;
  const box = el.getBoundingClientRect(), over = [];
  for (const [x, y] of [[.5, .5], [.2, .3], [.8, .7]]) {
    const at = { x: box.left + box.width * x, y: box.top + box.height * y };
    if (at.x < 0 || at.y < 0 || at.x >= innerWidth || at.y >= innerHeight) continue;
    const top = document.elementsFromPoint(at.x, at.y).find(node => !node.closest('[data-koodori-studio]'));
    // Something the element is inside of is not over it, unless the element lets the pointer through.
    if (!top || el.contains(top)) return null;
    over.push(top);
  }
  return over[0] ?? null;
}

/** How far a motion reaches to the right and down, for a moment. */
const REACH = { 'hover-nudge': [3, 0], 'hover-magnet': [6, 6], 'press-sink': [0, 2], 'reveal-rise': [0, 12], 'reveal-right': [16, 0], 'add-rise': [0, 12] };
/** The same for motions that reach out on every side, as a part of the size. */
const GROWS = { 'hover-grow': .015, 'press-pop': .015, 'reveal-pop': .015, 'hover-tilt': .02, 'hover-follow': .025 };
/** Whether that would push something out of a scrolling box, so that a scrollbar comes and goes. */
export function spills(el, { id }) {
  const box = el.getBoundingClientRect();
  const reach = REACH[id] ?? Array(2).fill((GROWS[id] ?? 0) * Math.max(box.width, box.height));
  return [['X', 'left', 'Left', 'Width'], ['Y', 'top', 'Top', 'Height']].some(([axis, start, Start, Size], i) => {
    if (!reach[i]) return false;
    const scroller = scrollerOf(el, axis);
    if (!scroller) return false;
    const page = scroller === document.scrollingElement, bars = getComputedStyle(scroller)[`overflow${axis}`];
    if (['hidden', 'clip'].includes(bars) || scroller[`scroll${Size}`] > scroller[`client${Size}`]) return false;
    const end = box[start] + box[Size.toLowerCase()] + (page ? 0 : scroller[`scroll${Start}`] - scroller.getBoundingClientRect()[start] - scroller[`client${Start}`]);
    return end + reach[i] > scroller[`client${Size}`] + .5;
  });
}

const matches = (el, selector) => { try { return el.matches(selector); } catch { return false; } };
/** The class names that the rule is about, on the element, a part of it, or something around it. */
function namesIn(selector, nodes) {
  const names = new Set();
  for (const node of nodes) for (const name of node.classList) if (new RegExp(`\\.${CSS.escape(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-]|\\\\)`).test(selector)) names.add(name);
  // `group/item` only says where to look. The class that does something is the one with the state in its name.
  const telling = [...names].filter(name => name.includes(':'));
  return telling.length ? telling : [...names];
}

/**
 * Finds out whether a motion would be seen on this element, by trying it in the page's own CSS.
 * It is put back before the browser paints. Returns null when nothing is in the way.
 */
export function clashOf(el, preset, rules) {
  const [property, partSelector] = changeOf(preset);
  if (!property) return null;
  const node = partSelector ? [...el.querySelectorAll(partSelector)].find(part => part.checkVisibility?.({ visibilityProperty: true }) ?? true) : el;
  if (!node) return null;
  const state = STATE[preset.trigger], stated = selector => state ? selector.replaceAll(state, MARK) : selector;
  const around = [];
  for (let up = el; up; up = up.parentElement) around.push(up);

  const before = { name: el.getAttribute('class'), style: node.getAttribute('style') };
  const written = [];
  const read = name => getComputedStyle(node).getPropertyValue(name);
  const own = motionClass(preset.id);
  try {
    // Other motions of ours of the same trigger would be replaced, so they are not in the way.
    el.classList.remove(...[...el.classList].filter(name => name.startsWith(`anim-${preset.trigger}-`)));
    for (const mark of around) mark.setAttribute('data-koodori-state', '');
    const rivals = rules.filter(({ selector, style }) => (declares(style, property) || (LINES.includes(preset.id) && declares(style, 'text-decoration-line'))) && (matches(node, stated(selector))));
    if (state) for (const { chain } of rivals) for (const rule of chain) if (rule.selectorText.includes(state)) { written.push([rule, rule.selectorText]); rule.selectorText = stated(rule.selectorText); }
    node.style.transition = property === 'transition-duration' ? '' : 'none';
    const without = read(property), lined = LINES.includes(preset.id) && /underline/.test(read('text-decoration-line'));
    el.classList.add(own);
    if (state) el.setAttribute('data-anim-preview', preset.trigger);
    else if (property === 'animation-name') el.setAttribute('data-anim-preview', preset.trigger);
    const withIt = read(property);
    const about = rivals.filter(({ style }) => declares(style, lined ? 'text-decoration-line' : property));
    const names = [...new Set(about.flatMap(({ selector }) => namesIn(selector, [...new Set([node, ...around])])))];
    if (lined) return { level: 'double', names };
    if (withIt === without) return { level: 'blocked', names };
    // Something else was meant to happen in this state, and will not any more.
    const stops = state && about.some(({ selector }) => selector.includes(state));
    return stops ? { level: 'replaces', names } : null;
  } finally {
    for (const [rule, selector] of written) rule.selectorText = selector;
    for (const mark of around) mark.removeAttribute('data-koodori-state');
    el.removeAttribute('data-anim-preview');
    if (before.name === null) el.removeAttribute('class'); else el.setAttribute('class', before.name);
    if (before.style === null) node.removeAttribute('style'); else node.setAttribute('style', before.style);
  }
}
