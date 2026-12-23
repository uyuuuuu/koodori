import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { setupMotion } from '../packages/koodori/core/index.js';

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
function page(t, html) {
  const { window } = new JSDOM(`<!doctype html><body>${html}</body>`, { pretendToBeVisual: true });
  const observers = [];
  class Observer { constructor(call) { this.call = call; this.seen = new Set(); observers.push(this); } observe(el) { this.seen.add(el); } unobserve(el) { this.seen.delete(el); } disconnect() { this.seen.clear(); } }
  const before = {};
  for (const [name, value] of Object.entries({ window, document: window.document, AbortController: window.AbortController, Element: window.Element, HTMLInputElement: window.HTMLInputElement, MutationObserver: window.MutationObserver, getComputedStyle: window.getComputedStyle.bind(window), IntersectionObserver: Observer, matchMedia: () => ({ matches: false }), requestAnimationFrame: window.requestAnimationFrame.bind(window), cancelAnimationFrame: window.cancelAnimationFrame.bind(window) })) { before[name] = globalThis[name]; globalThis[name] = value; }
  t.after(() => Object.assign(globalThis, before));
  return { window, observers, $: selector => window.document.querySelector(selector) };
}

test('a mark stays as long as the duration, in seconds or milliseconds', async t => {
  const { $ } = page(t, '<button id="s" class="anim-press-pop" style="--tw-duration:.3s"></button><button id="ms" class="anim-press-pop" style="--anim-duration:30ms"></button>');
  const stop = setupMotion();
  $('#s').click(); $('#ms').click();
  await wait(150);
  assert.equal($('#s').getAttribute('data-anim-run'), 'press');
  assert.equal($('#ms').hasAttribute('data-anim-run'), false);
  await wait(260);
  assert.equal($('#s').hasAttribute('data-anim-run'), false);
  stop();
});

test('setting up again keeps watching what has already arrived, without playing it again', t => {
  const { $, observers } = page(t, '<p class="anim-reveal-rise"></p>');
  setupMotion()();
  $('p').setAttribute('data-anim-seen', 'done');
  const stop = setupMotion();
  assert.equal($('p').getAttribute('data-anim-seen'), 'done');
  assert.ok(observers.slice(-2).every(observer => observer.seen.has($('p'))));
  // Gone below the window: ready to play once more.
  observers.at(-1).call([{ isIntersecting: false, target: $('p'), boundingClientRect: { top: 900 }, rootBounds: { bottom: 800 } }]);
  assert.equal($('p').getAttribute('data-anim-seen'), 'wait');
  stop();
});

test('only what joins a list already on the page plays the added motion, one after another', async t => {
  const { window, $ } = page(t, '<ul><li class="anim-add-rise">1</li></ul>');
  const stop = setupMotion();
  assert.equal($('li').hasAttribute('data-anim-run'), false);
  $('ul').insertAdjacentHTML('beforeend', '<li class="anim-add-rise">2</li><li class="anim-add-rise">3</li>');
  window.document.body.insertAdjacentHTML('beforeend', '<ol><li class="anim-add-rise">new list</li></ol>');
  await wait(0);
  const [one, two, three] = window.document.querySelectorAll('ul li');
  assert.deepEqual([one, two, three].map(li => li.getAttribute('data-anim-run')), [null, 'add', 'add']);
  assert.equal(three.style.getPropertyValue('--anim-add-delay'), '50ms');
  assert.equal($('ol li').hasAttribute('data-anim-run'), false);
  stop();
});

