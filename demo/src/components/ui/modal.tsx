'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** A native dialog. The content stays while it closes, so a closing motion has something to show. */
export function Modal({ open, onClose, labelledBy, className, children }: { open: boolean; onClose: () => void; labelledBy: string; className?: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pressed = useRef(false);
  useEffect(() => {
    const element = dialog.current;
    if (open && element && !element.open) {
      element.showModal();
      // Start at the title. The first button would be “close”.
      element.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
    }
    if (!open && element?.open) element.close();
  }, [open]);
  return (
    <dialog
      ref={dialog} aria-labelledby={labelledBy} className={cn('m-auto max-h-none max-w-none bg-white p-0 text-ink shadow-layer backdrop:bg-[#1d243073]', className)}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onPointerDown={event => { pressed.current = event.target === event.currentTarget; }}
      onClick={event => { if (pressed.current && event.target === event.currentTarget) onClose(); }}
    >
      {children}
    </dialog>
  );
}
