import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { getPreset } from '../packages/koodori/core/index.js';
import { mountStudio } from '../packages/koodori/studio/index.js';
import { fits, targetFor } from '../packages/koodori/studio/targets.js';

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function install(t, body, { ResizeObserver } = {}) {
  const { window } = new JSDOM(`<body>${body}</body>`, { url: 'http://localhost:4173', pretendToBeVisual: true });
  if (ResizeObserver) window.ResizeObserver = ResizeObserver;
  const names = ['window', 'document', 'HTMLElement', 'HTMLButtonElement', 'Element', 'MutationObserver', 'ResizeObserver', 'AbortController', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame', 'innerWidth', 'innerHeight', 'CSS', 'fetch'];
  const before = Object.fromEntries(names.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
  window.CSS = { escape: value => value };
  window.Element.prototype.animate = () => ({ finished: new Promise(() => {}), cancel() {} });
  window.matchMedia = () => ({ matches: false });
  window.HTMLElement.prototype.getBoundingClientRect = function () {
    const [left, top, width, height] = ['x', 'y', 'width', 'height'].map((key, i) => Number(this.dataset[key] ?? [0, 0, 100, 40][i]));
    return { left, top, width, height, right: left + width, bottom: top + height };
  };
  for (const name of names) {
    const value = name === 'window' ? window : window[name];
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value: typeof value === 'function' && !/^[A-Z]/.test(name) ? value.bind(window) : value });
  }
  const page = {
    window, document: window.document, sent: [],
    $: selector => window.document.querySelector(selector),
    $$: selector => [...window.document.querySelectorAll(selector)],
    option: id => window.document.querySelector(`.koodori-option[data-option="${id}"]`),
    point(el, type, x, y, shiftKey = false) { el.dispatchEvent(new window.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, shiftKey })); },
    pick(el, shiftKey = false) { page.point(el, 'pointerdown', 20, 20, shiftKey); page.point(el, 'pointerup', 20, 20, shiftKey); },
    drag(from, to) { page.point(window.document.body, 'pointerdown', ...from); page.point(window.document.body, 'pointermove', ...to); },
    key(name, options = {}) { (window.document.activeElement ?? window.document.body).dispatchEvent(new window.KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...options })); },
  };
  /** Answers the edit endpoint, and changes the page as Fast Refresh would. */
  page.answer = change => { globalThis.fetch = async (_, { body }) => { page.sent.push(JSON.parse(body)); change?.(); return { json: async () => ({ ok: true, token: 'undo' }) }; }; };
  const unmount = mountStudio({ sourceTimeout: 200 });
  t.after(() => {
    unmount(); window.close();
    for (const name of names) if (before[name]) Object.defineProperty(globalThis, name, before[name]); else delete globalThis[name];
  });
  return page;
}

test('choosing the words in a button offers its motions and writes the chosen one', async t => {
  const page = install(t, '<button data-motion-id="cta" class="px-4" style="display:block"><b>予約へ</b> <svg></svg></button>');
  const button = page.$('[data-motion-id=cta]');
  page.$('.koodori-dock').click();
  page.pick(page.$('b'));
  assert.equal(page.$$('.koodori-outline').length, 1);
  assert.deepEqual(page.$$('.koodori-tab').map(tab => tab.dataset.trigger), ['hover', 'press', 'reveal']);
  assert.ok(page.$$('.koodori-preview-frame').every(frame => frame.textContent.includes('予約へ')));
  assert.equal(page.$$('.koodori-preview-frame [data-motion-id]').length, 0);
  assert.equal(page.$('.koodori-apply').disabled, true);
  page.$('.koodori-tab[data-trigger=press]').click();
  page.answer(() => button.classList.add('anim-press-squish'));
  page.option('press-squish').click();
  assert.equal(page.$('.koodori-code code').textContent, 'anim-press-squish');
  page.$('.koodori-apply').click();
  await wait(100);
  assert.deepEqual(page.sent, [{ action: 'apply', ids: ['cta'], presetId: 'press-squish' }]);
  assert.ok(page.option('press-squish').querySelector('.koodori-applied'));
  assert.equal(page.$('.koodori-apply').disabled, true);
});

