import { belongsTo, choiceItems, chosenItem, hasSelectedLook, isBare, needsScript, presets } from '../core/index.js';

const TYPES = new Set(presets.flatMap(preset => preset.targets));
const TOGGLE = '[role=switch],[role=checkbox],[role=radio],[aria-pressed],input[type=checkbox],input[type=radio],[data-state=checked],[data-state=unchecked],[data-state=on],[data-state=off]';
const CONTROL = `a[href],button,summary,label,input,select,textarea,[role=tab],[role=button],[role=menuitem],[role=menuitemradio],[role=menuitemcheckbox],${TOGGLE}`;
const CHOICES = '[role=tablist],[role=radiogroup],[role=toolbar],nav';
const LAYER = 'dialog,[popover],[role=dialog],[role=alertdialog],[role=menu],[role=listbox],[role=tooltip]';
export const SELECTABLE = 'button,a,h1,h2,h3,p,img,article,input,label,select,textarea,summary,details,dialog';
export const inStudio = el => Boolean(el.closest('[data-koodori-studio]'));

export function kind(el) {
  const hint = el.getAttribute('data-motion-type');
  if (TYPES.has(hint)) return hint;
  if (el.matches('[role=status],[role=alert],output')) return 'message';
  if (el.matches(TOGGLE) || (el.matches('label') && el.querySelector('input[type=checkbox],input[type=radio]'))) return 'toggle';
  if (el.matches(LAYER)) return 'layer';
  if (el.matches('[role=tablist],[role=radiogroup]')) return 'choices';
  if (el.matches('details')) return 'disclosure';
  if (el.matches('button,summary,[role=button],[role=tab],[role^=menuitem],input[type=button],input[type=submit]')) return 'button';
  if (el.matches('a')) return el.querySelector('img,h1,h2,h3') ? 'card' : 'link';
  if (el.matches('img,picture,figure')) return 'image';
  if (el.matches('input[type=range]')) return 'slider';
  if (el.matches('input,select,textarea')) return 'field';
  if (el.matches('h1,h2,h3,h4,p,blockquote,span')) return 'text';
  if (el.matches('article,li,[role=listitem]')) return 'card';
  return 'generic';
}

const DRAWN = /(?:^|\s)anim-(?:hover-(?:underline|center|fill|flood)|press-ripple|add-flash)(?:\s|$)/;
const byId = id => id ? document.getElementById(id) : null;
const marked = el => el?.closest('[data-motion-id],[data-koodori-component-host]') === el;

const isButtonLike = el => el.matches('button,[role=button]');

/** Where a switch stands beside its words, only the switch is the thing to move. A chip with its own box moves as a whole. */
const drawnPart = el => isBare(el) ? el.querySelector(':scope > [data-koodori-control-part]') : null;

/** A motion does not always belong to the element that was clicked: a tab's motion belongs to the row of tabs. */
export function destination(el, trigger) {
  const own = kind(el);
  if (trigger === 'select') {
    const group = own === 'choices' ? el : el.closest(CHOICES);
    if (!group || (group !== el && !choiceItems(group).includes(el))) return null;
    return chosenItem(group) && choiceItems(group).length > 1 ? group : null;
  }
  if (trigger === 'expand') {
    if (own === 'disclosure') return el;
    if (el.matches('summary')) return el.closest('details');
    const linked = byId(el.getAttribute('aria-errormessage') ?? el.getAttribute('aria-controls'));
    return linked && kind(linked) === 'disclosure' ? linked : null;
  }
  if (trigger === 'open' && own !== 'layer') {
    const linked = byId(el.getAttribute('popovertarget') ?? el.getAttribute('commandfor') ?? el.getAttribute('aria-controls'));
    return linked && kind(linked) === 'layer' ? linked : null;
  }
  if (own === 'toggle' && isButtonLike(el) && ['hover', 'press'].includes(trigger)) return drawnPart(el) ?? el;
  if (own === 'field' && trigger === 'notify') return el.hasAttribute('aria-invalid') ? el : null;
  return presets.some(preset => preset.trigger === trigger && preset.targets.includes(own)) ? el : null;
}

