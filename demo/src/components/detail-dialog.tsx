'use client';
import { useState } from 'react';
import type { Exhibition } from '@/data/exhibitions';
import { period, shortDate } from '@/lib/dates';
import { priceText } from '@/lib/filters';
import { newDraft, type Draft } from '@/lib/reservation';
import { SaveButton } from './exhibition-card';
import { ReservationForm } from './reservation-form';
import { Button, IconButton } from './ui/controls';
import { Icon } from './ui/icon';
import { Modal } from './ui/modal';

export function DetailDialog({ exhibition, saved, onSave, onClose, onReserved }: { exhibition: Exhibition | null; saved: Set<string>; onSave: (id: string) => void; onClose: () => void; onReserved: (message: string) => void }) {
  const [last, setLast] = useState(exhibition);
  const [reserving, setReserving] = useState(false);
  const [sending, setSending] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  // Opening always starts at the detail. What was typed is still in the draft.
  const [wasOpen, setWasOpen] = useState(false);
  if (Boolean(exhibition) !== wasOpen) { setWasOpen(Boolean(exhibition)); if (exhibition) setReserving(false); }
  if (exhibition && exhibition !== last) setLast(exhibition);

  const close = () => { if (!sending) onClose(); };
  const item = last;
  const draft = item && (drafts[item.id] ?? newDraft(item));
  // Nothing is sent. The wait stands in for a server.
  const send = () => {
    if (!item || !draft) return;
    setSending(true);
    setTimeout(() => {
      setSending(false); setReserving(false);
      setDrafts(({ [item.id]: _, ...rest }) => rest);
      onReserved(`${shortDate(draft.date)}${draft.time}に予約しました`);
    }, 900);
  };
  return (
    <Modal open={Boolean(exhibition)} onClose={close} labelledBy="detail-title" className="mt-(--top) mb-auto w-[min(100%-32px,840px)] overflow-hidden rounded-[10px] [--top:max(16px,50dvh-320px)] max-sm:w-full max-sm:rounded-b-none max-sm:[--top:32px]">
      {item && draft && (
        <div className="relative overflow-y-auto overscroll-contain max-sm:h-[calc(100dvh-32px)] max-sm:[scrollbar-gutter:stable] sm:grid sm:max-h-[calc(100dvh-var(--top)-16px)] sm:grid-cols-[minmax(0,3fr)_minmax(0,4fr)]">
          <div className="relative bg-wash max-sm:h-52">
            <img src={`/images/art/${item.art}.jpg`} alt={item.alt} width={item.width} height={item.height} className="absolute inset-0 size-full object-contain p-4 sm:max-h-[430px] sm:p-6" />
          </div>
          <div className="grid min-h-[430px] content-start gap-5 p-6 max-sm:min-h-0 max-sm:p-4">
            <div className="flex items-start gap-1">
              <div className="min-w-0 flex-1">
                <h2 id="detail-title" tabIndex={-1} className="outline-none text-[22px] leading-snug font-bold">{item.title}</h2>
                {reserving && <p className="text-[13px] text-muted">{item.venue}</p>}
              </div>
              <IconButton label="閉じる" disabled={sending} onClick={close} className="-mt-1.5 -mr-2.5 hover:bg-wash"><Icon name="close" /></IconButton>
            </div>
            {reserving ? (
              <ReservationForm key={item.id} exhibition={item} draft={draft} onChange={next => setDrafts(all => ({ ...all, [item.id]: next }))} onBack={() => setReserving(false)} sending={sending} onSend={send} />
            ) : (
              <>
                <dl className="grid grid-cols-[4em_1fr] gap-y-1.5">
                  <dt className="text-muted">会場</dt><dd>{item.venue}</dd>
                  <dt className="text-muted">会期</dt><dd>{period(item.start, item.end)}</dd>
                  <dt className="text-muted">料金</dt><dd>{priceText(item.price)}</dd>
                  <dt className="text-muted">作品</dt><dd>{item.alt}</dd>
                </dl>
                <p className="leading-relaxed">{item.description}</p>
                <div className="flex items-center gap-2">
                  <Button look="primary" onClick={() => setReserving(true)}>予約へ進む<Icon name="arrow" size={17} /></Button>
                  <SaveButton saved={saved.has(item.id)} onToggle={() => onSave(item.id)} />
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