test('trying a motion leaves the state and the classes of the page as they were', async t => {
  const page = install(t, '<style>[aria-pressed=true]{color:red}</style><button data-motion-id="save" aria-pressed="false" class="anim-press-pop" style="display:block"><svg></svg></button>');
  const button = page.$('[data-motion-id=save]');
  let clicks = 0; button.addEventListener('click', () => clicks++);
  page.$('.koodori-dock').click(); page.pick(button);
  page.$('.koodori-tab[data-trigger=toggle]').click();
  page.option('toggle-pop').click();
  assert.equal(button.getAttribute('aria-pressed'), 'true');
  assert.ok(button.classList.contains('anim-press-pop') && button.classList.contains('anim-toggle-pop'));
  page.key('Escape');
  await wait(10);
  assert.equal(button.outerHTML, '<button data-motion-id="save" aria-pressed="false" class="anim-press-pop" style="display:block"><svg></svg></button>');
  assert.equal(clicks, 0);
});

test('an applied motion is shown first and can be removed', async t => {
  const page = install(t, '<button data-motion-id="saved" class="anim-press-pop" style="display:block">Saved</button>');
  const button = page.$('[data-motion-id=saved]');
  page.$('.koodori-dock').click(); page.pick(button);
  assert.equal(page.$('.koodori-tab[aria-checked=true]').dataset.trigger, 'press');
  assert.equal(page.option('press-pop').getAttribute('aria-checked'), 'true');
  page.answer(() => button.classList.remove('anim-press-pop'));
  page.option('none').click();
  assert.equal(page.$('.koodori-apply').textContent, '外す');
  page.$('.koodori-apply').click();
  await wait(100);
  assert.deepEqual(page.sent, [{ action: 'remove', ids: ['saved'], trigger: 'press' }]);
  assert.equal(page.$('.koodori-tab[data-applied]'), null);
});

test('a drag chooses whole cards and keeps its direction as the order', async t => {
  const page = install(t, ['a', 'b', 'c'].map((id, i) => `<article data-motion-id="${id}" data-x="${10 + i * 130}" data-y="20" data-height="80"><p data-motion-id="${id}-text" data-x="${15 + i * 130}" data-y="25">${id}</p></article>`).join(''));
  page.$('.koodori-dock').click();
  page.drag([390, 10], [0, 120]);
  await new Promise(resolve => page.window.requestAnimationFrame(resolve));
  assert.equal(page.$('.koodori-marquee').textContent, '3件');
  page.point(page.document.body, 'pointerup', 0, 120);
  const frame = page.option('reveal-rise').querySelector('.koodori-preview-frame');
  assert.deepEqual([...frame.children].map(el => el.textContent), ['c', 'b', 'a']);
  assert.ok(frame.lastElementChild.classList.contains('anim-delay-2'));
  page.answer();
  page.option('reveal-rise').click(); page.$('.koodori-apply').click();
  await wait(5);
  assert.deepEqual(page.sent[0], { action: 'apply', ids: ['c', 'b', 'a'], presetId: 'reveal-rise', stagger: true });
});

test('some items of a repeated list mean the whole list', async t => {
  const page = install(t, `<div data-motion-id="list" data-koodori-stagger-parent="">${[0, 1, 2, 3].map(i => `<article data-motion-id="card" data-x="${i * 120}" data-height="80">${i}</article>`).join('')}</div>`);
  page.$('.koodori-dock').click();
  page.pick(page.$$('article')[0]);
  page.pick(page.$$('article')[1], true);
  page.answer();
  page.option('reveal-rise').click();
  assert.equal(page.$('.koodori-apply').textContent, '4件に適用');
  page.$('.koodori-apply').click();
  await wait(5);
  assert.deepEqual(page.sent[0].staggerGroup, { id: 'list', reverse: false });
});

test('a tab hands its motion to the row, a summary to its details, and a button to its menu', t => {
  const page = install(t, `<style>[aria-selected=true]{background-color:red}</style>
    <div role="tablist" data-motion-id="row"><button role="tab" aria-selected="true" data-motion-id="one">A</button><button role="tab" aria-selected="false" data-motion-id="two">B</button></div>
    <details data-motion-id="faq"><summary data-motion-id="question">Q</summary><p>A</p></details>
    <button data-motion-id="opener" aria-controls="menu">M</button><div id="menu" role="menu" data-motion-id="menu" data-x="300">m</div>`);
  const first = id => { page.$('.koodori-dock').click(); page.pick(page.$(`[data-motion-id=${id}]`)); const trigger = page.$('.koodori-tab[aria-checked=true]').dataset.trigger; const option = page.$$('.koodori-option').at(-1); option.click(); return trigger; };
  assert.equal(first('two'), 'select');
  assert.ok([...page.$('[data-motion-id=row]').classList].some(name => name.startsWith('anim-select-')));
  page.key('Escape');
  assert.equal(first('question'), 'expand');
  assert.ok([...page.$('[data-motion-id=faq]').classList].some(name => name.startsWith('anim-expand-')));
  page.key('Escape');
  assert.equal(first('opener'), 'open');
  assert.ok([...page.$('[data-motion-id=menu]').classList].some(name => name.startsWith('anim-open-')));
  page.key('Escape');
  assert.equal(page.document.body.querySelector('[class*=anim-]'), null);
});

