const KEY = 'koodori-tray', MARGIN = 12, STEP = 24;
const ARROWS = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] };

/** `null` is the bottom, where the tray keeps out of the way by itself. 'top' and { x, y } were chosen by hand. */
function load() {
  try {
    const spot = JSON.parse(window.localStorage.getItem(KEY));
    return spot === 'top' || (Number.isFinite(spot?.x) && Number.isFinite(spot?.y)) ? spot : null;
  } catch { return null; }
}
function save(spot) {
  // Storage can be turned off. The tray still moves.
  try { if (spot) window.localStorage.setItem(KEY, JSON.stringify(spot)); else window.localStorage.removeItem(KEY); } catch {}
}
const screen = () => ({ width: document.documentElement.clientWidth || innerWidth, height: innerHeight });
/** Too narrow to move sideways. The same width as in studio.css. */
const narrow = () => innerWidth <= 720;

/** Lets the tray be moved by its handle. `done` is called when it has a new place. */
export function movable(tray, grip, { done, signal }) {
  let spot = load(), drag = null, docked = 0;
  const on = (type, handler) => grip.addEventListener(type, handler, { signal });

  function settle() {
    if (tray.hidden) return;
    const free = Boolean(spot && spot !== 'top' && !narrow());
    tray.toggleAttribute('data-free', free);
    if (!free) {
      tray.style.left = tray.style.top = '';
      if (spot) tray.toggleAttribute('data-top', spot === 'top' || spot.y < innerHeight / 2);
      docked = tray.getBoundingClientRect().height;
      return;
    }
    tray.removeAttribute('data-top');
    const box = tray.getBoundingClientRect(), { width, height } = screen();
    tray.style.left = `${Math.max(MARGIN, Math.min(spot.x, width - MARGIN - box.width))}px`;
    tray.style.top = `${Math.max(MARGIN, Math.min(spot.y, height - MARGIN - box.height))}px`;
  }
  function go(next) { spot = next; if (!spot) tray.removeAttribute('data-top'); settle(); }
  /** `x` is the middle of the tray and `y` its top. Pushed against the top or the bottom, it stays there at full width. */
  function put(x, y) {
    if (narrow()) return go(y < innerHeight / 2 ? 'top' : null);
    if (y < MARGIN / 2) return go('top');
    if (y + docked > innerHeight - MARGIN / 2) return go(null);
    go({ x, y });
    go({ x: x - tray.getBoundingClientRect().width / 2, y });
  }
  function finish() {
    if (spot && spot !== 'top' && !narrow()) spot = { x: parseFloat(tray.style.left), y: parseFloat(tray.style.top) };
    save(spot); done();
  }
  function reset() { go(null); finish(); }

  // The candidates keep the focus, so the arrow keys still compare them after a drag.
  on('mousedown', event => event.preventDefault());
  on('pointerdown', event => {
    if (event.button !== 0) return;
    const box = tray.getBoundingClientRect();
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: event.clientX - box.left - box.width / 2, dy: event.clientY - box.top, moved: false };
    grip.setPointerCapture?.(event.pointerId);
  });
  on('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 4) return;
    drag.moved = true;
    put(event.clientX - drag.dx, event.clientY - drag.dy);
  });
  for (const type of ['pointerup', 'pointercancel']) on(type, event => {
    if (!drag || event.pointerId !== drag.id) return;
    const { moved } = drag;
    drag = null;
    if (moved) finish();
  });
  on('dblclick', reset);
  // Enter and Space arrive as a click that no pointer made.
  on('click', event => { if (!event.detail) reset(); });
  on('keydown', event => {
    const by = ARROWS[event.key];
    if (!by) return;
    event.preventDefault();
    if (narrow()) { if (by[1]) { go(by[1] < 0 ? 'top' : null); finish(); } return; }
    const box = tray.getBoundingClientRect();
    put(box.left + box.width / 2 + by[0], box.top + by[1]);
    finish();
  });
  return { settle, auto: () => !spot };
}