/** The nearest row of alike things this element is in, and the one it is in. A picture stands for its card. */
export function rowOf(el) {
  for (let item = selectionUnit(el), level = 0; level < 5 && item.parentElement && item.parentElement !== document.body; item = item.parentElement, level++) {
    const row = item.parentElement, items = [...row.children].filter(child => child.localName === item.localName);
    if (items.length >= 3 && items.length === row.children.length && !items.some(child => child.hasAttribute('data-koodori-stagger-parent')) && row.hasAttribute('data-motion-id')) return { row, item, items };
  }
  return null;
}
const isListed = el => { const { id } = sourceOf(el); return Boolean(id && el.parentElement) && [...el.parentElement.children].filter(child => sourceOf(child).id === id).length > 1; };
/** One line of words can be swapped for a copy of itself. Two lines would run into each other. */
function isOneLine(el) {
  if (!(el.innerText ?? el.textContent ?? '').trim()) return false;
  const range = document.createRange();
  range.selectNodeContents(el);
  const height = range.getBoundingClientRect?.().height, line = parseFloat(getComputedStyle(el).lineHeight);
  return !height || !line || height < line * 1.7;
}

/** Studio sits inside an open dialog, and its candidates hold copies of the same pictures and icons. */
const partsOf = (el, selector) => [...el.querySelectorAll(selector)].filter(part => !inStudio(part));

/** Where a given motion goes. Moving a picture needs a frame around it, and a motion of a row belongs to the row. */
export function targetFor(el, preset) {
  if (preset.group) return rowOf(el)?.row ?? null;
  if (preset.frame && el.matches('img')) {
    for (let frame = el.parentElement; frame && frame !== document.body; frame = frame.parentElement) if (marked(frame)) return kind(frame) !== 'layer' && partsOf(frame, 'img').length === 1 ? frame : null;
    return null;
  }
  return destination(el, preset.trigger);
}

/** The box whose scrolling `view()` would follow. Null where the element does not move with any scrolling. */
export function scrollerOf(el, axis = 'Y') {
  for (let node = el; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
    const style = getComputedStyle(node);
    if (node !== el && !['visible', 'clip'].includes(style[`overflow${axis}`])) return node;
    if (axis === 'Y' && ['fixed', 'sticky'].includes(style.position)) return null;
    if (style.position === 'fixed') return null;
  }
  return document.scrollingElement ?? document.documentElement;
}
/** A motion tied to scrolling does nothing where the element cannot come in or go out. */
function movesWithScroll(el, { id }) {
  const scroller = scrollerOf(el);
  if (!scroller || getComputedStyle(scroller).overflowY === 'hidden') return false;
  const page = scroller === document.scrollingElement, added = scroller.querySelector('.koodori-scroll-room')?.offsetHeight ?? 0;
  const room = scroller.scrollHeight - added - scroller.clientHeight;
  if (room < 1) return false;
  const box = el.getBoundingClientRect(), top = box.top + scroller.scrollTop - (page ? 0 : scroller.getBoundingClientRect().top + scroller.clientTop);
  if (id === 'scroll-drift') return true;
  return id === 'scroll-leave' ? top < room : top + box.height > scroller.clientHeight + 1;
}

const isSeen = el => el.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) ?? true;

