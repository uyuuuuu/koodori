const PLACE = 'koodori-tray', SIZE = 'koodori-tray-size';
const MARGIN = 12, STEP = 24, WIDTH = 760, LEAST = 320;
/** Rows that have to fit before candidates wrap. */
const WRAPS = 1.3;
const ARROWS = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] };

function load(key) {
  try { return JSON.parse(window.localStorage.getItem(key)); } catch { return null; }
}
function save(key, value) {
  // Storage can be turned off. The tray still moves.
  try { if (value) window.localStorage.setItem(key, JSON.stringify(value)); else window.localStorage.removeItem(key); } catch {}
}
const isPlace = value => value === 'top' || (Number.isFinite(value?.x) && Number.isFinite(value?.y));
const between = (least, value, most) => Math.max(least, Math.min(value, most));
const screen = () => ({ width: document.documentElement.clientWidth || innerWidth, height: innerHeight });
/** Too narrow to move sideways. The same width as in studio.css. */
const small = () => innerWidth <= 720;

/** Follows the pointer from a handle. The candidates keep the focus, so the arrow keys still compare them after a drag. */
function handle(el, { start, move, end, arrow, reset, signal }) {
  let drag = null;
  const on = (type, handler) => el.addEventListener(type, handler, { signal });
  on('mousedown', event => event.preventDefault());
  on('pointerdown', event => {
    if (event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, from: start(event.clientX, event.clientY), moved: false };
    el.setPointerCapture?.(event.pointerId);
  });
  on('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;
    move(drag.from, dx, dy);
  });
  for (const type of ['pointerup', 'pointercancel']) on(type, event => {
    if (!drag || event.pointerId !== drag.id) return;
    const { moved } = drag;
    drag = null;
    if (moved) end();
  });
  on('dblclick', reset);
  // Enter and Space arrive as a click that no pointer made.
  on('click', event => { if (!event.detail) reset(); });
  on('keydown', event => { if (ARROWS[event.key]) { event.preventDefault(); arrow(...ARROWS[event.key]); } });
  return () => Boolean(drag?.moved);
}

