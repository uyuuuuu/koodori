const NAME = 'koodori-window';

/** Opens a small window for the tray. It has to be called from a click. Resolves to null where the browser refuses. */
async function open(width, height) {
  try {
    // This one stays in front of the page. Safari does not have it.
    if (window.documentPictureInPicture) return await window.documentPictureInPicture.requestWindow({ width, height });
    return window.open('', NAME, `popup,width=${width},height=${height}`);
  } catch { return null; }
}

/** The new window is empty. The copies of the page need the page's own CSS to move, and Studio needs its own. */
function dress(page) {
  page.documentElement.lang = document.documentElement.lang;
  page.title = 'Koodori';
  // The page's own CSS may ask for a scrollbar.
  page.documentElement.style.overflow = 'hidden';
  page.head.replaceChildren();
  for (const sheet of document.querySelectorAll('style,link[rel~="stylesheet"]')) {
    const copy = page.importNode(sheet, true);
    if (sheet.href) copy.href = sheet.href;
    page.head.append(copy);
  }
}

/** Moves the tray to a window of its own and brings it back when that window closes. */
export async function takeOut(tray, { closed }) {
  const view = await open(440, 420);
  if (!view) return null;
  dress(view.document);
  const frame = view.document.createElement('div'), home = tray.parentElement;
  frame.className = 'koodori-studio koodori-window';
  frame.dataset.koodoriStudio = '';
  view.document.body.replaceChildren(frame);
  frame.append(tray);
  const leave = () => view.close();
  // The page is about to go, and the tray with it.
  window.addEventListener('pagehide', leave);
  view.addEventListener('pagehide', () => { window.removeEventListener('pagehide', leave); home.append(tray); closed(); }, { once: true });
  return { view, frame };
}
