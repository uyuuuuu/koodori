import type { Exhibition } from '@/data/exhibitions';
import { cn } from '@/lib/cn';
import { addMonths, dayNumber, daysBetween, daysIn, monthName, shortDate, TODAY, weekday, weekdayName } from '@/lib/dates';
import { endsSoon, firstMonth, inMonth, lastMonth, priceText } from '@/lib/filters';
import { DetailLink, SaveButton, type ItemProps } from './exhibition-card';
import { Icon } from './ui/icon';
import { IconButton } from './ui/controls';

const columns = (days: string[]) => ({ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` });

function Row({ exhibition, saved, onSave, onOpen, days }: ItemProps & { days: string[] }) {
  const { id, art, alt, venue, start, end, price } = exhibition;
  const first = days[0], last = days.at(-1)!;
  const from = start < first ? 1 : days.indexOf(start) + 1;
  const to = end > last ? days.length : days.indexOf(end) + 1;
  // A short bar has no room for its date, so the date goes beside it, on the side with space.
  const inside = to - from >= 6, before = !inside && to > days.length - 7;
  const label = start === end ? shortDate(end) : `${shortDate(end)}まで`;
  return (
    <li className="group/item relative border-t border-line lg:grid lg:grid-cols-[400px_1fr]">
      <div className="flex items-center gap-3.5 py-2.5 lg:pr-3">
        <img src={`/images/art/${art}.jpg`} alt={alt} width={84} height={62} className="h-[62px] w-[84px] shrink-0 rounded-[3px] object-cover object-[50%_20%]" />
        <div className="min-w-0 flex-1">
          <h2 className="text-base leading-snug font-bold"><DetailLink exhibition={exhibition} onOpen={onOpen} /></h2>
          <p className="flex gap-3 text-[13px] text-muted"><span>{venue}</span><span>{priceText(price)}</span></p>
        </div>
        <SaveButton saved={saved} onToggle={() => onSave(id)} className="z-1" />
      </div>
      <div className="grid items-center max-lg:pb-3" style={columns(days)}>
        <span className={cn('row-start-1 mx-px flex h-7 items-center overflow-hidden rounded-[5px] px-2.5 text-[13px] font-medium whitespace-nowrap', saved ? 'bg-accent text-white' : 'bg-[#cddff2]', start < first && 'ml-0 rounded-l-none', end > last && 'mr-0 rounded-r-none')} style={{ gridColumn: `${from} / ${to + 1}` }}>
          {inside && label}
        </span>
        {!inside && <span className={cn('row-start-1 px-2 text-[13px] whitespace-nowrap', before && 'text-right', endsSoon(exhibition) && 'font-medium text-warn')} style={{ gridColumn: before ? `1 / ${from}` : `${to + 1} / -1` }}>{label}</span>}
      </div>
    </li>
  );
}

export function Schedule({ items, month, onMonth, saved, onSave, onOpen }: { items: Exhibition[]; month: string; onMonth: (month: string) => void; saved: Set<string>; onSave: (id: string) => void; onOpen: (id: string) => void }) {
  const days = daysIn(month);
  const visible = items.filter(inMonth(month));
  return (
    <section aria-label="会期">
      <div className="lg:grid lg:grid-cols-[400px_1fr]">
        <div className="flex items-center gap-1 pb-1">
          <IconButton label="前の月" disabled={month <= firstMonth} onClick={() => onMonth(addMonths(month, -1))} className="-ml-2.5 enabled:hover:bg-wash disabled:text-[#b3bac4]"><Icon name="left" /></IconButton>
          <p className="min-w-28 text-center text-base font-bold" aria-live="polite">{monthName(month)}</p>
          <IconButton label="次の月" disabled={month >= lastMonth} onClick={() => onMonth(addMonths(month, 1))} className="enabled:hover:bg-wash disabled:text-[#b3bac4]"><Icon name="right" /></IconButton>
        </div>
        <div className="grid text-center" style={columns(days)} aria-hidden="true">
          {days.map(day => (
            <span key={day} className={cn('pt-1 pb-1.5 text-[11px] leading-tight', weekday(day) === 0 ? 'text-warn' : 'max-lg:invisible', Math.abs(daysBetween(day, TODAY)) === 1 && 'max-lg:invisible', weekday(day) === 6 ? 'text-accent' : weekday(day) !== 0 && 'text-muted')}>
              <b className={cn('mx-auto block w-fit min-w-5 rounded px-0.5 text-[13px] font-medium', day === TODAY && 'visible bg-ink text-white')}>{dayNumber(day)}</b>
              <span className="max-lg:hidden">{weekdayName(day)}</span>
            </span>
          ))}
        </div>
      </div>
      <div className="relative border-b border-line">
        <div className="pointer-events-none absolute inset-y-0 right-0 left-0 grid lg:left-[400px]" style={columns(days)} aria-hidden="true">
          {days.map(day => <span key={day} className={cn('border-l border-[#eef0f3]', weekday(day) === 6 && 'bg-saturday', weekday(day) === 0 && 'bg-sunday')} />)}
        </div>
        <ul>{visible.map(item => <Row key={item.id} exhibition={item} days={days} saved={saved.has(item.id)} onSave={onSave} onOpen={onOpen} />)}</ul>
        {!visible.length && <p className="relative border-t border-line py-8 text-center text-muted">この月に開かれる展覧会はありません</p>}
      </div>
    </section>
  );
}
