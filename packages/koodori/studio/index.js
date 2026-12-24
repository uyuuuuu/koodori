import { belongsTo, getPreset, isMotionClass, motionClass, needsScript, presets, triggers } from '../core/index.js';
import { readClass, withinClass } from '../core/presets.js';
import { clashOf, coverOf, rulesOf, spills } from './clash.js';
import { capture, classesFor, lengthOf, miniature, performLive, reducedMotion } from './preview.js';
import { placeTray } from './place.js';
import { takeOut } from './window.js';
import { blockAround, covers, destination, fits, hasLook, inStudio, isRendered, kind, labelOf, movedBy, peersOf, pick, placeOf, renderedSources, rowOf, SELECTABLE, selectionUnit, sideOf, sourceOf, surroundings, targetFor } from './targets.js';

const ORDER = ['value', 'select', 'toggle', 'open', 'expand', 'notify', 'hover', 'press', 'add', 'reveal', 'scroll'];
const ICONS = {
  select: 'M4 4l7 16 2.3-6.7L20 11z', close: 'M6 6l12 12M18 6L6 18', undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1', out: 'M10 5H5v14h14v-5M14 4h6v6M20 4l-9 9', back: 'M10 5H5v14h14v-5M12 5v7h7M12 12l8-8', order: 'M7 20V4M3 8l4-4 4 4M17 4v16M21 16l-4 4-4-4', check: 'M5 12.5l4.5 4.5L19 7', alert: 'M12 7v6M12 17v.01',
};
/** How the chosen motion can be tried by hand. A message or an added row cannot be brought about so easily. */
const TRY = { hover: 'ホバーで試せます', press: '押して試せます', toggle: '押して試せます', select: '押して試せます', value: '動かして試せます', open: '開いて試せます', expand: '開いて試せます', reveal: 'スクロールで試せます', scroll: 'スクロールで試せます' };
const NS = 'http://www.w3.org/2000/svg';
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function make(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text != null) el.textContent = text;
  return el;
}
function icon(name) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', ICONS[name]);
  svg.append(path);
  return svg;
}
function button(className, label, onClick, { icon: name, hideLabel = false, keys } = {}) {
  const el = make('button', className);
  el.type = 'button';
  if (name) el.append(icon(name));
  if (hideLabel) { el.setAttribute('aria-label', label); el.title = label; } else el.append(make('span', '', label));
  if (keys) el.setAttribute('aria-keyshortcuts', keys);
  el.addEventListener('click', onClick);
  return el;
}
const setLabel = (el, text) => { el.querySelector('span').textContent = text; };

const boundsOf = (a, b) => {
  const left = Math.min(a.x, b.x), top = Math.min(a.y, b.y), right = Math.max(a.x, b.x), bottom = Math.max(a.y, b.y);
  return { left, top, right, bottom, width: right - left, height: bottom - top };
};
const isDrag = (a, b) => Math.hypot(b.x - a.x, b.y - a.y) > 12;
const place = (box, rect) => Object.assign(box.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });

