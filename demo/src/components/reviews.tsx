'use client';
import { useRef, useState } from 'react';
import { exhibitions } from '@/data/exhibitions';
import { reviews as written, type Review } from '@/data/reviews';
import { cn } from '@/lib/cn';
import { shortDate, TODAY } from '@/lib/dates';
import { average, pageOf, PER_PAGE, spread } from '@/lib/reviews';
import { ReviewDialog } from './review-dialog';
import { Button } from './ui/controls';
import { Icon } from './ui/icon';

const titleOf = (id: string) => exhibitions.find(item => item.id === id)!.title;

export function Stars({ count, size = 16 }: { count: number; size?: number }) {
  return (
    <span role="img" aria-label={`5つのうち${count}つ星`} className="inline-flex gap-0.5 text-accent">
      {[1, 2, 3, 4, 5].map(star => <Icon key={star} name="star" size={size} className={star <= count ? 'fill-current' : 'opacity-35'} />)}
    </span>
  );
}

export function Reviews({ onOpen, onWritten }: { onOpen: (id: string) => void; onWritten: () => void }) {
  const [reviews, setReviews] = useState(written);
  const [helped, setHelped] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [writing, setWriting] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const pages = Math.ceil(reviews.length / PER_PAGE);
  const go = (next: number) => { setPage(next); requestAnimationFrame(() => list.current?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true })); };
  const help = (id: string) => setHelped(before => { const next = new Set(before); if (!next.delete(id)) next.add(id); return next; });
  const add = (review: Omit<Review, 'id' | 'date' | 'helpful'>) => { setReviews(before => [{ ...review, id: `mine-${before.length}`, date: TODAY, helpful: 0 }, ...before]); setPage(1); setWriting(false); onWritten(); };
  const step = 'grid size-10 place-items-center rounded-md hover:bg-wash disabled:opacity-35 disabled:hover:bg-transparent max-sm:size-11';
  return (
    <section id="reviews" aria-labelledby="reviews-title" className="page mt-20 grid scroll-mt-24 grid-cols-1 items-start gap-x-10 gap-y-8 lg:grid-cols-[400px_1fr]">
      <div>
        <h2 id="reviews-title" className="text-xl font-bold">感想</h2>
        <p className="mt-4 flex items-center gap-3"><b className="text-[40px] leading-none tabular-nums">{average(reviews).toFixed(1)}</b><Stars count={Math.round(average(reviews))} size={20} /></p>
        <dl className="mt-4 grid max-w-80 gap-1.5 text-[14px]">
          {spread(reviews).map(({ stars, count }) => (
            <div key={stars} className="grid grid-cols-[2.5em_1fr_2.5em] items-center gap-2">
              <dt>星{stars}</dt>
              <dd className="contents"><span className="h-2 rounded-full bg-[#e9ecf0]"><span className="block h-full rounded-full bg-accent" style={{ width: `${count / reviews.length * 100}%` }} /></span><span className="text-right text-muted tabular-nums">{count}件</span></dd>
            </div>
          ))}
        </dl>
        <Button onClick={() => setWriting(true)} aria-haspopup="dialog" className="mt-6"><Icon name="pen" size={16} />感想を書く</Button>
      </div>
      <div>
        {/* As tall as three long reviews, so the buttons below stay in place from page to page. */}
        <ul ref={list} className="border-t border-line lg:min-h-[574px] xl:min-h-[501px]">
          {pageOf(reviews, page).map(({ id, exhibition, name, stars, date, text, helpful }) => (
            <li key={id} className="border-b border-line py-5">
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft font-bold text-accent">{[...name][0]}</span>
                <div className="min-w-0"><p className="leading-snug font-medium">{name}</p><p className="flex items-center gap-2 text-[13px] text-muted"><Stars count={stars} size={14} />{shortDate(date)}</p></div>
              </div>
              <p className="mt-3 break-words">{text}</p>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4">
                <button type="button" onClick={() => onOpen(exhibition)} className="py-2 text-left text-[14px] text-accent hover:underline">{titleOf(exhibition)}</button>
                <button type="button" aria-pressed={helped.has(id)} onClick={() => help(id)} className="group/help inline-flex h-10 items-center gap-1.5 rounded-md px-2 text-[14px] text-muted hover:bg-wash aria-pressed:text-accent">
                  <Icon name="thumb" size={17} className="group-aria-pressed/help:fill-current" />参考になった<span data-motion-type="badge" className="min-w-[1.5em] text-left tabular-nums">{helpful + (helped.has(id) ? 1 : 0)}</span>
                </button>
              </div>
            </li>
          ))}
        </ul>
        <nav aria-label="感想のページ" className="mt-4 flex justify-center gap-1">
          <button type="button" aria-label="前のページ" disabled={page === 1} onClick={() => go(page - 1)} className={step}><Icon name="left" /></button>
          {Array.from({ length: pages }, (_, i) => i + 1).map(number => <button key={number} type="button" aria-label={`${number}ページ`} aria-current={number === page ? 'page' : undefined} onClick={() => go(number)} className={cn(step, 'font-medium tabular-nums aria-[current=page]:bg-accent aria-[current=page]:text-white')}>{number}</button>)}
          <button type="button" aria-label="次のページ" disabled={page === pages} onClick={() => go(page + 1)} className={step}><Icon name="right" /></button>
        </nav>
      </div>
      <ReviewDialog open={writing} onClose={() => setWriting(false)} onSubmit={add} />
    </section>
  );
}