test('the fold outline follows details as its height changes during a trial', t => {
  const observed = new Map();
  class ResizeObserver {
    constructor(notify) { this.notify = notify; }
    observe(el) { observed.set(el, this); }
    disconnect() { for (const [el, observer] of observed) if (observer === this) observed.delete(el); }
  }
  const page = install(t, '<details data-motion-id="faq"><summary>Question</summary><p>Answer</p></details>', { ResizeObserver });
  const details = page.$('details'), outlineHeight = () => page.$('.koodori-outline').style.height;
  page.$('.koodori-dock').click(); page.pick(page.$('summary'));
  page.option('expand-drop').click();
  assert.equal(outlineHeight(), '40px');
  const resize = height => {
    details.dataset.height = height;
    observed.get(details).notify();
    assert.equal(outlineHeight(), `${height}px`);
  };
  details.open = true;
  resize(75);
  resize(120);
  details.open = false;
  resize(65);
  resize(40);
  page.key('Escape');
  assert.equal(observed.has(details), false);
  assert.equal(details.className, '');
});

test('a checkbox is chosen with its label, and a drag takes each question as one', async t => {
  const page = install(t, `<label data-motion-id="free" data-y="5" style="display:block"><input type="checkbox" data-motion-id="box"> 無料のみ</label>
    <details><summary data-motion-id="closed" data-y="60">閉</summary><p data-motion-id="hidden" data-y="60">見えない</p></details>
    <details open><summary data-motion-id="open" data-y="110">開</summary><p data-motion-id="answer" data-y="160">見える</p></details>`);
  page.$('.koodori-dock').click(); page.pick(page.$('[data-motion-id=box]'));
  assert.equal(page.$('.koodori-path strong').textContent, '無料のみ');
  page.key('Escape');
  page.$('.koodori-dock').click(); page.drag([0, 0], [300, 230]); page.point(page.document.body, 'pointerup', 300, 230);
  // Each question is one unit: its details element.
  assert.equal(page.$('.koodori-path strong').textContent, '3件');
  assert.ok(page.option('reveal-rise'));
});

test('the keyboard starts, compares, applies and leaves', async t => {
  const page = install(t, '<article data-motion-id="card"><a href="#" data-motion-id="link" style="display:block">Link</a></article>');
  page.key('µ', { altKey: true, code: 'KeyM' });
  assert.equal(page.$('.koodori-shield').hidden, false);
  page.key('Escape');
  assert.equal(page.$('.koodori-shield').hidden, true);
  page.key('m', { altKey: true, code: 'KeyM' });
  page.pick(page.$('[data-motion-id=link]'));
  page.answer();
  page.key('ArrowRight');
  assert.equal(page.document.activeElement.dataset.option, 'hover-lift');
  page.key('Enter');
  await wait(5);
  assert.equal(page.sent[0].presetId, 'hover-lift');
  await wait(300);
  page.$$('.koodori-crumb').find(crumb => crumb.textContent === 'article').click();
  assert.equal(page.$('.koodori-crumb[aria-current]').textContent, 'article');
  // The link it came from stays in the path, so it can be chosen again.
  page.$$('.koodori-crumb').find(crumb => crumb.textContent === 'a').click();
  assert.equal(page.$('.koodori-crumb[aria-current]').textContent, 'a');
  page.key('Escape');
  assert.equal(page.$('.koodori-tray').hidden, true);
  assert.equal(page.$$('.koodori-outline').length, 0);
});

test('the page does not hear about presses on Studio', t => {
  const page = install(t, '<button data-motion-id="a" style="display:block">A</button>');
  let heard = 0;
  for (const type of ['pointerdown', 'click', 'focusin']) page.document.addEventListener(type, () => heard++);
  page.$('.koodori-dock').click(); page.pick(page.$('[data-motion-id=a]'));
  page.option('hover-lift').focus(); page.option('hover-lift').click();
  assert.equal(heard, 0);
});