export function mountStudio({ endpoint = '/__koodori', selector = SELECTABLE, sourceTimeout = 4000, cssOnly = false } = {}) {
  if (typeof document === 'undefined' || document.querySelector('[data-koodori-studio-root]')) return () => {};
  const candidatesInPage = `[data-motion-id],${selector}`;

  /* ---- state ---- */
  let selection = [], origin = [], positions = new Map(), deepest = null;
  let trigger = null, current = null, staged = null, reverse = false, reach = [];
  let armed = false, drag = null, frame = 0, most = 0, tall = 0, small = false, away = null;
  let stopLive = null, takeOff = null, undoToken = null, busy = false;
  let looks = new Map(), clashes = new Map(), filling = 0;
  const listeners = new AbortController();
  const on = (target, type, handler, options = {}) => target.addEventListener(type, handler, { ...options, signal: listeners.signal });

  /* ---- elements ---- */
  const host = make('div', 'koodori-studio');
  host.dataset.koodoriStudio = ''; host.dataset.koodoriStudioRoot = '';
  const shield = make('div', 'koodori-shield'), outlines = make('div', 'koodori-outlines'), marquee = make('div', 'koodori-marquee'), marqueeCount = make('span');
  marquee.append(marqueeCount);
  for (const el of [shield, marquee]) { el.hidden = true; el.setAttribute('aria-hidden', 'true'); }
  outlines.setAttribute('aria-hidden', 'true');
  const scrollRoom = make('div', 'koodori-scroll-room');
  scrollRoom.dataset.koodoriStudio = ''; scrollRoom.setAttribute('aria-hidden', 'true');

  const dock = button('koodori-dock', '要素を選択', () => armed ? disarm() : arm(), { icon: 'select', keys: 'Alt+M' });
  const tray = make('aside', 'koodori-tray');
  tray.setAttribute('aria-label', 'Koodori');
  tray.hidden = true;
  const grip = button('koodori-grip', 'パネルを動かす', () => {}, { hideLabel: true });
  grip.title = 'ドラッグで動かす、ダブルクリックで元の位置に戻す';
  const corner = button('koodori-corner', 'パネルの大きさを変える', () => {}, { hideLabel: true });
  corner.title = 'ドラッグで大きさを変える、ダブルクリックで元の大きさに戻す';
  const path = make('div', 'koodori-path'), tabs = make('div', 'koodori-tabs'), gallery = make('div', 'koodori-gallery');
  tabs.setAttribute('role', 'radiogroup'); tabs.setAttribute('aria-label', 'きっかけ');
  gallery.setAttribute('role', 'radiogroup'); gallery.setAttribute('aria-label', '動き');
  const orderButton = button('koodori-icon', '順番を逆にする', () => { reverse = !reverse; orderButton.setAttribute('aria-pressed', String(reverse)); renderGallery(); }, { icon: 'order', hideLabel: true });
  const pickButton = button('koodori-icon', '別の要素を選択', () => arm(), { icon: 'select', hideLabel: true, keys: 'Alt+M' });
  const undoButton = button('koodori-icon', '最後の適用を取り消す', () => undo(), { icon: 'undo', hideLabel: true });
  const outButton = button('koodori-icon koodori-out', '別ウィンドウに出す', () => away ? away.close() : leave(), { icon: 'out', hideLabel: true });
  const closeButton = button('koodori-icon', '閉じる', () => { close(); dock.focus({ preventScroll: true }); }, { icon: 'close', hideLabel: true });
  const head = make('div', 'koodori-head'), actions = make('div', 'koodori-actions');
  const note = make('div', 'koodori-note'), noteText = make('span');
  const swapButton = button('koodori-swap', '入れ替える', () => apply({ swap: true }));
  note.append(icon('alert'), noteText, swapButton); note.hidden = true; note.setAttribute('role', 'status');
  actions.append(orderButton, pickButton, undoButton, outButton, closeButton);
  const scope = make('div', 'koodori-scope');
  scope.setAttribute('role', 'radiogroup'); scope.setAttribute('aria-label', '選ぶ範囲');
  head.append(path, scope, actions);
  const applyButton = button('koodori-apply', '適用', () => apply());
  const code = make('code'), copyButton = button('koodori-icon', 'クラス名をコピー', () => copyClass(), { icon: 'copy', hideLabel: true });
  const codeRow = make('div', 'koodori-code'), commit = make('div', 'koodori-commit');
  codeRow.append(code, copyButton); commit.append(applyButton, codeRow);
  const body = make('div', 'koodori-body'), status = make('p', 'koodori-status');
  body.append(gallery, commit);
  status.setAttribute('role', 'status');
  tray.append(grip, head, note, tabs, body, status, corner);
  const spot = placeTray(tray, {
    grip, corner, gallery, most: () => most, signal: listeners.signal,
    done() {
      // Narrow candidates hold smaller copies.
      if (small !== spot.narrow()) renderGallery();
      spot.settle(); showChosen(); keepVisible();
    },
  });
  // Shows where it goes before it is written.
  for (const type of ['pointerenter', 'focus']) applyButton.addEventListener(type, () => { if (reach.length > 1) draw(reach.filter(isRendered).map(el => el.getBoundingClientRect())); });
  for (const type of ['pointerleave', 'blur']) applyButton.addEventListener(type, () => { if (reach.length > 1) draw(); });
  host.append(shield, outlines, marquee, dock, tray);

  /* ---- a window of its own ---- */
  /** What a key pressed in this window is for. In the page, only while nothing there has the focus: the user may be typing. */
  const focused = view => (away && (view === away || document.activeElement === document.body) ? away.document : document).activeElement;
  async function leave() {
    const taken = await takeOut(tray, { closed() {
      away = null; label(outButton, '別ウィンドウに出す', 'out');
      spot.move(null);
      if (small !== spot.narrow()) renderGallery();
      show(); if (selection.length) keepVisible();
    } });
    if (!taken) { status.textContent = '別ウィンドウを開けませんでした'; return; }
    away = taken.view; label(outButton, 'ページに戻す', 'back');
    const wait = make('div', 'koodori-wait');
    wait.append(button('koodori-apply', '要素を選択', () => arm(), { icon: 'select', keys: 'Alt+M' }));
    taken.frame.append(wait);
    on(away, 'keydown', onKey, { capture: true });
    on(away, 'resize', () => spot.settle());
    // The copied stylesheets arrive a little later, and the sizes with them.
    for (const link of away.document.querySelectorAll('link')) on(link, 'load', () => { spot.settle(); showChosen(); });
    scrollRoom.remove();
    spot.move(away);
    if (small !== spot.narrow()) renderGallery();
    showChosen(); draw();
  }
  function label(el, text, name) { el.title = text; el.setAttribute('aria-label', text); el.replaceChildren(icon(name)); }

  /* ---- staying above the page ---- */
  const topModal = () => [...document.querySelectorAll('dialog[open]')].findLast(dialog => dialog.matches(':modal'));
  let modal = topModal();
  if (host.showPopover) host.popover = 'manual';
  function raise() {
    const focused = host.contains(document.activeElement) ? document.activeElement : null;
    const home = modal ?? document.body;
    if (host.parentElement !== home) home.append(host);
    if (host.showPopover) { if (host.matches(':popover-open')) host.hidePopover(); host.showPopover(); }
    focused?.focus({ preventScroll: true });
  }
  raise();

  /** The browser closes popovers when anything outside is pressed. Studio must not count as outside. */
  let keepOpen = [];
  const reopenedLayers = new WeakSet();
  function rememberLayers() { keepOpen = [...document.querySelectorAll('[popover]')].filter(el => el !== host && el.popover !== 'manual' && el.matches(':popover-open')); }
  function restoreLayers() {
    const closed = keepOpen.filter(el => el.isConnected && !el.matches(':popover-open'));
    keepOpen = [];
    const focused = document.activeElement;
    for (const el of closed) {
      reopenedLayers.add(el);
      el.setAttribute('data-anim-hold', '');
      el.showPopover();
      if (host.contains(focused) && el.contains(document.activeElement)) focused.focus({ preventScroll: true });
      requestAnimationFrame(() => requestAnimationFrame(() => el.removeAttribute('data-anim-hold')));
    }
    if (closed.length) { raise(); draw(); }
  }

  /* ---- choosing elements ---- */
  const usable = el => el instanceof HTMLElement && !inStudio(el) && el !== document.body && el !== document.documentElement && (!modal || modal.contains(el));
  const choose = el => { const item = pick(el, selector); return usable(item) && isRendered(item) && hasLook(item) ? item : null; };
  function elementAt(x, y) {
    const stack = document.elementsFromPoint?.(x, y) ?? [];
    for (const el of stack) if (!inStudio(el) && covers(el, x, y)) { const item = choose(el); if (item) return item; }
    return null;
  }
  const found = event => event.target === shield ? elementAt(event.clientX, event.clientY) : choose(event.target);

  /** Rings around neighbours would run through each other. */
  const collide = boxes => boxes.some((a, i) => boxes.some((b, j) => j > i && a.left - 10 < b.right + 10 && b.left - 10 < a.right + 10 && a.top - 10 < b.bottom + 10 && b.top - 10 < a.bottom + 10));
  // The toggle event can run before the content has resized, and ::details-content need not emit a transitionend on the page.
  const resizing = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => draw());
  let observed = [];
  function draw(rects) {
    const targets = rects ? [] : [...new Set(selection.map(el => {
      const target = trigger && destination(el, trigger);
      return target && isRendered(target) ? target : el;
    }))].filter(el => el.isConnected && isRendered(el));
    const expanding = trigger === 'expand' ? targets : [];
    if (resizing && (observed.length !== expanding.length || observed.some((el, i) => el !== expanding[i]))) {
      resizing.disconnect();
      observed = expanding;
      for (const el of observed) resizing.observe(el, { box: 'border-box' });
    }
    const boxes = rects ?? targets.map(el => el.getBoundingClientRect());
    outlines.replaceChildren(...boxes.map(rect => { const box = make('div', 'koodori-outline'); place(box, rect); return box; }));
    outlines.toggleAttribute('data-tight', collide(boxes));
    if (!rects && takeOff && getPreset(staged) && TRY[trigger] && boxes[0]) {
      const hint = make('span', 'koodori-try', TRY[trigger]);
      if (boxes[0].top < 44) hint.dataset.below = '';
      outlines.firstElementChild.append(hint);
    }
  }
  function arm() {
    stop(); draw(); armed = true; shield.hidden = false; tray.hidden = true; dock.hidden = false;
    setLabel(dock, '選択をやめる'); outlineFocused();
  }
  /** Whatever the keyboard is on can be chosen, too. */
  const focusedItem = () => document.activeElement && document.activeElement !== document.body ? choose(document.activeElement) : null;
  function outlineFocused() { const item = focusedItem(); draw(item ? [item.getBoundingClientRect()] : []); }
  function disarm() {
    armed = false; drag = null; shield.hidden = true; marquee.hidden = true;
    cancelAnimationFrame(frame); frame = 0;
    setLabel(dock, '要素を選択');
    show();
  }
  function show() {
    tray.hidden = !selection.length; dock.hidden = !tray.hidden;
    if (tray.hidden) scrollRoom.remove(); else { spot.settle(); wear(); }
    draw();
  }
  function close() { stop(); clearTimeout(filling); staged = null; gallery.replaceChildren(); selection = []; positions.clear(); looks.clear(); trigger = null; status.textContent = ''; if (armed) disarm(); else show(); }
  /** `from` is the innermost element of the path, so that going up to a parent can be undone. */
  function select(elements, from = elements[0], { widen = false } = {}) {
    const before = { trigger, staged };
    stop(); selection = elements; if (!widen) origin = elements; deepest = from; positions = new Map(); looks = new Map(); reverse = false; staged = null; status.textContent = '';
    orderButton.setAttribute('aria-pressed', 'false');
    remember();
    trigger = firstTrigger();
    // One element's motion can be carried over to the whole row.
    if (widen && available().includes(before.trigger)) { trigger = before.trigger; if (optionsFor(trigger).some(({ id }) => id === before.staged)) staged = before.staged; }
    renderTray(); disarm();
    if (!selection.length) return;
    keepVisible(); showChosen();
    gallery.querySelector('[aria-checked="true"]')?.focus({ preventScroll: true });
  }
  function dragged(start, end) {
    const bounds = boundsOf(start, end), hits = new Map();
    for (const el of document.querySelectorAll(candidatesInPage)) {
      // A block counts only where nothing inside it can be chosen by itself.
      if (!usable(el) || el.matches('main') || (el.hasAttribute('data-koodori-stagger-parent') && el.querySelector('[data-motion-id]')) || kind(el) === 'layer') continue;
      const rect = el.getBoundingClientRect(), x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
      if (rect.width <= 5 || rect.height <= 5 || x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom || !isRendered(el)) continue;
      const unit = selectionUnit(el);
      if (!hits.has(unit)) hits.set(unit, unit === el ? rect : unit.getBoundingClientRect());
    }
    const outer = [...hits].filter(([el]) => { for (let parent = el.parentElement; parent; parent = parent.parentElement) if (hits.has(parent)) return false; return true; });
    const dx = end.x - start.x, dy = end.y - start.y, sideways = Math.abs(dx) >= Math.abs(dy), direction = Math.sign(sideways ? dx : dy);
    return outer.sort(([, a], [, b]) => direction * (sideways ? a.left - b.left : a.top - b.top) || a.top - b.top || a.left - b.left);
  }
  function paintDrag() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!drag || !isDrag(drag.start, drag.now)) { marquee.hidden = true; return; }
      const hits = dragged(drag.start, drag.now);
      place(marquee, boundsOf(drag.start, drag.now));
      marquee.hidden = false; marqueeCount.textContent = `${hits.length}件`;
      draw(hits.map(([, rect]) => rect));
    });
  }
  /** Scrolls the page first. Where nothing can scroll, the tray itself moves to the top. */
  function keepVisible() {
    if (away) { draw(); return; }
    // A place chosen by hand is not changed.
    if (!spot.auto()) { draw(); return; }
    tray.removeAttribute('data-top');
    reveal();
    const boxes = selection.map(item => { const target = destination(item, trigger); return (target && isRendered(target) ? target : item).getBoundingClientRect(); });
    const { top, height } = tray.getBoundingClientRect();
    if (height && boxes.some(box => box.bottom > top && box.height < innerHeight / 2) && boxes.every(box => box.top > height + 24)) tray.dataset.top = '';
    draw();
  }
  function reveal() {
    const limit = tray.getBoundingClientRect().top;
    const el = selection.map(item => destination(item, trigger) ?? item).find(item => item.getBoundingClientRect().bottom > limit - 12);
    if (!el || limit <= 0 || (modal && el === modal)) return;
    let scroller = el.parentElement;
    while (scroller && scroller !== document.body && !(scroller.scrollHeight > scroller.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(scroller).overflowY))) scroller = scroller.parentElement;
    const inPage = !scroller || scroller === document.body;
    if (inPage && (modal || getComputedStyle(el).position === 'fixed')) return;
    if (inPage) scroller = document.scrollingElement;
    if (!scroller?.scrollBy) return;
    const rect = el.getBoundingClientRect(), distance = Math.min(rect.bottom - limit + 16, rect.top - 16);
    if (distance <= 0) return;
    const room = Math.ceil(distance - (scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight));
    if (room > 0) { scrollRoom.style.blockSize = `${room}px`; (inPage ? document.body : scroller).append(scrollRoom); }
    scroller.scrollBy({ top: distance, behavior: 'instant' });
  }

  /** Fast Refresh can replace elements. The same place in the same JSX is the same selection. */
  function remember() {
    const groups = renderedSources();
    positions = new Map(selection.map(el => { const group = groups.get(sourceOf(el).id) ?? [el]; return [el, { id: sourceOf(el).id, index: group.indexOf(el), size: group.length }]; }));
  }
  function recover() {
    const groups = renderedSources();
    const now = el => {
      if (el.isConnected) return isRendered(el) ? [el] : [];
      const was = positions.get(el), group = groups.get(was?.id);
      return group && group.length === was.size && isRendered(group[was.index]) ? [group[was.index]] : [];
    };
    const same = origin === selection;
    selection = selection.flatMap(now);
    origin = same ? selection : origin.filter(el => el.isConnected);
    remember();
  }

  /* ---- what can be applied ---- */
  function lookOf(el, name) {
    const key = `${name === 'toggle' ? 'toggle' : ['open', 'expand', 'notify'].includes(name) ? 'layer' : 'plain'}`;
    if (!looks.has(el)) looks.set(el, {});
    return looks.get(el)[key] ??= capture(el, name);
  }
  const looksRight = (el, preset) => lookOf(el, 'toggle')[preset.lines ? 'lines' : preset.shaped ? 'shaped' : preset.moves ? 'moves' : 'changes'];
  const optionsFor = name => presets.filter(preset => preset.trigger === name && !(cssOnly && needsScript(preset)) && selection.every(el => fits(el, preset, looksRight)));
  const available = () => !selection.length ? [] : ORDER.filter(name => optionsFor(name).length || applied(name));
  /** Motions of a picture are written on the frame around it. */
  /** The parent holds the class of a motion that belongs to a whole row. */
  const groupOf = (el, name) => presets.some(item => item.group && item.trigger === name) ? rowOf(el)?.row ?? null : null;
  const frameOf = (el, name) => { const preset = presets.find(item => item.frame && item.trigger === name); return preset ? targetFor(el, preset) : null; };
  const targetsOf = preset => [...new Set(selection.map(el => targetFor(el, preset) ?? el))];
  function firstTrigger() {
    const names = available();
    // Start where something is already applied, so it can be seen and removed.
    return names.find(name => ![null, 'mixed'].includes(applied(name))) ?? (selection.length > 1 && names.includes('reveal') ? 'reveal' : names[0] ?? null);
  }
  /** The preset every target has for this trigger, 'mixed' if they differ, or null. */
  function applied(name) {
    const values = new Set(selection.map(el => {
      const owners = [destination(el, name), el, frameOf(el, name), groupOf(el, name)].filter(Boolean), { el: box, within } = placeOf(destination(el, name) ?? el, name);
      return presets.find(preset => preset.trigger === name && (owners.some(owner => owner.classList.contains(motionClass(preset.id))) || box.classList.contains(withinClass(within, motionClass(preset.id)))))?.id ?? null;
    }));
    return values.size > 1 ? 'mixed' : [...values][0] ?? null;
  }

  /* ---- tray ---- */
  function renderTray() {
    stop();
    tray.toggleAttribute('data-many', selection.length > 1);
    most = Math.max(0, ...available().map(name => optionsFor(name).length));
    renderPath(); renderScope(); renderTabs(); renderGallery();
    orderButton.hidden = selection.length < 2 || !delaysOf(selection, getPreset('reveal-rise'));
    undoButton.disabled = busy || !undoToken;
  }
  function renderPath() {
    path.replaceChildren();
    if (selection.length !== 1) { if (selection.length) path.append(make('strong', '', `${selection.length}件`)); return; }
    const [chosen] = selection;
    if (!deepest?.isConnected || !chosen.contains(deepest)) deepest = chosen;
    const chain = [];
    const near = (a, b) => ['left', 'top', 'right', 'bottom'].every(side => Math.abs(a[side] - b[side]) < 9);
    for (let el = deepest; el && usable(el) && !el.matches('main'); el = el.parentElement) {
      if (el !== deepest && el !== chosen && (!sourceOf(el).id || (el.hasAttribute('data-koodori-stagger-parent') && ![...el.classList].some(isMotionClass) && near(el.getBoundingClientRect(), chain[0].getBoundingClientRect())))) continue;
      chain.unshift(el);
    }
    const at = chain.indexOf(chosen);
    for (const el of chain.slice(Math.max(0, Math.min(at - 1, chain.length - 4)))) {
      const crumb = button('koodori-crumb', el.localName, () => { if (el !== chosen) select([el], deepest); });
      crumb.title = labelOf(el);
      // A tag name alone does not say how far it reaches.
      crumb.addEventListener('pointerenter', () => draw([el.getBoundingClientRect()]));
      crumb.addEventListener('pointerleave', () => draw());
      if (el === chosen) crumb.setAttribute('aria-current', 'true');
      else if ([...el.classList].some(isMotionClass)) { crumb.dataset.applied = ''; crumb.title += '（動きが付いています）'; }
      path.append(crumb);
    }
    path.append(make('strong', '', labelOf(chosen)));
  }
  /** Everything in one, or the same for all that stand in a row, without choosing again. */
  function renderScope() {
    const alive = origin.filter(el => el.isConnected);
    const around = alive.length > 1 && blockAround(alive), peers = alive.length === 1 ? peersOf(alive[0]) : [];
    const options = around ? [['それぞれ', alive], ['まとめて1つ', [around]]] : peers.length > 1 ? [['これだけ', alive], [`並び${peers.length}件`, peers]] : [];
    scope.hidden = !options.length;
    const same = list => list.length === selection.length && list.every(el => selection.includes(el));
    scope.replaceChildren(...options.map(([label, elements]) => {
      const option = button('koodori-choice', label, () => { if (!same(elements)) select(elements, elements[0], { widen: true }); });
      option.setAttribute('role', 'radio'); option.setAttribute('aria-checked', String(same(elements)));
      return option;
    }));
  }
  function renderTabs() {
    const names = available();
    tabs.hidden = names.length < 2;
    tabs.replaceChildren(...names.map(name => {
      const tab = button('koodori-tab', triggers[name], () => { stop(); trigger = name; staged = null; renderTabs(); renderGallery(); draw(); tabs.querySelector('[aria-checked=true]').focus(); });
      tab.setAttribute('role', 'radio'); tab.setAttribute('aria-checked', String(name === trigger)); tab.tabIndex = name === trigger ? 0 : -1;
      tab.dataset.trigger = name;
      if (applied(name)) { tab.dataset.applied = ''; tab.setAttribute('aria-label', `${triggers[name]}（適用中）`); }
      return tab;
    }));
  }
  function renderGallery() {
    stop(); clearTimeout(filling);
    gallery.replaceChildren();
    note.hidden = true;
    if (!trigger) { gallery.append(make('p', 'koodori-empty', 'この要素に合う動きはありません')); stage(null); commit.hidden = true; return; }
    commit.hidden = false;
    // Read before anything is tried on the page. A trial adds the same classes.
    const now = current = applied(trigger);
    const options = optionsFor(trigger);
    if (now && now !== 'mixed' && !options.includes(getPreset(now))) options.push(getPreset(now));
    if (staged === null) staged = now === 'mixed' ? undefined : now ?? 'none';
    const none = button('koodori-option koodori-none', 'なし', () => stage('none'));
    none.dataset.option = 'none';
    gallery.append(none);
    // The space inside a candidate, a little smaller than the box itself.
    small = spot.narrow();
    const room = small ? { width: 94, height: 56 } : selection.length > 1 ? { width: 120, height: 100 } : { width: 120, height: 72 };
    clashes = findClashes(options);
    const waiting = [];
    for (const preset of options) {
      const option = button('koodori-option', preset.label, () => { stage(preset.id); preview(preset); });
      option.dataset.option = preset.id;
      const stageBox = make('span', 'koodori-preview');
      stageBox.setAttribute('aria-hidden', 'true'); stageBox.inert = true;
      let mini;
      const fill = () => {
        if (mini) return;
        const targets = targetsOf(preset), row = preset.group && neighbours(selection[0]);
        mini = miniature((row?.items ?? targets).map(el => lookOf(el, preset.trigger)), preset, { delays: delaysOf(targets, preset), side: preset.side ? sideWhenOpen(targets[0]) : undefined, lead: row?.lead, ...room });
        stageBox.append(mini.frame);
      };
      waiting.push(fill);
      option.prepend(stageBox);
      if (now === preset.id) { const badge = make('span', 'koodori-applied'); badge.append(icon('check')); badge.title = '適用中'; option.append(badge); }
      if (['blocked', 'double', 'covered', 'spills'].includes(clashes.get(preset.id)?.level)) { const badge = make('span', 'koodori-clash'); badge.append(icon('alert')); badge.title = messageOf(preset, clashes.get(preset.id)); option.append(badge); option.setAttribute('aria-label', `${preset.label}（${badge.title}）`); }
      let stopMini;
      const start = () => { if (reducedMotion()) return; fill(); stopMini?.(); stopMini = mini.play(); preview(preset); };
      option.addEventListener('pointerenter', start);
      option.addEventListener('pointerleave', () => { stopMini?.(); rest(); });
      option.addEventListener('dblclick', () => apply());
      gallery.append(option);
    }
    for (const option of gallery.children) option.setAttribute('role', 'radio');
    // Read before the chosen motion is put on, because that changes the page.
    if (waiting.length) for (const el of targetsOf(options[0])) if (!options[0].group) lookOf(el, trigger);
    fillUntil(waiting, performance.now() + 50);
    stage(staged);
    showChosen();
  }
  /** The chosen candidate can be in a row, or at the end of a row, that is out of sight. */
  function showChosen() {
    const chosen = gallery.querySelector('[aria-checked="true"]');
    if (!chosen) return;
    const box = chosen.getBoundingClientRect(), view = gallery.getBoundingClientRect();
    if (box.bottom > view.bottom) gallery.scrollTop += box.top - view.top - 3;
    if (box.right > view.right) gallery.scrollLeft += box.left - view.left - 3;
  }
  /** Small elements are all there at once. A large section would keep the user waiting, so the candidates come first and the copies follow. */
  function fillUntil(waiting, end) {
    do waiting.shift()?.(); while (waiting.length && performance.now() < end);
    if (waiting.length) filling = setTimeout(fillUntil, 0, waiting, 0);
  }
  /** The item and the ones beside it. Three are enough to see what a motion of a row does. */
  function neighbours(el) {
    const { item, items } = rowOf(el), start = Math.max(0, Math.min(items.indexOf(item) - 1, items.length - 3));
    const shown = items.slice(start, start + 3);
    return { items: shown, lead: shown.indexOf(item) };
  }
  /** A name such as `hover:scale-105` does one thing, so it can be taken off. A class written by hand may do more.
   *  Which candidates the page's own CSS would hide. Our own classes are not in the way. */
  function findClashes(options) {
    if (reducedMotion()) return new Map();
    stop();
    const rules = rulesOf(), found = new Map(), covered = new Map();
    // What is written now would be replaced, so it is not in the way.
    const putBack = dress(moving(trigger).filter(el => placeOf(el, trigger).within), null);
    const cover = el => { if (!covered.has(el)) covered.set(el, coverOf(el)); return covered.get(el); };
    for (const preset of options) for (const el of targetsOf(preset).slice(0, 4)) {
      const over = ['hover', 'press'].includes(preset.trigger) && !preset.group ? cover(el) : null;
      if (over) { found.set(preset.id, { level: 'covered', names: [over.localName], removable: false }); break; }
      const clash = clashOf(el, preset, rules);
      if (clash) { found.set(preset.id, { ...clash, removable: !placeOf(el, trigger, preset).within && clash.names.length > 0 && clash.names.every(name => name.includes(':') && el.classList.contains(name)) }); break; }
      if (spills(el, preset)) { found.set(preset.id, { level: 'spills', names: [], removable: false }); break; }
    }
    putBack();
    return found;
  }
  function messageOf(preset, { level, names }) {
    if (level === 'spills') return '動いている間、端からはみ出してスクロールバーが出ます';
    const who = names.join('、') || 'このページのCSS';
    if (level === 'covered') return `上に重なった${names[0]}があり、カーソルが届きません`;
    if (level === 'double') return `${who}と合わせて、線が2本になります`;
    return level === 'blocked' ? `${who}が優先され、適用しても変わりません` : `${who}の動きは止まります`;
  }
  const sides = new WeakMap();
  function sideWhenOpen(el) {
    if (!sides.has(el)) { sides.set(el, sideOf(el, lookOf(el, 'open').rect)); }
    return sides.get(el);
  }
  function stage(id) {
    stop(); staged = id;
    const now = current ?? 'none';
    const chosen = [...gallery.querySelectorAll('.koodori-option')].find(option => option.dataset.option === id);
    for (const option of gallery.querySelectorAll('.koodori-option')) {
      option.setAttribute('aria-checked', String(option === chosen));
      option.tabIndex = option === (chosen ?? gallery.firstElementChild) ? 0 : -1;
    }
    const preset = getPreset(id);
    code.textContent = preset ? classesFor(preset, { side: preset.side ? sideWhenOpen(targetsOf(preset)[0]) : undefined }).map(name => withinClass(placeOf(targetsOf(preset)[0], trigger, preset).within, name)).join(' ') : '';
    codeRow.hidden = !preset;
    // Read before the trial is put on again, because a trial adds the same classes.
    reach = affected(preset);
    const clash = preset && id !== now ? clashes.get(id) : null, about = clash ? null : (id !== now && elsewhere(preset)) || around();
    note.hidden = !clash && !about;
    if (about) { noteText.textContent = about; note.dataset.level = 'info'; swapButton.hidden = true; }
    if (clash) { noteText.textContent = messageOf(preset, clash); note.dataset.level = clash.level; swapButton.hidden = !clash.removable; swapButton.disabled = busy; }
    const count = reach.length;
    setLabel(applyButton, `${count > 1 ? `${count}件` : ''}${count > 1 ? (id === 'none' ? 'から外す' : 'に適用') : id === 'none' && now !== 'none' ? '外す' : '適用'}`);
    applyButton.disabled = busy || !id || id === now;
    wear(); draw();
  }
  /** Something around or inside that arrives by itself. Both would play. */
  function around() {
    if (!['reveal', 'scroll', 'add'].includes(trigger) || !selection.length) return null;
    const arrival = el => presets.find(preset => ['reveal', 'scroll', 'add'].includes(preset.trigger) && el.classList.contains(motionClass(preset.id)));
    for (let el = selection[0].parentElement; el && el !== document.body; el = el.parentElement) if (arrival(el)) return `親の${el.localName}に「${arrival(el).label}」が付いています`;
    const inner = new Set(selection.flatMap(el => [...el.querySelectorAll('[class*="anim-"]')].filter(child => !inStudio(child) && arrival(child))));
    return inner.size ? `中の${inner.size}件にも動きが付いています` : null;
  }
  /** Every element on the page that this edit will change, because one piece of JSX can be drawn many times. */
  function affected(preset) {
    const groups = renderedSources();
    return [...new Set(placesFor(preset).flatMap(({ el, within }) => (groups.get(sourceOf(el).id) ?? [el]).flatMap(box => movedBy({ el: box, within }))))];
  }
  /** A component that takes no className is changed in its own file, which reaches places the user did not choose. */
  function elsewhere(preset) {
    const chosen = new Set((preset ? targetsOf(preset) : moving(trigger)).map(surroundings));
    const others = reach.filter(el => !chosen.has(surroundings(el))), unseen = others.filter(el => !isRendered(el)).length;
    if (!others.length) return null;
    return `${preset ? '共通部品の中に書くので、' : '共通部品の中に書いてあるので、'}ほかの場所の${others.length}件${preset ? 'にも付きます' : 'からも外れます'}${unseen ? `（${unseen === others.length ? '' : `${unseen}件は`}今は見えていません）` : ''}`;
  }
  const farApart = elements => { const boxes = elements.map(el => el.getBoundingClientRect()); return Math.max(...boxes.map(b => b.top)) - Math.min(...boxes.map(b => b.top)) > innerHeight * .8; };
  /** How late each element starts, exactly as it will be written. Undefined where no order can be given. */
  function delaysOf(elements, preset) {
    if (preset.trigger !== 'reveal' || elements.length < 2) return undefined;
    const ids = [...new Set(elements.map(el => sourceOf(el).id))];
    // Sections come into view one by one. Those further down would only be late.
    if (ids.length > 1 && farApart(elements)) return undefined;
    if (ids.length > 1) return elements.map(el => { const at = ids.indexOf(sourceOf(el).id); return reverse ? ids.length - 1 - at : at; });
    if (!listOf(elements)) return undefined;
    return elements.map((_, i) => reverse ? elements.length - 1 - i : i);
  }
  /** The list that draws all of these elements from one piece of JSX. */
  function listOf(elements) {
    const groups = renderedSources(), { id } = sourceOf(elements[0]), parent = elements[0].parentElement;
    const parentId = parent?.getAttribute('data-motion-id'), siblings = parent ? [...parent.children] : [];
    if (!parentId || groups.get(parentId)?.length !== 1 || siblings.length !== groups.get(id)?.length) return null;
    return siblings.every(el => sourceOf(el).id === id) ? { parent, parentId, siblings } : null;
  }
  /** Where the class is written, for a motion or for taking the motion of this trigger off. */
  const placesFor = preset => {
    const written = preset ? targetsOf(preset).map(el => placeOf(el, trigger, preset))
      : [...owners(trigger).map(el => ({ el, within: '' })), ...moving(trigger).map(el => placeOf(el, trigger)).filter(({ el, within }) => within && [...el.classList].some(name => isWritten(name, within)))];
    return written.filter((place, i) => written.findIndex(({ el, within }) => el === place.el && within === place.within) === i);
  };
  const isWritten = (value, place) => { const { within, name } = readClass(value); return within === place && belongsTo(trigger, name); };
  /** What the motions of this trigger move. */
  const moving = name => [...new Set([...owners(name), ...selection.map(el => destination(el, name) ?? el)])];
  const owners = name => [...new Set(selection.flatMap(el => [destination(el, name), el, frameOf(el, name), groupOf(el, name)]).filter(el => el && [...el.classList].some(cls => cls.startsWith(`anim-${name}-`))))];

  /* ---- trying a motion on the page ---- */
  /** Ends what is playing and puts the page's own classes back. */
  function stop() { stopLive?.(); stopLive = null; takeOff?.(); takeOff = null; outlines.removeAttribute('data-quiet'); }
  /** Puts a motion on the chosen elements without writing it. Without a preset, the motion of this trigger is left out. */
  function dress(elements, preset) {
    const delays = preset && delaysOf(elements, preset);
    const names = elements.map((el, i) => preset ? classesFor(preset, { delay: delays?.[i], side: preset.side ? sideWhenOpen(el) : undefined }) : []);
    const boxes = elements.map(el => placeOf(el, trigger)).filter(({ within }) => within);
    const changes = [
      // Motions of the other triggers stay, so the real combination is shown.
      ...elements.map((el, i) => ({ el, names: names[i], leaves: name => belongsTo(trigger, name) || (preset && /^anim-(delay|from)-/.test(name)) })),
      ...boxes.map(({ el, within }) => ({ el, names: [], leaves: name => isWritten(name, within) })),
    ].map(({ el, names, leaves }) => {
      const off = [...el.classList].filter(name => isMotionClass(name) && leaves(name));
      el.classList.remove(...off);
      const on = names.filter(name => !el.classList.contains(name));
      el.classList.add(...on);
      return { el, off, on };
    });
    // Only our own changes are taken back. The page may have changed its classes meanwhile.
    return () => { for (const { el, off, on } of changes) { el.classList.remove(...on); el.classList.add(...off); } };
  }
  /** What is chosen stays on until it is applied or dropped, so it can be tried with the user's own pointer. */
  function wear() {
    if (busy || armed || takeOff || tray.hidden || !staged || staged === (current ?? 'none')) return;
    const preset = getPreset(staged), elements = preset ? targetsOf(preset) : moving(trigger);
    if (elements.length) takeOff = dress(elements, preset);
  }
  function preview(preset) {
    stop();
    if (busy || reducedMotion()) return;
    outlines.dataset.quiet = '';
    const elements = targetsOf(preset);
    const leads = preset.group ? selection.map(el => rowOf(el)?.item).filter(Boolean) : [];
    leads.forEach(item => item.setAttribute('data-anim-lead', ''));
    const undress = dress(elements, preset), end = performLive(elements, preset);
    const timer = setTimeout(rest, (preset.shows ?? lengthOf(elements, preset)) * 2 + 1800);
    stopLive = () => { clearTimeout(timer); end(); leads.forEach(item => item.removeAttribute('data-anim-lead')); undress(); };
  }
  /** After looking at a candidate, the page goes back to the chosen one. */
  function rest() { stop(); wear(); draw(); }

  /* ---- writing ---- */
  async function request(payload) {
    const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    return response.json().catch(() => ({ ok: false, message: `書き込めませんでした（HTTP ${response.status}）` }));
  }
  function setBusy(value) { busy = value; undoButton.disabled = busy || !undoToken; if (busy) { applyButton.disabled = true; swapButton.disabled = true; } }
  function buildRequest(preset) {
    const places = placesFor(preset), elements = places.map(({ el }) => el);
    const sources = elements.map(sourceOf);
    if (!sources.length || sources.some(({ id }) => !id)) throw new Error('この要素はソースのどこにあるか分かりません');
    const ids = [...new Set(sources.map(({ id }) => id))];
    const groups = renderedSources(), several = elements.length > 1 && trigger === 'reveal' && preset && !(ids.length > 1 && farApart(elements));
    const payload = preset ? { action: 'apply', ids: reverse ? [...ids].reverse() : ids, presetId: preset.id } : { action: 'remove', ids, trigger };
    if (preset?.side) payload.side = sideWhenOpen(elements[0]);
    if (several) payload.stagger = true;
    // One piece of JSX draws the whole list, so choosing some of its items means all of them.
    const list = trigger === 'reveal' && ids.length === 1 && groups.get(ids[0]).length > 1;
    const whole = list && listOf(elements);
    if (whole && !preset && whole.parent.matches('.anim-stagger,.anim-stagger-reverse')) payload.staggerGroup = { id: whole.parentId, reverse: false };
    // Copies of one element in different places cannot be told apart in the source, so they move together.
    if (list && several && !whole) delete payload.stagger;
    if (whole && several) {
      const { siblings, parentId } = whole;
      const backwards = siblings.indexOf(elements[0]) > siblings.indexOf(elements.at(-1));
      payload.staggerGroup = { id: parentId, reverse: backwards !== reverse };
    }
    const shared = [...new Set(sources.filter(source => source.shared).map(({ id }) => id))];
    if (shared.length) payload.confirmedShared = shared;
    const hosts = Object.fromEntries(sources.filter(source => source.host).map(({ id, host: value }) => [id, value]));
    if (Object.keys(hosts).length) payload.componentHosts = hosts;
    if (places.some(({ within }) => within)) payload.within = Object.fromEntries(ids.map(id => [id, [...new Set(places.filter((_, i) => sources[i].id === id).map(({ within }) => within))]]));
    return { payload, ids };
  }
  /** Waits for Fast Refresh to bring the edit to the page. The source is already saved, so a late page is not a failure. */
  async function refreshed(check) {
    const end = Date.now() + sourceTimeout;
    let arrived;
    do { await wait(60); recover(); arrived = check(); } while (!arrived && Date.now() < end);
    looks = new Map();
    if (!arrived) status.textContent = 'ソースには書き込みました。画面にはまだ出ていません';
  }
  async function apply({ swap = false } = {}) {
    if (busy || applyButton.disabled) return;
    stop();
    const preset = getPreset(staged), name = trigger;
    status.textContent = '';
    setBusy(true);
    try {
      const { payload, ids } = buildRequest(preset);
      if (swap) payload.replaces = clashes.get(preset.id).names;
      const result = await request(payload);
      if (!result.ok) throw new Error(result.message);
      undoToken = result.token;
      await refreshed(() => ids.every(id => renderedSources().get(id)?.every(el => (payload.within?.[id] ?? ['']).every(within => preset ? el.classList.contains(withinClass(within, motionClass(preset.id))) : ![...el.classList].map(readClass).some(cls => cls.within === within && cls.name.startsWith(`anim-${name}-`))))));
      staged = null;
    } catch (error) { status.textContent = error.message; }
    finally { finish(); }
  }
  const classSignature = () => [...renderedSources().values()].flat().map(el => el.getAttribute('class')).join('|');
  async function undo() {
    if (busy || !undoToken) return;
    stop(); status.textContent = ''; setBusy(true);
    try {
      const before = classSignature(), result = await request({ action: 'undo', token: undoToken });
      if (!result.ok) throw new Error(result.message);
      undoToken = null;
      await refreshed(() => classSignature() !== before);
      staged = null;
    } catch (error) { status.textContent = error.message; }
    finally { finish(); }
  }
  function finish() {
    busy = false;
    const inside = tray.contains(focused(away)) || document.activeElement === document.body;
    if (trigger && !available().includes(trigger)) trigger = firstTrigger();
    renderTray(); show();
    if (inside && !tray.hidden) gallery.querySelector('[aria-checked=true]')?.focus({ preventScroll: true });
  }
  async function copyClass() {
    try { await (away ?? window).navigator.clipboard.writeText(code.textContent); copyButton.dataset.done = ''; setTimeout(() => delete copyButton.dataset.done, 1200); }
    catch { status.textContent = 'コピーできませんでした'; }
  }

  /* ---- events: Studio listens first, and the page does not hear about Studio ---- */
  on(window, 'pointerdown', event => {
    const inside = event.target instanceof Element && inStudio(event.target);
    if (armed || inside) rememberLayers();
    if (drag || event.button !== 0 || (inside && event.target !== shield)) return;
    if (!armed) {
      if (!event.shiftKey || tray.hidden || !found(event)) return;
      rememberLayers();
    }
    event.preventDefault(); event.stopImmediatePropagation();
    const start = { x: event.clientX, y: event.clientY };
    drag = { start, now: start, element: found(event), pointerId: event.pointerId };
  }, { capture: true });
  on(window, 'pointermove', event => {
    if (drag) { if (event.pointerId === drag.pointerId) { drag.now = { x: event.clientX, y: event.clientY }; paintDrag(); } return; }
    if (!armed) return;
    const item = found(event);
    draw(item ? [item.getBoundingClientRect()] : []);
  }, { capture: true });
  // Trying how a link feels must not leave the page.
  on(window, 'click', event => { if (takeOff && trigger === 'press' && event.target instanceof Element && !inStudio(event.target) && selection.some(el => el.contains(event.target)) && event.target.closest('a[href]')) event.preventDefault(); }, { capture: true });
  let swallowClick = false;
  const combine = picked => picked.reduce((items, el) => items.includes(el) ? items.filter(item => item !== el) : [...items, el], selection);
  on(window, 'pointerup', event => {
    if (keepOpen.length) setTimeout(restoreLayers, 0);
    if (!drag || event.pointerId !== drag.pointerId) return;
    event.preventDefault(); event.stopImmediatePropagation();
    const { start, element } = drag, end = { x: event.clientX, y: event.clientY };
    const picked = isDrag(start, end) ? dragged(start, end).map(([el]) => el) : [element].filter(Boolean);
    drag = null; swallowClick = true; setTimeout(() => { swallowClick = false; }, 0);
    if (!picked.length) { disarm(); return; }
    select(event.shiftKey ? combine(picked) : picked);
  }, { capture: true });
  on(window, 'pointercancel', event => { if (drag?.pointerId === event.pointerId) disarm(); }, { capture: true });
  on(window, 'blur', () => { if (drag) disarm(); });
  on(window, 'click', event => {
    // Before Studio's own buttons run, so they find the page as the user sees it.
    if (keepOpen.length) restoreLayers();
    if (!swallowClick || (event.target instanceof Element && inStudio(event.target) && event.target !== shield)) return;
    event.preventDefault(); event.stopImmediatePropagation(); swallowClick = false;
  }, { capture: true });
  for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'focusin', 'focusout', 'keydown']) on(host, type, event => event.stopPropagation());

  const onKey = event => {
    if (event.altKey && event.code === 'KeyM') { event.preventDefault(); if (armed) disarm(); else arm(); return; }
    if (armed && (event.key === 'Enter' || event.key === ' ') && !(event.target instanceof Element && inStudio(event.target))) {
      // The key chooses. It must not also open the link or press the button.
      event.preventDefault(); event.stopImmediatePropagation();
      const item = focusedItem();
      if (!item) return;
      swallowClick = true; setTimeout(() => { swallowClick = false; }, 0);
      select(event.shiftKey ? combine([item]) : [item]);
      return;
    }
    if (event.key === 'Escape' && (armed || !tray.hidden)) {
      event.preventDefault(); event.stopImmediatePropagation();
      if (armed) disarm(); else { close(); dock.focus({ preventScroll: true }); }
      return;
    }
    const at = focused(event.currentTarget), group = at?.closest?.('.koodori-tabs,.koodori-gallery');
    if (!group || !tray.contains(group)) return;
    const items = [...group.querySelectorAll('[role=radio]')], index = items.indexOf(at);
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      const next = items[(index + (event.key === 'ArrowRight' ? 1 : items.length - 1)) % items.length];
      next.focus(); next.click();
    } else if (event.key === 'Enter' && group === gallery) { event.preventDefault(); apply(); }
  };
  on(window, 'keydown', onKey, { capture: true });

  on(window, 'focusin', event => { if (armed && !drag && !(event.target instanceof Element && inStudio(event.target))) outlineFocused(); }, { capture: true });
  on(window, 'scroll', () => { if (drag) paintDrag(); else if (!armed) draw(); }, { capture: true });
  on(window, 'resize', () => { spot.settle(); if (!drag && !armed) draw(); });
  // A message can still make the tray taller. What was in sight above it stays in sight.
  const grown = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
    const { top, height } = tray.getBoundingClientRect(), before = top + height - tall, was = tall;
    tall = height;
    if (!height) return;
    spot.settle();
    if (!was || spot.held() || height <= was || !spot.auto() || tray.hasAttribute('data-top')) return;
    const hidden = selection.some(item => { const { bottom } = (destination(item, trigger) ?? item).getBoundingClientRect(); return bottom <= before && bottom > top; });
    if (hidden) { reveal(); draw(); }
  });
  grown?.observe(tray);
  // An element that is still moving is outlined again where it stops.
  for (const type of ['animationend', 'transitionend']) on(window, type, event => { if (!drag && !armed && selection.length && !(event.target instanceof Element && inStudio(event.target))) draw(); }, { capture: true });
  on(document, 'toggle', event => {
    // A layer that was closed by pressing Studio is about to be opened again.
    if (!(event.target instanceof HTMLElement) || inStudio(event.target) || keepOpen.includes(event.target)) return;
    const el = event.target;
    if (reopenedLayers.delete(el) && event.newState === 'open' && host.contains(document.activeElement)) {
      // Menu toggle handlers can focus a menu item after Studio has finished handling the press.
      const focused = document.activeElement;
      requestAnimationFrame(() => {
        if (host.contains(focused) && el.contains(document.activeElement)) focused.focus({ preventScroll: true });
      });
    }
    if (el.matches('dialog,[popover]')) { modal = topModal(); raise(); }
    if (stopLive || busy) return;
    // The layer whose motion is being tried is closed and opened by hand. It stays chosen.
    if (takeOff && selection.includes(event.target)) { draw(); return; }
    const visible = selection.filter(el => usable(el) && isRendered(el));
    if (visible.length !== selection.length) { stop(); selection = visible; if (visible.length) renderTray(); else trigger = null; }
    if (armed) return;
    show();
  }, { capture: true });
  // React can remove a dialog together with the Studio inside it.
  const home = new MutationObserver(() => { if (!host.isConnected) { modal = topModal(); raise(); recover(); show(); } });
  home.observe(document.body, { childList: true, subtree: true });

  show();
  return () => { away?.close(); stop(); listeners.abort(); home.disconnect(); grown?.disconnect(); resizing?.disconnect(); cancelAnimationFrame(frame); scrollRoom.remove(); host.remove(); };
}
