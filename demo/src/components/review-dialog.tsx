'use client';
import { useState, type FormEvent } from 'react';
import { exhibitions } from '@/data/exhibitions';
import { isOpen } from '@/lib/filters';
import { LIMIT, reviewProblems, type ReviewDraft } from '@/lib/reviews';
import { Button, IconButton } from './ui/controls';
import { Icon } from './ui/icon';
import { Modal } from './ui/modal';

const open = exhibitions.filter(isOpen);
const empty: ReviewDraft = { exhibition: open[0].id, stars: 0, text: '', name: '' };

export function ReviewDialog({ open: shown, onClose, onSubmit }: { open: boolean; onClose: () => void; onSubmit: (review: ReviewDraft) => void }) {
  const [draft, setDraft] = useState(empty);
  const [checked, setChecked] = useState(false);
  const set = (next: Partial<ReviewDraft>) => setDraft(before => ({ ...before, ...next }));
  const problems = checked ? reviewProblems(draft) : {};
  const left = LIMIT - [...draft.text].length;
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = reviewProblems(draft);
    setChecked(true);
    if (found.stars || found.text) { event.currentTarget.querySelector<HTMLElement>(found.stars ? '[name=stars]' : 'textarea')?.focus(); return; }
    onSubmit({ ...draft, text: draft.text.trim(), name: draft.name.trim() || '名前なし' });
    setDraft(empty); setChecked(false);
  };
  const field = 'w-full rounded-md border border-edge bg-white px-3 outline-none focus:border-accent aria-invalid:border-warn';
  return (
    <Modal open={shown} onClose={onClose} labelledBy="write-title" className="w-[min(100%-32px,480px)] overflow-y-auto rounded-[10px]">
      <form noValidate onSubmit={submit} className="grid gap-4 p-5">
        <div className="-mt-2 -mr-2 -mb-2 flex items-center justify-between">
          <h2 id="write-title" tabIndex={-1} className="text-lg font-bold outline-none">感想を書く</h2>
          <IconButton label="閉じる" onClick={onClose} className="hover:bg-wash"><Icon name="close" /></IconButton>
        </div>
        <label className="grid gap-1 font-medium">展覧会
          <span className="relative"><select value={draft.exhibition} onChange={event => set({ exhibition: event.target.value })} className={`${field} h-11 appearance-none pr-9 font-normal`}>{open.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}</select><Icon name="down" size={16} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2" /></span>
        </label>
        <fieldset aria-describedby="stars-problem">
          <legend className="font-medium">星</legend>
          <div className="-ml-2 flex">
            {[1, 2, 3, 4, 5].map(star => (
              <label key={star} className="grid size-11 cursor-pointer place-items-center rounded-md text-accent hover:bg-accent-soft has-focus-visible:outline-2 has-focus-visible:outline-accent">
                <input type="radio" name="stars" value={star} checked={draft.stars === star} onChange={() => set({ stars: star })} aria-label={`${star}つ星`} className="sr-only" />
                <Icon name="star" size={26} className={star <= draft.stars ? 'fill-current' : 'opacity-50'} />
              </label>
            ))}
          </div>
          <p id="stars-problem" className="min-h-[1.6em] text-[13px] text-warn">{problems.stars}</p>
        </fieldset>
        <div>
          <label htmlFor="review-text" className="flex items-baseline justify-between font-medium">感想<span className={`text-[13px] font-normal tabular-nums ${left < 0 ? 'text-warn' : 'text-muted'}`}>残り{left}字</span></label>
          <textarea id="review-text" rows={4} value={draft.text} onChange={event => set({ text: event.target.value })} aria-invalid={Boolean(problems.text)} aria-describedby="text-problem" className={`${field} mt-1 block resize-none py-2`} />
          <p id="text-problem" className="min-h-[1.6em] text-[13px] text-warn">{problems.text}</p>
        </div>
        <label className="grid gap-1 font-medium">名前<input value={draft.name} maxLength={12} onChange={event => set({ name: event.target.value })} placeholder="名前なし" className={`${field} h-11 font-normal placeholder:text-muted`} /></label>
        <Button type="submit" look="primary" className="mt-1">載せる</Button>
      </form>
    </Modal>
  );
}