test('an element that follows the pointer gets its place, and lets go when the pointer leaves', async t => {
  const { window, $ } = page(t, '<a class="anim-hover-follow">x</a><p>y</p>');
  const stop = setupMotion();
  $('a').getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 40 });
  const move = (el, type, x, y) => { const event = new window.MouseEvent('pointermove', { bubbles: true, clientX: x, clientY: y }); Object.defineProperty(event, 'pointerType', { value: type }); el.dispatchEvent(event); };
  move($('a'), 'touch', 100, 0); await wait(40);
  assert.equal($('a').style.getPropertyValue('--anim-px'), '');
  move($('a'), 'mouse', 100, 20); await wait(40);
  assert.deepEqual(['--anim-px', '--anim-py'].map(name => Number($('a').style.getPropertyValue(name))), [1, 0]);
  move($('p'), 'mouse', 0, 90);
  assert.equal($('a').style.getPropertyValue('--anim-px'), '');
  stop();
});

test('a slider changes its value at once, while the thumb starts from the old place', async t => {
  const { window, $ } = page(t, '<input type="range" min="0" max="10" value="2" class="anim-value-slide" style="--at: 20%">');
  const el = $('input'), stop = setupMotion();
  Object.defineProperties(el, { clientWidth: { value: 118 }, offsetWidth: { value: 118 }, offsetHeight: { value: 20 } });
  el.dispatchEvent(new window.Event('pointerdown', { bubbles: true }));
  el.value = '7'; el.style.setProperty('--at', '70%');
  el.dispatchEvent(new window.Event('input', { bubbles: true }));
  await wait(40);
  assert.equal(el.value, '7');
  const thumb = parseFloat(el.style.getPropertyValue('--anim-thumb-x')), at = parseFloat(el.style.getPropertyValue('--at'));
  assert.ok(thumb < 0 && thumb >= -50, `${thumb}`);
  assert.ok(at >= 20 && at < 70, `${at}`);
  await wait(400);
  assert.deepEqual([el.style.getPropertyValue('--anim-thumb-x'), el.style.getPropertyValue('--at')], ['', '70%']);
  stop();
});

test('after the start, only what has changed is looked at, and changes are still noticed', async t => {
  const { window, $ } = page(t, '<main><p id="late">x</p><footer></footer><h2 class="anim-reveal-rise">t</h2><div role="tablist" id="row"><button aria-selected="true">a</button><button>b</button></div></main>');
  const stop = setupMotion(), search = window.Document.prototype.querySelectorAll;
  let searches = 0;
  window.document.querySelectorAll = function (...args) { searches++; return search.apply(this, args); };
  $('footer').classList.add('other'); $('footer').append(window.document.createElement('span'));
  await wait(10);
  assert.equal(searches, 0);
  $('#late').classList.add('anim-reveal-fade'); await wait(10);
  assert.equal($('#late').getAttribute('data-anim-seen'), 'wait');
  $('#late').classList.remove('anim-reveal-fade'); await wait(10);
  assert.equal($('#late').hasAttribute('data-anim-seen'), false);
  const box = window.document.createElement('div');
  box.innerHTML = '<p class="anim-reveal-fade">y</p>';
  $('footer').append(box); await wait(10);
  assert.equal(box.firstChild.getAttribute('data-anim-seen'), 'wait');
  // Moved within one step, it is still watched.
  $('main').prepend($('h2')); await wait(10);
  assert.equal($('h2').getAttribute('data-anim-seen'), 'wait');
  $('h2').remove(); await wait(10);
  $('main').append(box); box.remove(); await wait(10);
  assert.equal(searches, 0);
  stop();
});

test('a motion given to the children plays on the child, not on what holds them', async t => {
  const { $ } = page(t, `<div id="all" class="*:anim-press-pop *:anim-toggle-pop"><button id="a" aria-checked="false"><i>A</i></button><button id="b" aria-checked="false">B</button></div>
    <div id="one" class="*:first:anim-press-pop"><button id="c">C</button><button id="d">D</button></div>`);
  const stop = setupMotion();
  $('i').click(); $('#c').click(); $('#d').click();
  $('#b').setAttribute('aria-checked', 'true');
  await wait(0);
  assert.deepEqual(['#a', '#b', '#c', '#d', '#all'].map(id => $(id).getAttribute('data-anim-run')), ['press', 'on', 'press', null, null]);
  stop();
});
