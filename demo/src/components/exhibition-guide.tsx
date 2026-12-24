'use client';
import { useCallback, useRef, useState } from 'react';
import { areas, exhibitions, kinds, type Kind } from '@/data/exhibitions';
import { useFilters, useSaved } from '@/lib/browser-state';
import { findExhibitions, periods, sorts, views, type Filters } from '@/lib/filters';
import { BackToTop } from './back-to-top';
import { CloseUps } from './close-ups';
import { Course } from './course';
import { DetailDialog } from './detail-dialog';
import { ExhibitionCard } from './exhibition-card';
import { Faq } from './faq';
import { Notice } from './notice';
import { Reviews } from './reviews';
import { SavedDrawer } from './saved-drawer';
import { Schedule } from './schedule';
import { SiteNav } from './site-nav';
import { Toast, type Message } from './toast';
import { Button, Chip, Menu, Segment, Select, Switch } from './ui/controls';
import { Icon } from './ui/icon';
import { Venues } from './venues';

const viewIcons = { list: <Icon name="grid" size={16} />, schedule: <Icon name="schedule" size={16} /> };
/** Two rows on a wide screen. */
const FIRST = 8;
const noFilters: Partial<Filters> = { period: 'all', kinds: [], free: false, area: 'all', query: '' };

export function ExhibitionGuide() {
  const [filters, change] = useFilters();
  const [saved, setSaved] = useSaved();
  const [showAll, setShowAll] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const openedHere = useRef(false);

  const say = (text: string, action?: Message['action']) => setMessage({ id: Date.now(), text, action });
  const quiet = useCallback(() => setMessage(null), []);
  const items = findExhibitions(filters);
  const hidden = showAll ? 0 : Math.max(0, items.length - FIRST);
  const shown = exhibitions.find(item => item.id === filters.show) ?? null;

  const open = (id: string) => { openedHere.current = true; quiet(); setDrawer(false); change({ show: id }, { push: true }); };
  const close = () => {
    // The browser's own back button may already have closed it.
    if (!new URLSearchParams(location.search).has('show')) return;
    // Going back keeps the browser history the same length as the steps the visitor sees.
    if (openedHere.current) { openedHere.current = false; history.back(); } else change({ show: null });
    requestAnimationFrame(() => { if (document.activeElement === document.body) heading.current?.focus({ preventScroll: true }); });
  };
  // The button disappears, so the focus goes to the first exhibition it brought.
  const showRest = () => {
    setShowAll(true);
    requestAnimationFrame(() => list.current?.children[FIRST]?.querySelector('a')?.focus());
  };
  const toggleSaved = (id: string) => setSaved(id, !saved.has(id));
  const saveFromList = (id: string) => {
    const title = exhibitions.find(item => item.id === id)?.title, on = !saved.has(id);
    setSaved(id, on);
    if (on) say(`「${title}」を保存しました`, { label: '一覧を見る', run: () => { quiet(); setDrawer(true); } });
    else say(`「${title}」の保存を外しました`, { label: '元に戻す', run: () => { quiet(); setSaved(id, true); } });
  };
  const toggleKind = (kind: Kind) => change({ kinds: filters.kinds.includes(kind) ? filters.kinds.filter(item => item !== kind) : [...filters.kinds, kind] });

  return (
    <>
      <Notice />
      <header className="sticky top-0 z-20 border-b border-line bg-white max-sm:static">
        <div className="page flex min-h-16 flex-wrap items-center gap-x-6 gap-y-2 max-lg:py-2.5">
        <a href="/" className="text-[23px] font-bold tracking-wide">よりみち</a>
        <label className="flex h-10 w-64 items-center gap-2 rounded-md border border-edge px-3 focus-within:border-accent max-sm:order-last max-sm:h-11 max-sm:w-full">
          <Icon name="search" size={17} className="shrink-0 text-muted" />
          <input type="search" aria-label="展覧会を探す" placeholder="展覧会、会場、作品" value={filters.query} onChange={event => change({ query: event.target.value })} className="w-full min-w-0 bg-transparent outline-none placeholder:text-muted" />
        </label>
        <SiteNav />
        <Button onClick={() => { quiet(); setDrawer(true); }} aria-haspopup="dialog" className="-mr-4 ml-auto max-sm:-mr-3 border-transparent">
          保存した展覧会
          {/* The number takes the place of the heart, so nothing moves when the first one is saved. */}
          <span className="grid size-[22px] place-items-center">
            {saved.size > 0
              ? <span data-motion-type="badge" className="grid h-[22px] min-w-[22px] place-items-center rounded-full bg-accent px-1 text-[13px] leading-none font-medium text-white tabular-nums">{saved.size}</span>
              : <Icon name="heart" className="relative top-px" />}
          </span>
        </Button>
        </div>
      </header>

      <main className="pb-16">
        <div id="list" className="page scroll-mt-20">
        <h1 ref={heading} tabIndex={-1} className="mt-5 text-[32px] leading-tight font-bold outline-none max-sm:mt-3 max-sm:text-[26px]">東京の展覧会</h1>
        <div className="mt-4 mb-6 flex flex-wrap items-center gap-x-4 gap-y-3 max-sm:gap-x-2 max-sm:gap-y-2">
          <Segment label="時期" options={periods} value={filters.period} onChange={period => change({ period })} />
          <div className="flex items-center gap-4 max-sm:order-1 max-sm:-mx-3.5 max-sm:w-[calc(100%+28px)] max-sm:gap-3 max-sm:overflow-x-auto max-sm:px-3.5">
            <div role="group" aria-label="分類" className="flex gap-1.5">
              {(Object.keys(kinds) as Kind[]).map(kind => <Chip key={kind} pressed={filters.kinds.includes(kind)} onPress={() => toggleKind(kind)}>{kinds[kind]}</Chip>)}
            </div>
            <Switch checked={filters.free} onChange={() => change({ free: !filters.free })}>無料のみ</Switch>
          </div>
          <div className="flex items-center gap-2 max-sm:contents xl:ml-auto">
            <Select aria-label="地域" className="max-sm:order-2" value={filters.area} onChange={event => change({ area: event.target.value as Filters['area'] })}>
              <option value="all">東京すべて</option>
              {Object.entries(areas).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
            </Select>
            <Menu label="並び順" options={sorts} value={filters.sort} onChange={sort => change({ sort })} className="max-sm:order-2" />
            <Segment label="表示" options={views} icons={viewIcons} value={filters.view} onChange={view => change({ view })} className="max-sm:ml-auto" />
          </div>
        </div>
        <p className="sr-only" aria-live="polite">{items.length}件</p>

        {!items.length ? (
          <div className="grid justify-items-center gap-4 border-y border-line py-20">
            <p>条件に合う展覧会はありません</p>
            <Button onClick={() => change(noFilters)}>条件をすべて外す</Button>
          </div>
        ) : filters.view === 'schedule' ? (
          <Schedule items={items} month={filters.month} onMonth={month => change({ month })} saved={saved} onSave={saveFromList} onOpen={open} />
        ) : (
          <>
            <div ref={list} className="grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
              {items.slice(0, items.length - hidden).map(item => <ExhibitionCard key={item.id} exhibition={item} saved={saved.has(item.id)} onSave={saveFromList} onOpen={open} />)}
            </div>
            {hidden > 0 && <div className="mt-10 text-center"><Button onClick={showRest}>ほかの{hidden}件を見る</Button></div>}
          </>
        )}
        </div>
        <CloseUps onOpen={open} />
        <Course onOpen={open} />
        <Venues onOpen={open} />
        <Reviews onOpen={open} onWritten={() => say('感想を載せました')} />
        <div className="page"><Faq /></div>
      </main>

      <footer className="page border-t border-line py-6 text-[13px] text-muted">展覧会、会場、感想は架空です。作品の画像はThe Metropolitan Museum of ArtのOpen Accessを使っています。</footer>

      <DetailDialog exhibition={shown} saved={saved} onSave={toggleSaved} onClose={close} onReserved={text => { close(); say(text); }} />
      <SavedDrawer open={drawer} onClose={() => setDrawer(false)} saved={saved} onSave={toggleSaved} onOpen={open} />
      <BackToTop />
      <Toast message={message} onDone={quiet} />
    </>
  );
}
