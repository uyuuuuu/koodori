'use client';
import { useState } from 'react';
import { Icon } from './ui/icon';

export function Notice() {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <aside aria-label="お知らせ" className="bg-accent-soft">
      <div className="page flex min-h-11 items-center gap-3">
        <p className="flex-1 py-2 text-[14px] leading-snug">1/11（月）は祝日のため、月曜が休みの会場も開きます</p>
        <button type="button" aria-label="お知らせを閉じる" onClick={() => setOpen(false)} className="-mr-3 grid size-11 shrink-0 place-items-center rounded-md hover:bg-white"><Icon name="close" size={16} /></button>
      </div>
    </aside>
  );
}
