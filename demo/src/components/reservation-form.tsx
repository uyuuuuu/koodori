'use client';
import { useId, useRef, useState, type ComponentProps, type FormEvent } from 'react';
import type { Exhibition } from '@/data/exhibitions';
import { cn } from '@/lib/cn';
import { priceText } from '@/lib/filters';
import { extras, firstDate, MOST, problems, times, total, type Draft } from '@/lib/reservation';
import { Button, Checkbox, IconButton, Radio } from './ui/controls';
import { Icon } from './ui/icon';

/** Keeps the last message while it closes, so the closing motion is not empty. */
function Field({ label, error, className, ...props }: ComponentProps<'input'> & { label: string; error?: string }) {
  const id = useId();
  const [message, setMessage] = useState(error);
  if (error && error !== message) setMessage(error);
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-bold">{label}</label>
      <input id={id} aria-invalid={Boolean(error)} aria-errormessage={`${id}-error`} aria-describedby={error ? `${id}-error` : undefined} className="h-11 w-full rounded-md border border-edge bg-white px-3 aria-invalid:border-warn" {...props} />
      <p id={`${id}-error`} hidden={!error} data-motion-type="disclosure" className="text-[13px] font-medium text-warn">
        <span className="flex items-center gap-1 pt-1.5"><Icon name="alert" size={15} />{message}</span>
      </p>
    </div>
  );
}

export function ReservationForm({ exhibition, draft, onChange, onBack, sending, onSend }: { exhibition: Exhibition; draft: Draft; onChange: (draft: Draft) => void; onBack: () => void; sending: boolean; onSend: () => void }) {
  const form = useRef<HTMLFormElement>(null);
  const [checked, setChecked] = useState(false);
  const found = checked ? problems(exhibition, draft) : {};
  const set = (next: Partial<Draft>) => onChange({ ...draft, ...next });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (sending) return;
    const now = problems(exhibition, draft);
    setChecked(true);
    const wrong = Object.keys(now)[0];
    if (wrong) form.current?.querySelector<HTMLInputElement>(`[name=${wrong}]`)?.focus();
    else onSend();
  };
  return (
    <form ref={form} noValidate onSubmit={submit} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
        <Field label="日付" type="date" name="date" min={firstDate(exhibition)} max={exhibition.end} value={draft.date} onChange={event => set({ date: event.target.value })} error={found.date} />
        <div>
          <p id="count-label" className="mb-1.5 text-[13px] font-bold">枚数</p>
          <div role="group" aria-labelledby="count-label" className="flex h-11 w-fit items-center rounded-md border border-edge">
            <IconButton label="減らす" disabled={draft.count <= 1} onClick={() => set({ count: draft.count - 1 })} className="disabled:text-[#b3bac4]"><Icon name="minus" /></IconButton>
            <output className="w-7 text-center font-medium tabular-nums" data-motion-type="badge">{draft.count}</output>
            <IconButton label="増やす" disabled={draft.count >= MOST} onClick={() => set({ count: draft.count + 1 })} className="disabled:text-[#b3bac4]"><Icon name="plus" /></IconButton>
          </div>
        </div>
      </div>
      <fieldset>
        <legend className="mb-1.5 text-[13px] font-bold">時間</legend>
        <div className="grid grid-cols-3 gap-2">
          {times.map(time => <Radio key={time} name="time" value={time} checked={draft.time === time} onChange={() => set({ time })}>{time}</Radio>)}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-0.5 text-[13px] font-bold">追加</legend>
        {(Object.keys(extras) as (keyof typeof extras)[]).map(key => (
          <Checkbox key={key} name={key} checked={draft[key]} onChange={event => set({ [key]: event.target.checked })}>
            {extras[key].label}<span className="ml-auto text-muted">＋{priceText(extras[key].price)}</span>
          </Checkbox>
        ))}
      </fieldset>
      <Field label="メールアドレス" type="email" name="email" autoComplete="email" value={draft.email} onChange={event => set({ email: event.target.value })} error={found.email} />
      <div className="flex items-center gap-2 border-t border-line pt-4">
        <p className="mr-auto text-[13px]">合計 <b className="inline-block text-xl font-bold tabular-nums" data-motion-type="badge">{priceText(total(exhibition, draft))}</b></p>
        <Button onClick={onBack} disabled={sending}>戻る</Button>
        <Button look="primary" type="submit" aria-disabled={sending}>
          {/* Both labels share one cell, so the width does not change. */}
          <span className="grid place-items-center">
            <span className={cn('col-start-1 row-start-1', sending && 'invisible')}>予約する</span>
            <span className={cn('col-start-1 row-start-1 flex items-center gap-1.5', !sending && 'invisible')}><Icon name="spinner" size={16} className="animate-spin motion-reduce:animate-none" />予約しています</span>
          </span>
        </Button>
      </div>
    </form>
  );
}