export function fits(el, preset, looksRight = () => true) {
  const target = targetFor(el, preset);
  if (!target) return false;
  if (preset.group) return preset.targets.includes(kind(el));
  if (preset.list && !isListed(target)) return false;
  if (preset.oneLine && !isOneLine(target)) return false;
  const part = target.hasAttribute('data-koodori-control-part'), type = kind(target);
  if (part && (preset.draws || needsScript(preset))) return false;
  const asButton = (type === 'toggle' || part) && preset.targets.includes('button');
  if (preset.trigger !== 'select' && !preset.frame && !asButton && !preset.targets.includes(type)) return false;
  if (preset.trigger === 'select' && !hasSelectedLook(target)) return false;
  if (!preset.inline && getComputedStyle(target).display === 'inline') return false;
  // The others drawn from the same JSX count, too: the first card may be in view from the start, and the tenth not.
  if (preset.trigger === 'scroll' && !(renderedSources().get(sourceOf(target).id) ?? [target]).some(item => scrollerOf(item) === scrollerOf(target) && movesWithScroll(item, preset))) return false;
  // Drawn as a background, so a picture or gradient that is already there would be lost. Our own drawings can be layered.
  if (preset.draws && !DRAWN.test(target.className) && !['none', ''].includes(getComputedStyle(target).backgroundImage)) return false;
  // A picture that fills the element hides what is drawn under it.
  const box = target.getBoundingClientRect();
  if (preset.draws && partsOf(target, 'img').some(img => { const own = img.getBoundingClientRect(); return own.width >= box.width - 2 && own.height >= box.height - 2; })) return false;
  if (preset.needs) {
    const found = partsOf(target, preset.needs);
    // A toggle's mark may appear only when it is on. Anywhere else, a hidden icon (a spinner, for example) has nothing to show.
    if (type === 'toggle' && preset.trigger === 'toggle' ? !found.length : !found.some(isSeen)) return false;
  }
  return !(preset.compares || preset.lines || preset.shaped) || looksRight(target, preset);
}

/** An empty place, such as one kept free for an error message, has nothing that could move. */
export function hasLook(el) {
  if (kind(el) !== 'text' || (el.textContent ?? '').trim() || el.matches('img,input,select,textarea,video,canvas,svg') || el.querySelector('img,svg,input,video,canvas')) return true;
  const style = getComputedStyle(el);
  return style.backgroundImage !== 'none' || !/^(rgba\(0, 0, 0, 0\)|transparent|)$/.test(style.backgroundColor) || parseFloat(style.borderTopWidth) > 0;
}

/** An element that is about to be revealed is transparent for a moment, but it is still there. */
export function isRendered(el) {
  for (let details = el.parentElement?.closest('details:not([open])'); details; details = details.parentElement?.closest('details:not([open])')) {
    if (!details.querySelector(':scope > summary')?.contains(el)) return false;
  }
  return !el.closest('[hidden]') && (el.checkVisibility?.({ visibilityProperty: true, opacityProperty: !el.closest('[data-anim-seen]') }) ?? true);
}

/** A checkbox or radio is chosen together with its label. */
export const selectionUnit = el => el.matches('input[type=checkbox],input[type=radio]') ? el.closest('label') ?? el : el;

/** Clicking the words in a button means the button. An explicit hint still wins. */
export function pick(el, selector) {
  if (!(el instanceof Element) || inStudio(el)) return null;
  const hinted = el.closest('[data-motion-type]');
  const control = el.closest(CONTROL);
  if (hinted && (!control || control.contains(hinted))) return hinted;
  const item = (control && (marked(control) || control.matches(selector)) ? control : null)
    ?? el.closest('[data-motion-id]:not([data-koodori-stagger-parent],[data-koodori-control-part])') ?? el.closest(selector) ?? el.closest('[data-koodori-stagger-parent]:not(main)');
  return item ? selectionUnit(item) : null;
}

/** Others of the same kind beside it. Where each has a box of its own, those drawn from the same JSX. */
export function peersOf(el) {
  const alike = [...(el.parentElement?.children ?? [])].filter(other => other.localName === el.localName && kind(other) === kind(el) && sourceOf(other).id && !inStudio(other));
  const peers = alike.length > 1 ? alike : renderedSources().get(sourceOf(el).id) ?? [];
  return peers.filter(other => isRendered(other) && other.getBoundingClientRect().height > 0);
}
/** The smallest block around all of these, unless they are only a small part of it. */
export function blockAround(elements) {
  let block = elements[0].parentElement;
  while (block && !(sourceOf(block).id && elements.every(el => block.contains(el)))) block = block.parentElement;
  if (!block || block.matches('main,body') || kind(block) === 'layer') return null;
  const boxes = elements.map(el => el.getBoundingClientRect()), whole = block.getBoundingClientRect();
  const width = Math.max(...boxes.map(b => b.right)) - Math.min(...boxes.map(b => b.left)), height = Math.max(...boxes.map(b => b.bottom)) - Math.min(...boxes.map(b => b.top));
  return width * height * 2 >= whole.width * whole.height ? block : null;
}

