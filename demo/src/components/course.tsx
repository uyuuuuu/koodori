'use client';
import { useState } from 'react';
import { courses, type CourseId, type Stop } from '@/data/courses';
import { exhibitions } from '@/data/exhibitions';
import { shortDate, TODAY } from '@/lib/dates';
import { priceText } from '@/lib/filters';
import { Pass } from './pass';
import { Checkbox, Segment } from './ui/controls';
import { Icon } from './ui/icon';

const names = Object.fromEntries(Object.entries(courses).map(([id, { name }]) => [id, name])) as Record<CourseId, string>;
const find = (id: string) => exhibitions.find(item => item.id === id)!;

export function Course({ onOpen }: { onOpen: (id: string) => void }) {
  const [course, setCourse] = useState<CourseId>('day');
  const [visited, setVisited] = useState<Set<string>>(new Set());
  const stops: Stop[] = courses[course].stops;
  const done = stops.filter(stop => visited.has(stop.id)).length;
  const price = stops.reduce((sum, stop) => sum + find(stop.id).price, 0);
  const visit = (id: string) => setVisited(before => { const next = new Set(before); if (!next.delete(id)) next.add(id); return next; });
  return (
    <section id="course" aria-labelledby="course-title" className="page mt-20 grid scroll-mt-24 grid-cols-1 items-start gap-x-10 gap-y-8 lg:grid-cols-[400px_1fr]">
      <div className="grid gap-6">
        <h2 id="course-title" className="text-xl font-bold">{shortDate(TODAY)}に回るなら</h2>
        <Segment label="かける時間" options={names} value={course} onChange={setCourse} className="justify-self-start" />
        <div>
          <p className="flex items-baseline justify-between font-medium"><span>{stops.length}か所中<b className="mx-1 text-xl tabular-nums">{done}</b>か所</span><span className="text-muted">合計 {priceText(price)}</span></p>
          <div role="progressbar" aria-label="回った場所" aria-valuemin={0} aria-valuemax={stops.length} aria-valuenow={done} className="mt-2 h-2 overflow-hidden rounded-full bg-[#e9ecf0]">
            <div className="h-full rounded-full bg-accent" style={{ width: `${done / stops.length * 100}%` }} />
          </div>
        </div>
        <Pass />
      </div>
      <ol className="lg:min-h-[616px]">
        {stops.map((stop, i) => {
          const item = find(stop.id);
          return (
            <li key={stop.id} className="relative grid grid-cols-[52px_1fr] gap-x-4 max-sm:gap-x-3">
              <time className="pt-1 text-right font-medium tabular-nums">{stop.arrive}</time>
              <div className={`relative pl-6 ${i < stops.length - 1 ? 'border-l-2 border-line pb-6' : 'border-l-2 border-transparent'}`}>
                <span aria-hidden="true" className={`absolute top-2.5 -left-[7px] size-3 rounded-full border-2 border-accent ${visited.has(stop.id) ? 'bg-accent' : 'bg-white'}`} />
                <div className="flex items-start gap-4">
                  <img src={`/images/art/${item.art}.jpg`} alt="" width={96} height={72} className="h-[72px] w-24 shrink-0 rounded-[3px] object-cover max-sm:h-14 max-sm:w-[72px] max-[360px]:hidden" />
                  <div className="min-w-0 flex-1">
                    <h3><button type="button" onClick={() => onOpen(item.id)} className="text-left leading-snug font-bold hover:underline">{item.title}</button></h3>
                    <p className="text-[13px] text-muted">{item.venue}</p>
                    <p className="text-[13px]"><span className="mr-3">{stop.stay}分</span>{priceText(item.price)}</p>
                  </div>
                  <Checkbox checked={visited.has(stop.id)} onChange={() => visit(stop.id)} className="-mt-1 shrink-0">行った</Checkbox>
                </div>
                {stop.walk && <p className="mt-4 flex items-center gap-1.5 text-[13px] text-muted"><Icon name="walk" size={16} />徒歩{stop.walk}分</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