test('a spring is offered only where something moves', t => {
  const page = install(t, `<style>[aria-pressed=true]{color:red}[aria-checked=true] i{left:18px}</style>
    <button data-motion-id="color" aria-pressed="false" style="display:block">A</button><button data-motion-id="knob" role="switch" aria-checked="false" style="display:block"><i></i></button>`);
  const options = id => { page.$('.koodori-dock').click(); page.pick(page.$(`[data-motion-id=${id}]`)); const ids = page.$$('.koodori-option').map(option => option.dataset.option); page.key('Escape'); return ids; };
  assert.deepEqual(options('color').filter(id => /smooth|spring/.test(id)), ['toggle-smooth']);
  assert.deepEqual(options('knob').filter(id => /smooth|spring/.test(id)), ['toggle-smooth', 'toggle-spring']);
});

test('the copies of a group start in the order that will be written', async t => {
  const page = install(t, `<h2 data-motion-id="title" data-x="0" data-width="60">見出し</h2>${[0, 1, 2].map(i => `<details data-motion-id="question" data-x="0" data-y="${60 + i * 60}" data-width="60"><summary>質問${i}</summary></details>`).join('')}`);
  page.$('.koodori-dock').click(); page.drag([0, 0], [200, 240]); page.point(page.document.body, 'pointerup', 200, 240);
  const copies = [...page.option('reveal-blur').querySelector('.koodori-preview-frame').children];
  assert.deepEqual(copies.map(copy => copy.className.match(/anim-delay-\d/)[0]), ['anim-delay-0', 'anim-delay-1', 'anim-delay-1', 'anim-delay-1']);
});

test('copies in different places move together instead of being refused', async t => {
  const page = install(t, [0, 1].map(i => `<div><p data-motion-id="venue" data-x="${i * 200}" style="display:block">会場${i}</p></div>`).join(''));
  page.$('.koodori-dock').click(); page.pick(page.$$('p')[0]); page.pick(page.$$('p')[1], true);
  page.answer();
  page.option('reveal-rise').click(); page.$('.koodori-apply').click();
  await wait(300);
  assert.deepEqual(page.sent[0], { action: 'apply', ids: ['venue'], presetId: 'reveal-rise' });
});

test('an icon motion needs an icon that can be seen', t => {
  const page = install(t, `<button data-motion-id="busy" style="display:block">予約する<span style="visibility:hidden"><svg></svg></span></button><button data-motion-id="next" style="display:block">進む<svg></svg></button>`);
  page.window.Element.prototype.checkVisibility = function () { return getComputedStyle(this).visibility !== 'hidden'; };
  const has = id => { page.$('.koodori-dock').click(); page.pick(page.$(`[data-motion-id=${id}]`)); const found = Boolean(page.option('hover-icon')); page.key('Escape'); return found; };
  assert.equal(has('busy'), false);
  assert.equal(has('next'), true);
});

test('while choosing, Enter takes the focused element and the page does not act on it', async t => {
  const page = install(t, '<a href="#" data-motion-id="link" style="display:block">Link</a><button data-motion-id="save" aria-pressed="false" style="display:block">保存</button>');
  let acted = 0;
  page.document.addEventListener('click', () => acted++);
  page.document.addEventListener('keydown', event => { if (['Enter', ' '].includes(event.key)) acted++; });
  for (const [id, key] of [['link', 'Enter'], ['save', ' ']]) {
    const el = page.$(`[data-motion-id=${id}]`);
    el.focus();
    page.key('m', { altKey: true, code: 'KeyM' });
    assert.equal(page.$$('.koodori-outline').length, 1);
    page.key(key);
    assert.equal(page.$('.koodori-shield').hidden, true);
    assert.equal(page.$('.koodori-path strong').textContent, el.textContent);
    el.click();
    await wait(5);
    page.key('Escape');
  }
  assert.equal(acted, 0);
});

