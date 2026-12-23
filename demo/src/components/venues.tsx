'use client';
import { useState } from 'react';
import { areas, exhibitions, type Area } from '@/data/exhibitions';
import { facilities, hoursOn, venueOf, venues } from '@/data/venues';
import { cn } from '@/lib/cn';
import { TODAY, weekday } from '@/lib/dates';
import { Button, moveFocus } from './ui/controls';
import { Icon } from './ui/icon';

const DAYS = [1, 2, 3, 4, 5, 6, 0];
const today = weekday(TODAY);
const shows = (area: Area) => exhibitions.filter(item => item.area === area);

export function Venues({ onOpen }: { onOpen: (id: string) => void }) {
  const [area, setArea] = useState<Area>('east');
  const [name, setName] = useState('清澄展示室');
  const venue = venueOf(name), show = exhibitions.find(item => item.venue === name)!;
  const choose = (next: Area) => { setArea(next); setName(shows(next)[0].venue); };
  return (
    <section id="venues" aria-labelledby="venues-title" className="page mt-20 scroll-mt-24">
      <h2 id="venues-title" className="text-xl font-bold">会場</h2>
      <div role="tablist" aria-label="地域" onKeyDown={event => moveFocus(event, '[role=tab]')?.click()} className="mt-4 flex gap-6 border-b border-line">
        {(Object.keys(areas) as Area[]).map(key => (
          <button key={key} id={`tab-${key}`} type="button" role="tab" aria-selected={key === area} aria-controls="venue-panel" tabIndex={key === area ? 0 : -1} onClick={() => choose(key)} className="-mb-px h-11 border-b-2 border-transparent font-medium text-muted hover:text-ink aria-selected:border-accent aria-selected:text-ink">{areas[key]}</button>
        ))}
      </div>
      <div id="venue-panel" role="tabpanel" aria-labelledby={`tab-${area}`} className="mt-6 grid gap-x-10 gap-y-6 lg:grid-cols-[1fr_400px]">
        <div className="relative aspect-[16/10] overflow-hidden rounded-lg bg-wash max-sm:aspect-[4/3.6]">
          {/* A sketch. Only the river and the loop line are there, to tell east from west. */}
          <svg viewBox="0 0 160 100" preserveAspectRatio="none" className="absolute inset-0 size-full" fill="none" aria-hidden="true">
            <path d="M112-2c2 14 14 18 13 32s-14 18-13 32-10 18-14 40" stroke="#cfe0f2" strokeWidth="6" />
            <path d="M66 14c20-8 38 2 40 22s4 38-14 46-36 4-42-14-6-46 16-54Z" stroke="#c3cad5" strokeWidth="1.2" strokeDasharray="4 2.5" />
            <path d="M-2 47c30-4 60 2 82 4s50 8 84 2" stroke="#c3cad5" strokeWidth="1.2" />
          </svg>
          {venues.map(({ name: at, x, y }) => {
            const here = shows(area).some(item => item.venue === at);
            return (
              <button key={at} type="button" aria-pressed={at === name} disabled={!here} onClick={() => setName(at)} style={{ left: `${x}%`, top: `${y}%` }} className="group/pin absolute z-1 grid -translate-x-1/2 -translate-y-1/2 justify-items-center p-2 text-[13px] max-sm:p-3.5 leading-none font-medium disabled:opacity-35 aria-pressed:z-2">
                <span className="size-4 rounded-full border-[3px] border-accent bg-white group-aria-pressed/pin:bg-accent" />
                <span className={"mt-1 rounded px-1.5 py-1 whitespace-nowrap group-aria-pressed/pin:bg-accent group-aria-pressed/pin:text-white max-sm:sr-only max-sm:group-aria-pressed/pin:not-sr-only max-sm:group-aria-pressed/pin:mt-1 max-sm:group-aria-pressed/pin:px-1.5 max-sm:group-aria-pressed/pin:py-1"}>{at}</span>
              </button>
            );
          })}
        </div>
        <div>
          <h3 className="text-lg font-bold">{name}</h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-[14px] text-muted"><Icon name="walk" size={16} />最寄り駅から{venue.walk}分</p>
          <ul aria-label="設備" className="mt-3 flex h-7 gap-4 text-[14px]">
            {Object.entries(facilities).map(([key, label]) => { const has = venue.facilities.includes(key as keyof typeof facilities); return <li key={key} className={cn('flex items-center gap-1', !has && 'text-muted')}><Icon name={has ? 'check' : 'minus'} size={15} />{label}<span className="sr-only">{has ? 'あり' : 'なし'}</span></li>; })}
          </ul>
          <table className="mt-3 w-full text-[14px]">
            <caption className="sr-only">{name}の開館時間</caption>
            <tbody>
              {DAYS.map(day => { const hours = hoursOn(venue, day); return (
                <tr key={day} className={cn('border-b border-line', day === today && 'bg-accent-soft font-medium')}>
                  <th scope="row" className="py-2 pl-3 text-left font-[inherit]">{'日月火水木金土'[day]}{day === today && <span className="ml-3 text-accent">今日</span>}</th>
                  <td className={cn('py-2 pr-3 text-right tabular-nums', !hours && 'text-muted')}>{hours ?? '休み'}</td>
                </tr>
              ); })}
            </tbody>
          </table>
          <Button onClick={() => onOpen(show.id)} className="mt-5 h-auto min-h-10 w-full py-2 text-left whitespace-normal max-sm:h-auto"><span className="flex-1">{show.title}</span><Icon name="arrow" size={17} className="shrink-0" /></Button>
        </div>
      </div>
    </section>
  );
}
