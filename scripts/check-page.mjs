/**
 * Tries every motion that Studio offers on every part of the demo, with a real pointer in a real browser.
 * Usage: start `npm run dev`, then `npm run check:page [-- words…]`. A word limits it to scenes, triggers, ids or labels.
 * It uses the installed Chrome, or the browser at CHROME_PATH.
 */
import { chromium } from 'playwright-core';

const url = process.env.CHECK_URL ?? 'http://127.0.0.1:4173/';
const words = process.argv.slice(2);
const wanted = (...names) => words.every(word => names.some(name => name.includes(word)));

/** How to reach each part of the demo. The first one is the page itself. */
const button = name => async page => { await page.getByRole('button', { name }).first().click(); };
const scenes = {
  ページ: async () => {},
  展覧会の詳細: async page => { await page.locator('article a').first().click(); },
  一部分から見る: button('絵の一部 2'),
  感想を書く: button('感想を書く'),
  保存した展覧会: button(/^保存/),
  並び順: async page => { await page.locator('[aria-haspopup=menu]').first().click(); },
};

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, locale: 'ja-JP' });
const judge = await context.newPage();
/** How many pixels are clearly different. */
const differ = (a, b, least = 24) => judge.evaluate(async ([least, ...images]) => {
  const [x, y] = await Promise.all(images.map(async image => {
    const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${image}`)).blob());
    const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d');
    context.drawImage(bitmap, 0, 0);
    return context.getImageData(0, 0, bitmap.width, bitmap.height).data;
  }));
  if (x.length !== y.length) return Infinity;
  let count = 0;
  for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > least) count++;
  return count;
}, [least, a.toString('base64'), b.toString('base64')]);

/** Small helpers that live in the page. */
function helpers() {
  const studio = el => el?.closest?.('[data-koodori-studio]');
  window.T = {
    el: null, stay: false,
    list() {
      const seen = new Set(), modal = [...document.querySelectorAll('dialog[open]')].at(-1), menu = document.querySelector('[popover]:popover-open:not([data-koodori-studio],[role=tooltip])');
      const all = [...(menu ?? modal ?? document).querySelectorAll('[data-motion-id]:not([data-koodori-stagger-parent])'), ...[menu ?? modal].filter(Boolean)];
      return all.filter(el => {
        const box = el.getBoundingClientRect(), id = el.dataset.motionId;
        if (studio(el) || box.width < 6 || box.height < 6 || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || seen.has(id)) return false;
        // A radio that is already chosen cannot be turned on.
        if (el.querySelector('input:checked') && document.querySelectorAll(`[data-motion-id="${id}"]`).length > 1 && [...document.querySelectorAll(`[data-motion-id="${id}"]`)].some(other => !other.querySelector('input:checked')) ) return false;
        return seen.add(id);
      }).map((el, i) => { el.dataset.tried = i; return { i, id: el.dataset.motionId, name: `${el.localName} ${(el.ariaLabel || el.alt || el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 22)}`, layer: el.matches('dialog,[popover]') }; });
    },
    use(i, id) { T.el = document.querySelector(`[data-tried="${i}"]`) ?? document.querySelector(`[data-motion-id="${id}"]`); if (!T.el?.checkVisibility()) return false; T.el.scrollIntoView({ block: 'center', behavior: 'instant' }); return true; },
    /** A point where the pointer reaches the element itself, not something over it or a smaller choice inside it. */
    point(el = T.el, strict = true) {
      const box = el.getBoundingClientRect();
      for (const [x, y] of [[.5, .5], [.8, .3], [.2, .7], [.1, .15], [.9, .9], [.03, .5], [.5, .06], [.5, .95], [.985, .5]]) {
        const at = [box.left + box.width * x, box.top + box.height * y], top = document.elementsFromPoint(...at).find(node => !studio(node));
        if (!top || !el.contains(top) || (studio(document.elementFromPoint(...at)) && T.solid)) continue;
        if (strict && top.closest('a[href],button,summary,label,input,select,textarea,[role=tab],[role=menuitemradio],[data-motion-id]:not([data-koodori-stagger-parent])') !== el) continue;
        return at;
      }
      return null;
    },
    chosen() {
      // The ring may be on the row or the switch that will move, so the name in the tray is read instead.
      const flat = text => (text ?? '').replace(/\s+/g, ' '), name = flat(document.querySelector('.koodori-path strong')?.textContent);
      return document.querySelector('.koodori-crumb[aria-current]')?.textContent === T.el.localName && flat([T.el.ariaLabel, T.el.alt, T.el.innerText, T.el.labels?.[0]?.innerText].join(' ')).includes(name);
    },
    tabs: () => { const tabs = [...document.querySelectorAll('.koodori-tab')].map(tab => tab.dataset.trigger); return tabs.length ? tabs : [document.querySelector('.koodori-option[data-option^="open-"]') && 'open'].filter(Boolean); },
    tab(name) { document.querySelector(`.koodori-tab[data-trigger=${name}]`)?.click(); },
    options: () => [...document.querySelectorAll('.koodori-option:not([data-option=none])')].map(option => ({ id: option.dataset.option, warned: Boolean(option.querySelector('.koodori-clash')) })),
    /** Chooses a candidate as a click does. Without `watch`, its own playback is skipped. */
    stage(id, watch = false) {
      const option = document.querySelector(`.koodori-option[data-option="${id}"]`);
      option.click();
      if (!watch) option.dispatchEvent(new PointerEvent('pointerleave'));
    },
    /** Where the class went: the element, its row, its frame or its layer. */
    holder: id => document.querySelector(`.anim-${id}:not([data-koodori-studio] *)`),
    clip(id) {
      const holder = T.holder(id) ?? T.el, boxes = [T.el, holder].filter(el => el.checkVisibility()).map(el => el.getBoundingClientRect());
      const left = Math.max(0, Math.min(...boxes.map(b => b.left)) - 24), top = Math.max(0, Math.min(...boxes.map(b => b.top)) - 24);
      return { x: Math.floor(left), y: Math.floor(top), width: Math.ceil(Math.min(innerWidth, Math.max(...boxes.map(b => b.right)) + 24) - left), height: Math.ceil(Math.min(innerHeight, Math.max(...boxes.map(b => b.bottom)) + 24) - top) };
    },
    moving: () => document.getAnimations().filter(({ effect, timeline }) => !studio(effect?.target) && timeline === document.timeline && effect.getComputedTiming().endTime < 1e6),
    freeze(at) {
      const moving = T.moving();
      for (const animation of moving) { const { delay, duration } = animation.effect.getComputedTiming(); animation.pause(); animation.currentTime = delay + duration * at; }
      return moving.length;
    },
    end() { for (const animation of T.moving()) animation.finish(); },
    sizes() {
      const out = [];
      for (let node = T.el; node; node = node.parentElement) if (node === document.documentElement || /auto|scroll/.test(getComputedStyle(node).overflowY + getComputedStyle(node).overflowX)) out.push(node.scrollWidth, node.scrollHeight);
      return out.join();
    },
    classes: () => [...document.querySelectorAll('[class*="anim-"],[data-anim-preview]')].filter(el => !studio(el)).map(el => el.className).join('|'),
  };
  // Pressing must not open or save anything. The library listens before this does.
  addEventListener('load', () => setTimeout(() => document.addEventListener('click', event => { if (T.stay && !studio(event.target)) { event.preventDefault(); event.stopImmediatePropagation(); } }, true), 800));
}

async function open(scene, page) {
  if (!page) { page = await context.newPage(); await page.addInitScript(helpers); }
  await page.goto(url);
  await page.waitForSelector('.koodori-dock');
  await page.addStyleTag({ content: '.tip{display:none!important} html[data-shot] [data-koodori-studio-root]{opacity:0!important} html[data-shot] [data-koodori-studio-root] *{pointer-events:none!important}' });
  await page.waitForTimeout(700);
  await scenes[scene](page);
  await page.waitForTimeout(500);
  // Marks the same elements every time.
  await page.evaluate(() => T.list());
  return page;
}

async function choose(page, item) {
  if (!await page.evaluate(([i, id]) => T.use(i, id), [item.i, item.id])) return false;
  await page.waitForTimeout(60);
  if (item.layer) {
    // A layer is reached through something inside it.
    const inner = await page.evaluate(() => [...T.el.querySelectorAll('button,a,label,p,h2')].map(el => T.point(el)).find(Boolean));
    if (!inner) return false;
    await page.keyboard.press('Alt+KeyM'); await page.mouse.click(...inner); await page.waitForTimeout(80);
    await page.evaluate(() => document.querySelector('.koodori-crumb')?.click());
    return page.evaluate(() => T.chosen());
  }
  // Studio looks through a link stretched over a card, so the pointer does not have to reach the element.
  for (const [x, y] of [[.5, .5], [.8, .3], [.1, .15], [.03, .5], [.5, .95]]) {
    const at = await page.evaluate(([x, y]) => { const box = T.el.getBoundingClientRect(); return [box.left + box.width * x, box.top + box.height * y]; }, [x, y]);
    await page.keyboard.press('Alt+KeyM'); await page.mouse.click(...at); await page.waitForTimeout(80);
    for (let up = 0; up < 6; up++) {
      if (await page.evaluate(() => T.chosen())) return true;
      // A card or a list is reached from something inside it.
      const more = await page.evaluate(() => { const crumb = [...document.querySelectorAll('.koodori-crumb')].at(-1 - [...document.querySelectorAll('.koodori-crumb')].reverse().findIndex(item => item.ariaCurrent)).previousElementSibling; crumb?.click(); return Boolean(crumb); }).catch(() => false);
      if (!more) break;
      await page.waitForTimeout(40);
    }
    await page.keyboard.press('Escape');
  }
  return false;
}

const frames = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
/** Stops everything part of the way, at the last moment, and after the end. */
async function film(page, id, clip) {
  // What arrives slows down early, so there is little left to see halfway.
  const count = await page.evaluate(at => T.freeze(at), id.startsWith('reveal') ? .1 : .4);
  if (!count) return { count, middle: await page.screenshot({ clip }) };
  await frames(page);
  const middle = await page.screenshot({ clip }), sizes = await page.evaluate(() => T.sizes());
  await page.evaluate(() => T.freeze(.9999)); await frames(page);
  const last = await page.screenshot({ clip });
  await page.evaluate(() => T.end()); await frames(page); await page.waitForTimeout(30);
  await page.evaluate(() => T.end()); await frames(page);
  return { count, middle, sizes, last, after: await page.screenshot({ clip }) };
}

async function attempt(page, scene, item, trigger, id, rest) {
  const { evaluate } = { evaluate: page.evaluate.bind(page) };
  const live = ['notify', 'add'].includes(trigger);
  await evaluate(([name, watch]) => T.stage(name, watch), [id, live]);
  if (live) { await frames(page); const shots = await film(page, id, await evaluate(name => T.clip(name), id)); return { ...shots, still: shots.after }; }
  await page.waitForTimeout(30);
  const clip = await evaluate(name => T.clip(name), id), before = await evaluate(() => T.sizes());
  const point = await evaluate(() => T.point(T.el, false));
  if (trigger === 'hover') {
    if (!point) return { skip: 'カーソルが届かない' };
    if (/follow|magnet/.test(id)) { await page.mouse.move(...point); const box = await evaluate(() => { const b = T.el.getBoundingClientRect(); return [b.left + b.width * .88, b.top + b.height * .2]; }); await page.mouse.move(...box, { steps: 3 }); } else await page.mouse.move(...point);
    await frames(page);
    return { ...await film(page, id, clip), still: await rest(clip, point), before };
  }
  if (trigger === 'press') {
    if (await evaluate(() => T.el.matches(':disabled'))) return { skip: '今は押せないボタン' };
    if (!point) return { skip: 'カーソルが届かない' };
    await evaluate(() => { T.stay = true; });
    await page.mouse.move(...point); await page.mouse.down(); await frames(page);
    let shots = await film(page, id, clip);
    await page.mouse.up(); await frames(page);
    if (id === 'press-pop') shots = await film(page, id, clip);
    await evaluate(() => { T.stay = false; });
    return { ...shots, still: await rest(clip, point), before };
  }
  if (trigger === 'value') {
    // Drawn by a script, so it is read from the style instead of the picture.
    const box = await evaluate(() => { const b = T.el.getBoundingClientRect(); return [b.left, b.top + b.height / 2, b.width]; });
    await page.mouse.click(box[0] + box[2] * .5, box[1]); await page.waitForTimeout(600);
    await page.mouse.click(box[0] + box[2] * .95, box[1]); await page.waitForTimeout(50);
    const far = await evaluate(() => parseFloat(T.el.style.getPropertyValue('--anim-thumb-x')) || 0);
    await page.waitForTimeout(600);
    const rest = await evaluate(() => T.el.style.getPropertyValue('--anim-thumb-x'));
    return far && !rest ? { ok: true } : { fail: `つまみが滑らない（${far}、${rest}）` };
  }
  if (trigger === 'toggle') {
    const on = await evaluate(() => (T.el.querySelector('input') ?? T.el).matches(':checked,[aria-pressed=true],[aria-checked=true]'));
    const other = await evaluate(() => { const own = T.el.querySelector('input[type=radio]:checked'); const peer = own && [...document.querySelectorAll(`input[type=radio][name="${CSS.escape(own.name)}"]`)].find(input => !input.checked && input.closest('label')); if (peer) return T.point(peer.closest('label'), false); const alike = [...document.querySelectorAll(`[data-motion-id="${T.el.dataset.motionId}"]:is([aria-pressed=false],[aria-checked=false]):not(:disabled)`)][0]; return alike ? T.point(alike, false) : null; });
    // Not with the pointer: a hover colour can hide the change.
    const press = at => evaluate(([x, y]) => { const el = document.elementsFromPoint(x, y).find(node => !node.closest('[data-koodori-studio]')); (el.closest('label,button,[role=switch]') ?? el).click(); }, at);
    if (on) { await press(other ?? point); await page.waitForTimeout(80); await evaluate(() => T.end()); }
    await press(point); await frames(page);
    const shots = await film(page, id, clip);
    if (!on) { await press(point); await page.waitForTimeout(40); await evaluate(() => T.end()); }
    return { ...shots, still: shots.after };
  }
  if (trigger === 'select') {
    const next = await evaluate(name => { const row = T.holder(name), items = [...row.querySelectorAll('[role=tab],[role=radio],a,button,label')].filter(el => el.dataset.motionId === row.querySelector('[aria-selected=true],[aria-checked=true],[aria-current],[aria-pressed=true]')?.dataset.motionId && !el.matches('[aria-selected=true],[aria-checked=true],[aria-current],[aria-pressed=true]') && !el.querySelector('input:checked')); return T.point(items[0], false); }, id);
    await page.mouse.click(...next); await frames(page);
    const shots = await film(page, id, clip);
    return { ...shots, still: shots.after };
  }
  if (trigger === 'expand') {
    const summary = await evaluate(() => { const details = T.el.closest('details'); details.open = false; return T.point(details.querySelector('summary'), false); });
    await page.waitForTimeout(60); await evaluate(() => T.end());
    // The browser does not list the motion of `::details-content`, so it is photographed as it runs.
    const { height } = page.viewportSize(), whole = { x: 0, y: 0, width: 1440, height };
    await page.mouse.click(...summary);
    const middle = await page.screenshot({ clip: whole });
    await page.waitForTimeout(500);
    return { count: 1, middle, still: await page.screenshot({ clip: whole }) };
  }
  if (trigger === 'open') {
    await evaluate(() => { const el = document.querySelector('dialog[open],[popover]:popover-open:not([data-koodori-studio],[role=tooltip])'); if (!el) return; if (el.matches('dialog')) el.dispatchEvent(new Event('cancel', { cancelable: true })); else el.hidePopover(); });
    await page.waitForTimeout(500);
    if (!await evaluate(name => T.holder(name) && !T.holder(name).matches('[open],:popover-open'), id)) return { fail: '閉じると選んだ候補が外れる' };
    if (item.layer) await scenes[scene](page); else await page.mouse.click(...point);
    await frames(page);
    const shots = await film(page, id, await evaluate(name => T.clip(name), id));
    if (!item.layer) await evaluate(() => document.querySelector('[popover]:popover-open:not([data-koodori-studio])')?.hidePopover());
    return { ...shots, still: shots.after };
  }
  if (trigger === 'reveal') {
    // Leave below the window and come back. What cannot leave is played by Studio.
    const away = await evaluate(() => { const top = T.el.getBoundingClientRect().top + scrollY; T.back = scrollY; const to = top - innerHeight - 60; if (to < 0 || document.querySelector('dialog[open]')) return false; scrollTo({ top: to, behavior: 'instant' }); return true; });
    if (away) {
      await page.waitForTimeout(90);
      await evaluate(() => scrollTo({ top: T.back, behavior: 'instant' }));
      await page.waitForFunction(() => T.moving().length, null, { timeout: 1000, polling: 'raf' }).catch(() => {});
    } else { await evaluate(name => T.stage(name, true), id); await frames(page); }
    const shots = await film(page, id, clip);
    return { ...shots, still: shots.after, before };
  }
  // Tied to scrolling: its progress has to differ between two places.
  const progress = await evaluate(async name => {
    const holder = T.holder(name), at = [];
    let scroller = holder.parentElement;
    while (scroller && !/auto|scroll/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement;
    scroller ??= document.scrollingElement;
    const from = scroller.scrollTop, inner = scroller === document.scrollingElement ? 0 : scroller.getBoundingClientRect().top, top = holder.getBoundingClientRect().top - inner + from, height = holder.offsetHeight;
    for (const part of [.3, .7]) {
      scroller.scrollTo({ top: name === 'scroll-leave' ? top + height * part : name === 'scroll-drift' ? Math.max(0, top - scroller.clientHeight / 2) + 200 * part : top - scroller.clientHeight + height * part, behavior: 'instant' });
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      at.push(holder.getAnimations({ subtree: true }).filter(a => a.timeline !== document.timeline)[0]?.effect.getComputedTiming().progress ?? null);
    }
    scroller.scrollTo({ top: from, behavior: 'instant' });
    return at;
  }, id);
  // The same JSX is drawn further down, too, and that one does move.
  if (progress[0] === 1 && progress[1] === 1 && await evaluate(() => document.querySelectorAll(`[data-motion-id="${T.el.dataset.motionId}"]`).length > 1)) return { skip: '最初から見えている' };
  return progress[0] !== null && progress[0] !== progress[1] ? { ok: true } : { fail: `スクロールしても進まない（${progress}）` };
}

const report = { ok: 0, warned: 0, skipped: [], failed: [] };
for (const scene of Object.keys(scenes)) {
  if (words.some(word => Object.keys(scenes).includes(word)) && !words.includes(scene)) continue;
  let page = await open(scene);
  const items = await page.evaluate(() => T.list()), clean = await page.evaluate(() => T.classes());
  const limits = words.filter(word => word !== scene);
  console.log(`\n${scene}：${items.length}個`);
  for (const item of items) {
    if (!limits.every(word => [item.name, 'hover-press-toggle-value-select-open-expand-notify-add-reveal-scroll'].some(name => name.includes(word)) || /-/.test(word))) continue;
    // What was pressed for the last one may have changed the page.
    await open(scene, page);
    if (!await choose(page, item)) { report.skipped.push(`${scene} ${item.name}`); await page.keyboard.press('Escape'); continue; }
    await page.mouse.move(2, 2);
    await page.evaluate(() => { document.documentElement.dataset.shot = ''; });
    let done = 0;
    for (const trigger of await page.evaluate(() => T.tabs())) {
      await page.evaluate(name => T.tab(name), trigger);
      const plain = new Map();
      for (const { id, warned } of await page.evaluate(() => T.options())) {
        if (!limits.every(word => [trigger, id, item.name].some(name => name.includes(word)))) continue;
        if (warned) { report.warned++; continue; }
        const name = `${scene} / ${item.name} / ${id}`;
        try {
          /** The same moment without the motion. */
          const rest = async (clip, point) => {
            const key = JSON.stringify(clip);
            if (!plain.has(key)) {
              await page.mouse.move(2, 2);
              await page.evaluate(() => T.stage('none')); await page.waitForTimeout(40);
              await page.mouse.move(...point); await frames(page); await page.evaluate(() => T.end()); await frames(page);
              plain.set(key, await page.screenshot({ clip }));
            }
            return plain.get(key);
          };
          const result = await attempt(page, scene, item, trigger, id, rest);
          await page.mouse.move(2, 2);
          await page.evaluate(() => T.end());
          if (result.skip) { report.skipped.push(`${name}：${result.skip}`); continue; }
          let problem = result.fail;
          if (!problem && !result.ok) {
            const seen = Math.max(await differ(result.middle, result.still, 6), result.after ? await differ(result.after, result.still, 6) : 0);
            if (seen < 6) problem = `見た目が変わらない（${seen}点、動き${result.count}個）`;
            else if (result.before && result.sizes && result.before !== result.sizes) problem = `スクロールの大きさが変わる ${result.before} → ${result.sizes}`;
            else if (result.last) { const jump = await differ(result.last, result.after); if (process.env.SHOTS && jump > 40) { const { writeFileSync } = await import('node:fs'); for (const part of ['middle', 'last', 'after']) writeFileSync(`${process.env.SHOTS}-${part}.png`, result[part]); } if (jump > 40) problem = `終わった瞬間に${jump}点ずれる`; }
          }
          if (problem) { report.failed.push(`${name}：${problem}`); console.log(`  × ${item.name} / ${id}：${problem}`); } else { report.ok++; done++; }
        } catch (error) {
          report.failed.push(`${name}：${error.message.split('\n')[0]}`); console.log(`  × ${name}：${error.message.split('\n')[0]}`);
        }
      }
    }
    await page.evaluate(() => { delete document.documentElement.dataset.shot; });
    await page.keyboard.press('Escape'); await page.waitForTimeout(40);
    const left = await page.evaluate(() => T.classes());
    if (left !== clean) report.failed.push(`${scene} / ${item.name}：試したあとに印が残る ${left}`);
    if (done) console.log(`  ○ ${item.name}（${done}）`);
  }
  await page.close();
}
await browser.close();
console.log(`\n動いた ${report.ok}、⚠の候補 ${report.warned}、選べない・届かない ${report.skipped.length}、不合格 ${report.failed.length}`);
for (const line of report.skipped) console.log(`  - ${line}`);
for (const line of report.failed) console.log(`  × ${line}`);
process.exit(report.failed.length ? 1 : 0);