test('reopening a menu after picking keeps arrow keys on the Studio candidates', async t => {
  const page = install(t, '<div popover="auto" role="menu"><button data-motion-id="item" role="menuitemradio" style="display:block">Earlier</button></div>');
  const menu = page.$('[role=menu]'), item = page.$('[role=menuitemradio]');
  // Simulate the browser dismissing the popover and the menu focusing its item on reopen.
  let open = true;
  const matches = menu.matches.bind(menu);
  menu.matches = selector => selector === ':popover-open' ? open : matches(selector);
  menu.showPopover = () => { open = true; };
  menu.addEventListener('toggle', () => item.focus());
  item.focus();
  page.$('.koodori-dock').click();
  page.pick(item);
  open = false;
  page.point(page.document.body, 'click', 20, 20);
  assert.equal(open, true);
  menu.dispatchEvent(Object.assign(new page.window.Event('toggle'), { newState: 'open' }));
  await new Promise(resolve => page.window.requestAnimationFrame(resolve));

  assert.equal(page.document.activeElement, page.option('none'));
  page.key('ArrowRight');
  assert.equal(page.document.activeElement, page.option('hover-lift'));
  page.key('ArrowLeft');
  assert.equal(page.document.activeElement, page.option('none'));
  assert.equal(open, true);
});

test('a chosen motion stays on to be tried by hand, and leaves with the choice', async t => {
  const page = install(t, '<button data-motion-id="a" class="anim-hover-lift" style="display:block">A</button><button data-motion-id="b" data-x="200" style="display:block">B</button>');
  const button = page.$('[data-motion-id=a]');
  page.$('.koodori-dock').click(); page.pick(button);
  page.option('hover-grow').click();
  page.option('hover-grow').dispatchEvent(new page.window.Event('pointerleave'));
  assert.equal(button.className, 'anim-hover-grow');
  assert.equal(page.$('.koodori-try').textContent, 'ホバーで試せます');
  assert.ok(page.option('hover-lift').querySelector('.koodori-applied'));
  page.option('none').click();
  assert.equal(button.className, '');
  page.$('.koodori-tab[data-trigger=press]').click();
  assert.equal(button.className, 'anim-hover-lift');
  page.option('press-squish').click();
  page.key('Escape');
  assert.equal(button.className, 'anim-hover-lift');
});

test('a layer that is tried goes first and comes back, so it ends open', async t => {
  const page = install(t, '<div role="dialog" data-motion-id="d" style="display:block"><p>text</p></div>');
  const layer = page.$('[data-motion-id=d]');
  page.$('.koodori-dock').click(); page.pick(layer);
  page.option('open-fade').click();
  assert.equal(layer.getAttribute('data-anim-preview'), 'close');
  await wait(320);
  assert.equal(layer.getAttribute('data-anim-preview'), 'open');
  await wait(260);
  assert.equal(layer.getAttribute('data-anim-preview'), null);
});

test('a motion tied to scrolling is offered only where the element moves with it', t => {
  const page = install(t, '<div id="box" style="overflow-y:auto"><p data-motion-id="p" data-y="300" style="display:block">text</p></div>');
  const box = page.$('#box'), text = page.$('p'), rise = getPreset('scroll-rise');
  const size = (el, scrollHeight, clientHeight) => { for (const [name, value] of Object.entries({ scrollHeight, clientHeight })) Object.defineProperty(el, name, { configurable: true, value }); };
  size(box, 200, 200); assert.equal(fits(text, rise), false);
  size(box, 500, 200); assert.equal(fits(text, rise), true);
  text.dataset.y = '20'; assert.equal(fits(text, rise), false);
  text.dataset.y = '300'; box.style.overflowY = 'hidden'; assert.equal(fits(text, rise), false);
});

test('the frame of a picture is found with Studio inside the same dialog, and is never the dialog', t => {
  const page = install(t, '<dialog open data-motion-id="d"><div data-motion-id="frame" data-koodori-stagger-parent><img data-motion-id="img"></div><div data-koodori-studio><img></div></dialog>');
  const zoom = getPreset('hover-zoom');
  assert.equal(targetFor(page.$('[data-motion-id=img]'), zoom).dataset.motionId, 'frame');
  page.$('[data-motion-id=frame]').removeAttribute('data-motion-id');
  assert.equal(targetFor(page.$('[data-motion-id=img]'), zoom), null);
});