/** Lets the tray be moved and resized. `most` is the largest number of candidates a trigger has. `done` is called when the user is finished. */
export function placeTray(tray, { grip, corner, gallery, most, done, signal }) {
  // `null` is the bottom, where the tray keeps out of the way by itself. 'top' and { x, y } were chosen by hand.
  let spot = load(PLACE), docked = 0;
  if (!isPlace(spot)) spot = null;
  // `width` counts only while the tray floats. `list` is the height of the candidates, and 0 shows only their names.
  let size = load(SIZE) ?? {};
  /** The window that holds the tray, if it was taken out of the page. */
  let away = null;

  const floats = () => Boolean(!away && spot && spot !== 'top' && !small());
  const width = () => between(LEAST, Number.isFinite(size.width) ? size.width : WIDTH, screen().width - MARGIN * 2);
  const narrow = () => away ? away.innerWidth < 640 : small() || (floats() && width() < 640);
  const rowHeight = () => gallery.firstElementChild?.offsetHeight ?? 0;

  /** Every trigger gets the same height, that of the one with the most candidates. Changing it must not cover the element, or move the tabs away from the pointer. */
  function fit() {
    tray.removeAttribute('data-wrap'); tray.removeAttribute('data-compact');
    const left = away && space(), list = away ? (left < rowHeight() ? 0 : left) : size.list, chosen = Number.isFinite(list);
    tray.toggleAttribute('data-sized', chosen);
    tray.toggleAttribute('data-compact', list === 0);
    if (list === 0) { if (away) tray.style.setProperty('--koodori-list', `${space()}px`); return; }
    const row = rowHeight();
    if (chosen ? list < row * WRAPS : small() || innerHeight < 820) return;
    tray.setAttribute('data-wrap', '');
    const gap = 8, none = gallery.firstElementChild?.offsetWidth ?? 0, option = (gallery.children[1]?.offsetWidth ?? none) + gap;
    const inner = gallery.clientWidth - 6 + gap;
    if (!row || inner < option) return;
    const beside = Math.max(0, Math.floor((inner - none - gap) / option)), perRow = Math.max(1, Math.floor(inner / option));
    const all = (1 + Math.max(0, Math.ceil((most() - beside) / perRow))) * (row + gap) - gap + 6;
    const frame = tray.offsetHeight - gallery.offsetHeight;
    const height = Math.min(all, away ? list : chosen ? Math.min(list, innerHeight - MARGIN * 2 - frame) : Math.min(312, innerHeight * .22));
    tray.style.setProperty('--koodori-list', `${height}px`);
  }
  /** What a window leaves for the candidates. */
  function space() {
    const body = gallery.parentElement;
    return away.innerHeight - body.offsetTop - (body.offsetHeight - gallery.offsetHeight) - MARGIN;
  }
  function settle() {
    if (tray.hidden) return;
    const free = floats();
    tray.toggleAttribute('data-free', free);
    tray.toggleAttribute('data-narrow', narrow());
    tray.style.width = free ? `${width()}px` : '';
    fit();
    if (!free) {
      tray.style.left = tray.style.top = '';
      if (away) tray.removeAttribute('data-top');
      else if (spot) tray.toggleAttribute('data-top', spot === 'top' || spot.y < innerHeight / 2);
      docked = tray.getBoundingClientRect().height;
      return;
    }
    tray.removeAttribute('data-top');
    const box = tray.getBoundingClientRect(), page = screen();
    tray.style.left = `${Math.max(MARGIN, Math.min(spot.x, page.width - MARGIN - box.width))}px`;
    tray.style.top = `${Math.max(MARGIN, Math.min(spot.y, page.height - MARGIN - box.height))}px`;
  }

  /* ---- moving ---- */
  function go(next) { spot = next; if (!spot) tray.removeAttribute('data-top'); settle(); }
  /** `x` is the middle of the tray and `y` its top. Pushed against the top or the bottom, it stays there at full width. */
  function put(x, y) {
    if (small()) return go(y < innerHeight / 2 ? 'top' : null);
    if (y < MARGIN / 2) return go('top');
    if (y + docked > innerHeight - MARGIN / 2) return go(null);
    go({ x: x - width() / 2, y });
  }
  function finish() {
    if (floats()) spot = { x: parseFloat(tray.style.left), y: parseFloat(tray.style.top) };
    save(PLACE, spot); save(SIZE, size.list === undefined && !size.width ? null : size);
    done();
  }
  const middle = () => { const box = tray.getBoundingClientRect(); return { x: box.left + box.width / 2, y: box.top }; };
  const moving = handle(grip, {
    signal, start: middle, end: finish,
    move: (from, dx, dy) => put(from.x + dx, from.y + dy),
    arrow(dx, dy) {
      if (small()) { if (!dy) return; go(dy < 0 ? 'top' : null); } else { const { x, y } = middle(); put(x + dx, y + dy); }
      finish();
    },
    reset() { go(null); finish(); },
  });

  /* ---- resizing ---- */
  /** At the bottom the corner is above the candidates, so pulling it up makes room. */
  const outward = () => floats() || tray.hasAttribute('data-top') ? 1 : -1;
  function resize(list, wide) {
    size = { ...size, list };
    if (floats() && wide) size.width = between(LEAST, wide, screen().width - MARGIN * 2);
    settle();
  }
  const resizing = handle(corner, {
    signal, end: finish,
    start: () => {
      const compact = size.list === 0, list = gallery.offsetHeight;
      // The height of a row can only be read while the row is shown.
      tray.removeAttribute('data-compact');
      const row = rowHeight();
      tray.toggleAttribute('data-compact', compact);
      return { list, row, width: tray.offsetWidth, way: outward() };
    },
    move({ list, row, width: from, way }, dx, dy) {
      const wanted = list + way * dy;
      resize(wanted < row * .7 ? 0 : Math.max(row, wanted), from + dx);
    },
    arrow(dx, dy) {
      // Names, one row, and from there 24px at a time.
      const by = dy * outward(), now = gallery.offsetHeight, two = Math.ceil(rowHeight() * WRAPS), ONE = 1;
      const taller = () => size.list === 0 ? ONE : Math.max(two, now + by), lower = () => now + by >= two ? now + by : now >= two ? ONE : 0;
      resize(!by ? size.list : by > 0 ? taller() : lower(), dx ? tray.offsetWidth + dx : 0);
      finish();
    },
    reset() { size = {}; settle(); finish(); },
  });

  return { settle, narrow, move(view) { away = view; settle(); }, auto: () => !away && !spot, held: () => moving() || resizing() };
}
