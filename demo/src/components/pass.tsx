'use client';
import { useId, useState } from 'react';
import { AVERAGE, MOST, PASS, passSaving } from '@/lib/pass';

const yen = (value: number) => `${value.toLocaleString('ja-JP')}円`;

/** How many paid exhibitions make the shared ticket worth it. */
export function Pass() {
  const id = useId();
  const [count, setCount] = useState(3);
  const saving = passSaving(count);
  const bar = (label: string, price: number, colour: string) => (
    <div className="grid grid-cols-[4.5em_1fr_4.5em] items-center gap-3 text-[14px]">
      <dt>{label}</dt>
      <dd className="contents">
        <span className="h-3"><span className={`block h-full rounded-sm ${colour}`} style={{ width: `${price / (AVERAGE * MOST) * 100}%` }} /></span>
        <span className="text-right font-medium tabular-nums">{yen(price)}</span>
      </dd>
    </div>
  );
  return (
    <section aria-labelledby={`${id}-title`} className="rounded-lg bg-wash p-5">
      <h3 id={`${id}-title`} className="font-bold">共通券は何館から得か</h3>
      <label htmlFor={id} className="mt-3 flex items-baseline justify-between">有料の展覧会<output htmlFor={id} data-motion-type="badge" className="text-lg font-bold tabular-nums">{count}館</output></label>
      <input id={id} type="range" min={1} max={MOST} value={count} onChange={event => setCount(Number(event.target.value))} className="slider mt-1 w-full" style={{ '--at': `${(count - 1) / (MOST - 1) * 100}%` } as React.CSSProperties} />
      <dl className="mt-3 grid gap-2">{bar('1館ずつ', AVERAGE * count, 'bg-[#aab2bd]')}{bar('共通券', PASS, 'bg-accent')}</dl>
      <p className="mt-3 font-medium" aria-live="polite">{saving > 0 ? <>共通券が<b className="mx-0.5 text-accent tabular-nums">{yen(saving)}</b>安い</> : <>1館ずつ買う方が<b className="mx-0.5 tabular-nums">{yen(-saving)}</b>安い</>}</p>
    </section>
  );
}