test('several things can be taken as the block around them, and one as the whole row', async t => {
  const page = install(t, `<main data-motion-id="main" data-koodori-stagger-parent data-width="900" data-height="900">${['a', 'b'].map((id, i) => `<section data-motion-id="${id}" data-koodori-stagger-parent data-y="${i * 200}" data-width="400" data-height="100"><h2 data-motion-id="${id}-title" data-y="${i * 200 + 5}" data-width="380">T</h2><p data-motion-id="${id}-text" data-y="${i * 200 + 55}" data-width="380">x</p></section>`).join('')}</main>`);
  const choices = () => page.$$('.koodori-choice').map(choice => choice.textContent + (choice.getAttribute('aria-checked') === 'true' ? '*' : ''));
  page.$('.koodori-dock').click(); page.drag([1, 1], [390, 90]);
  page.point(page.document.body, 'pointerup', 390, 90);
  assert.deepEqual([page.$('.koodori-path').textContent, choices()], ['2件', ['それぞれ*', 'まとめて1つ']]);
  page.option('reveal-fade').click();
  page.$$('.koodori-choice')[1].click();
  assert.deepEqual([page.$('.koodori-crumb[aria-current]').textContent, page.option('reveal-fade').getAttribute('aria-checked')], ['section', 'true']);
  assert.equal(page.$$('.koodori-crumb').length, 1);
  page.key('Escape');

  page.$('.koodori-dock').click(); page.pick(page.$('[data-motion-id=a-title]'));
  page.$('.koodori-crumb').click();
  assert.deepEqual(choices(), ['これだけ*', '並び2件']);
  page.option('reveal-fade').click();
  page.$$('.koodori-choice')[1].click();
  page.answer();
  page.$('.koodori-apply').click();
  await wait(300);
  assert.deepEqual(page.sent[0].ids, ['a', 'b']);
});

test('a child says that its parent already arrives with a motion', t => {
  const page = install(t, '<section data-motion-id="s" data-koodori-stagger-parent class="anim-reveal-fade"><p data-motion-id="p" style="display:block">x</p></section>');
  page.$('.koodori-dock').click(); page.pick(page.$('p'));
  assert.equal(page.$('.koodori-note').hidden, false);
  assert.match(page.$('.koodori-note').textContent, /親のsectionに「フェード」/);
  assert.ok(page.$('.koodori-crumb[data-applied]'));
});

test('a switch without a box moves only its drawn part', t => {
  const html = style => `<button role="switch" aria-checked="false" data-motion-id="s" style="display:block;${style}"><span data-motion-id="part" data-koodori-control-part style="display:block"></span>無料のみ</button>`;
  const page = install(t, html(''));
  const lift = getPreset('hover-lift');
  assert.equal(targetFor(page.$('button'), lift).dataset.motionId, 'part');
  assert.equal(fits(page.$('button'), lift), true);
  assert.equal(fits(page.$('button'), getPreset('hover-underline')), false);
  page.$('button').style.background = 'red';
  assert.equal(targetFor(page.$('button'), lift).dataset.motionId, 's');
});

test('taking a trial off keeps what the page added meanwhile, and a late page is told apart from a failure', async t => {
  const page = install(t, '<button data-motion-id="a" style="display:block">A</button>');
  const button = page.$('[data-motion-id=a]');
  page.$('.koodori-dock').click(); page.pick(button);
  page.option('hover-grow').click();
  page.option('hover-grow').dispatchEvent(new page.window.Event('pointerleave'));
  button.classList.add('anim-press-squish');
  page.option('none').click();
  assert.equal(button.className, 'anim-press-squish');
  page.option('hover-lift').click();
  page.answer();
  page.$('.koodori-apply').click();
  await wait(400);
  assert.match(page.$('.koodori-status').textContent, /ソースには書き込みました/);
});

const toggle = (name, use, x = 0, cls = '') => `<button role="switch" aria-checked="false" data-motion-id="${use}" data-koodori-component-host="host" data-koodori-forwards-class class="${cls}" data-x="${x}" style="display:block"><span data-motion-id="part" data-koodori-control-part data-koodori-inside="one" data-x="${x}" style="display:block"></span>${name}</button>`;