/** Skips links that are only stretched over a card, so the picture under them can be chosen. */
export function covers(el, x, y) {
  return [...el.getClientRects()].some(r => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom);
}

export function labelOf(el) {
  // innerText leaves out what is hidden, such as the label a button shows while it is busy.
  const wordsOf = node => node?.innerText ?? node?.textContent ?? '';
  const heading = el.matches('article,section,dialog,li') ? wordsOf(el.querySelector('h1,h2,h3')) : '';
  const text = el.getAttribute('aria-label') || el.getAttribute('alt') || heading || (el.matches('input,select,textarea') && wordsOf(el.labels?.[0])) || wordsOf(el);
  return text.trim().replace(/\s+/g, ' ').slice(0, 60);
}

export function sourceOf(el) {
  const marker = el.getAttribute('data-motion-id');
  const host = el.getAttribute('data-koodori-component-host');
  if (!host) return { id: marker };
  if (marker && marker !== host && el.hasAttribute('data-koodori-forwards-class')) return { id: marker, host };
  return { id: host, shared: true };
}
/** Where the class of a motion goes, and which children of that element it is for. A part of a shared component is written
 *  where the component is used, so the other uses keep their look. */
export function placeOf(el, trigger, preset) {
  const itself = { el, within: '' }, inside = el.getAttribute('data-koodori-inside'), box = el.parentElement;
  if (!inside || !['hover', 'press', 'toggle'].includes(trigger) || preset?.group) return itself;
  // Once it is written in the component, it has to be changed there.
  if (!sourceOf(box).host || [...el.classList].some(name => belongsTo(trigger, name))) return itself;
  const within = inside === 'each' ? 'each' : el === box.firstElementChild ? 'first' : el === box.lastElementChild ? 'last' : null;
  return within ? { el: box, within } : itself;
}
/** The elements that a class at this place moves. */
export const movedBy = ({ el, within }) => within === 'each' ? [...el.children] : [within === 'first' ? el.firstElementChild : within === 'last' ? el.lastElementChild : el];

/** Two uses of a component stand inside different elements. The items of a list stand inside the same ones. */
export function surroundings(el) {
  const ids = [];
  for (let up = el.parentElement; up; up = up.parentElement) if (up.hasAttribute('data-motion-id')) ids.push(up.getAttribute('data-motion-id'));
  return ids.join();
}
export function renderedSources() {
  const groups = new Map();
  for (const el of document.querySelectorAll('[data-motion-id],[data-koodori-component-host]')) {
    if (inStudio(el)) continue;
    const { id } = sourceOf(el);
    if (!id) continue;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(el);
  }
  return groups;
}

/** The edge a layer comes from: the button that opens it, or the nearest side of the window. */
export function sideOf(el, box) {
  const opener = el.id && document.querySelector(`[popovertarget="${CSS.escape(el.id)}"],[aria-controls="${CSS.escape(el.id)}"]`);
  if (opener && kind(el) === 'layer' && box.height && box.height < innerHeight * .9) return opener.getBoundingClientRect().top < box.top ? 'top' : 'bottom';
  const gaps = { bottom: innerHeight - box.bottom, right: innerWidth - box.right, left: box.left, top: box.top };
  if (box.height >= innerHeight * .9 && box.width < innerWidth * .9) return gaps.right <= gaps.left ? 'right' : 'left';
  return gaps.top < gaps.bottom ? 'top' : 'bottom';
}
