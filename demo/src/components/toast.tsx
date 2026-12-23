'use client';
import { useEffect, useRef, useState } from 'react';

export interface Message { id: number; text: string; action?: { label: string; run: () => void } }

export function Toast({ message, onDone }: { message: Message | null; onDone: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [last, setLast] = useState(message);
  const [paused, setPaused] = useState(false);
  if (message && message !== last) setLast(message);
  useEffect(() => {
    if (message) box.current?.showPopover(); else box.current?.hidePopover();
    if (!message || paused) return;
    const timer = setTimeout(onDone, 5000);
    return () => clearTimeout(timer);
  }, [message, paused, onDone]);
  return (
    <>
      {/* A hidden popover is not announced, so the text is also kept here. */}
      <p role="status" className="sr-only">{message?.text}</p>
      <div
        ref={box} popover="manual" data-motion-type="message"
        onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
        className="bottom-5 left-5 max-w-[calc(100vw-40px)] rounded-md bg-ink py-1.5 pr-2 pl-4 text-white shadow-layer"
      >
        <div className="flex min-h-9 items-center gap-3">
          <span aria-hidden="true">{last?.text}</span>
          {last?.action && <button type="button" onClick={() => { last.action?.run(); }} className="h-9 rounded px-2.5 font-bold whitespace-nowrap text-[#a9cdf5] hover:bg-white/10 focus-visible:outline-white">{last.action.label}</button>}
        </div>
      </div>
    </>
  );
}