test('a hover on a switch stays with the one that was chosen', async t => {
  const page = install(t, `<div data-motion-id="bar">${toggle('無料のみ', 'free')}</div><section data-motion-id="notices">${toggle('空き', 'news', 300)}${toggle('新着', 'news', 600)}</section>`);
  const [free, first] = page.$$('button[role=switch]');
  page.$('.koodori-dock').click(); page.pick(free);
  page.$('.koodori-tab[data-trigger=hover]').click();
  page.option('hover-grow').click();
  assert.equal(page.$('.koodori-apply').textContent, '適用');
  assert.equal(page.$('.koodori-code code').textContent, '*:first:anim-hover-grow');
  assert.ok(free.firstElementChild.classList.contains('anim-hover-grow'));
  assert.equal(first.firstElementChild.className, '');
  page.answer(() => free.classList.add('*:first:anim-hover-grow'));
  page.$('.koodori-apply').click();
  await wait(150);
  assert.deepEqual([page.sent[0].ids, page.sent[0].within, page.sent[0].componentHosts], [['free'], { free: ['first'] }, { free: 'host' }]);
  assert.equal(page.$('.koodori-status').textContent, '');
  assert.ok(page.option('hover-grow').querySelector('.koodori-applied'));

  // Trying another one leaves the written one out, and puts it back.
  page.option('hover-lift').click();
  assert.equal(free.classList.contains('*:first:anim-hover-grow'), false);
  page.option('none').click();
  assert.equal(page.$('.koodori-apply').textContent, '外す');
  assert.equal(free.firstElementChild.className, '');
  page.answer(() => free.classList.remove('*:first:anim-hover-grow'));
  page.$('.koodori-apply').click();
  await wait(150);
  assert.deepEqual([page.sent[1].action, page.sent[1].ids, page.sent[1].within], ['remove', ['free'], { free: ['first'] }]);
  assert.equal(page.$('.koodori-status').textContent, '');
});

test('switches from one piece of JSX still move together', t => {
  const page = install(t, `${toggle('無料のみ', 'free')}<section data-motion-id="notices">${toggle('空き', 'news', 300)}${toggle('新着', 'news', 600)}</section>`);
  page.$('.koodori-dock').click(); page.pick(page.$$('button[role=switch]')[1]);
  page.$('.koodori-tab[data-trigger=hover]').click(); page.option('hover-grow').click();
  assert.equal(page.$('.koodori-apply').textContent, '2件に適用');
  page.$('.koodori-apply').dispatchEvent(new page.window.Event('pointerenter'));
  assert.equal(page.$$('.koodori-outline').length, 2);
});

test('what cannot be written where it is used says where else it goes', t => {
  const tip = (use, extra = '') => `<div data-motion-id="${use}" ${extra}><button data-motion-id="same" data-koodori-component-host="same" class="anim-reveal-fade" style="display:block">閉じる</button></div>`;
  const page = install(t, `${tip('a')}${tip('b')}${tip('c', 'hidden')}`);
  page.$('.koodori-dock').click(); page.pick(page.$('button[data-motion-id=same]'));
  page.$('.koodori-tab[data-trigger=reveal]').click(); page.option('none').click();
  assert.equal(page.$('.koodori-apply').textContent, '3件から外す');
  assert.match(page.$('.koodori-note').textContent, /^共通部品の中に書いてあるので、ほかの場所の2件からも外れます（1件は今は見えていません）/);
});

test('the handle moves the tray, pins it to an edge and puts it back', t => {
  const page = install(t, '<button data-motion-id="a" style="display:block">A</button>');
  page.$('.koodori-dock').click(); page.pick(page.$('[data-motion-id=a]'));
  const tray = page.$('.koodori-tray'), grip = page.$('.koodori-grip'), saved = () => page.window.localStorage.getItem('koodori-tray');
  const chosen = page.document.activeElement;
  // Every box is 100 × 40 at the top left here, so the middle of the handle is at 50. A floating tray is made 760 wide.
  const move = (x, y) => { page.point(grip, 'pointerdown', 50, 0); page.point(grip, 'pointermove', x, y); page.point(grip, 'pointerup', x, y); };
  move(52, 1);
  assert.equal(tray.hasAttribute('data-free'), false);
  move(400, 300);
  assert.deepEqual([tray.style.left, tray.style.top, saved()], ['20px', '300px', '{"x":20,"y":300}']);
  assert.equal(page.document.activeElement, chosen);
  move(5000, 700);
  assert.equal(tray.style.left, `${page.window.innerWidth - 112}px`);
  move(400, 0);
  assert.deepEqual([tray.hasAttribute('data-top'), tray.hasAttribute('data-free'), tray.style.left, saved()], [true, false, '', '"top"']);
  move(400, 760);
  assert.deepEqual([tray.hasAttribute('data-top'), tray.hasAttribute('data-free'), saved()], [false, false, null]);
  move(400, 300);
  grip.dispatchEvent(new page.window.MouseEvent('dblclick', { bubbles: true }));
  assert.deepEqual([tray.hasAttribute('data-free'), saved()], [false, null]);
  grip.focus(); page.key('ArrowDown');
  assert.equal(tray.style.top, '24px');
  grip.click();
  assert.equal(tray.hasAttribute('data-free'), false);
});

test('a narrow page has only the top and the bottom for the tray', t => {
  const page = install(t, '<button data-motion-id="a" style="display:block">A</button>');
  globalThis.innerWidth = 390;
  page.$('.koodori-dock').click(); page.pick(page.$('[data-motion-id=a]'));
  const tray = page.$('.koodori-tray'), grip = page.$('.koodori-grip');
  const move = y => { page.point(grip, 'pointerdown', 50, 0); page.point(grip, 'pointermove', 50, y); page.point(grip, 'pointerup', 50, y); };
  move(100);
  assert.deepEqual([tray.hasAttribute('data-top'), tray.hasAttribute('data-free')], [true, false]);
  move(700);
  assert.deepEqual([tray.hasAttribute('data-top'), tray.hasAttribute('data-free')], [false, false]);
});

test('the corner shrinks the candidates to their names, and they still work', async t => {
  const page = install(t, '<button data-motion-id="a" style="display:block">A</button>');
  const heights = { 'koodori-gallery': 129, 'koodori-option': 123 };
  Object.defineProperty(page.window.HTMLElement.prototype, 'offsetHeight', { get() { return heights[this.classList[0]] ?? 0; } });
  page.$('.koodori-dock').click(); page.pick(page.$('[data-motion-id=a]'));
  const tray = page.$('.koodori-tray'), corner = page.$('.koodori-corner'), saved = () => page.window.localStorage.getItem('koodori-tray-size');
  const pull = y => { page.point(corner, 'pointerdown', 0, 0); page.point(corner, 'pointermove', 0, y); page.point(corner, 'pointerup', 0, y); };
  // At the bottom of the page, the corner is on top: pulling it down makes the tray smaller.
  pull(30);
  assert.deepEqual([tray.hasAttribute('data-compact'), saved()], [false, '{"list":123}']);
  pull(100);
  assert.deepEqual([tray.hasAttribute('data-compact'), saved()], [true, '{"list":0}']);
  page.answer();
  page.option('hover-lift').click(); page.$('.koodori-apply').click();
  await wait(300);
  assert.equal(page.sent[0].presetId, 'hover-lift');
  pull(-200);
  assert.deepEqual([tray.hasAttribute('data-compact'), tray.hasAttribute('data-wrap')], [false, true]);
  corner.click();
  assert.deepEqual([tray.hasAttribute('data-sized'), saved()], [false, null]);
});

test('the tray goes to a window of its own and comes back with what was chosen', async t => {
  const page = install(t, '<button data-motion-id="a" style="display:block">A</button>');
  const { window: view } = new JSDOM('<body></body>', { url: 'http://localhost:4173', pretendToBeVisual: true });
  view.close = () => view.dispatchEvent(new view.Event('pagehide'));
  page.window.open = () => view;
  page.$('.koodori-dock').click(); page.pick(page.$('[data-motion-id=a]'));
  page.option('hover-grow').click();
  const out = page.$('.koodori-out');
  out.click();
  await wait(5);
  const inside = selector => view.document.querySelector(selector);
  assert.equal(page.$('.koodori-tray'), null);
  assert.equal(inside('.koodori-option[aria-checked=true]').dataset.option, 'hover-grow');
  // A key works in either window, but not while the user is somewhere in the page.
  inside('.koodori-option[aria-checked=true]').focus();
  page.key('ArrowRight');
  assert.equal(inside('.koodori-option[aria-checked=true]').dataset.option, 'hover-nudge');
  page.$('[data-motion-id=a]').focus(); page.key('ArrowRight');
  assert.equal(inside('.koodori-option[aria-checked=true]').dataset.option, 'hover-nudge');
  out.click();
  assert.equal(page.$('.koodori-option[aria-checked=true]').dataset.option, 'hover-nudge');
  assert.equal(out.getAttribute('aria-label'), '別ウィンドウに出す');
});

test('a browser that refuses the window leaves the tray in the page', async t => {
  const page = install(t, '<button data-motion-id="a" style="display:block">A</button>');
  page.window.open = () => null;
  page.$('.koodori-dock').click(); page.pick(page.$('[data-motion-id=a]'));
  page.$('.koodori-out').click();
  await wait(5);
  assert.equal(page.$('.koodori-status').textContent, '別ウィンドウを開けませんでした');
});
