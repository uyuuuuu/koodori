'use client';
import { useState } from 'react';
import { exhibitions } from '@/data/exhibitions';
import { period } from '@/lib/dates';
import { useNotices } from '@/lib/browser-state';
import { SaveButton } from './exhibition-card';
import { Button, IconButton, Switch } from './ui/controls';
import { Icon } from './ui/icon';
import { Modal } from './ui/modal';

const notices = { ending: '終了の3日前', vacancy: '空きが出たとき', fresh: '新しい展覧会' };

export function SavedDrawer({ open, onClose, saved, onSave, onOpen }: { open: boolean; onClose: () => void; saved: Set<string>; onSave: (id: string) => void; onOpen: (id: string) => void }) {
  // The list is fixed while the drawer is open, so an exhibition can be saved again after removing it.
  const [listed, setListed] = useState<string[]>([]);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) { setWasOpen(open); if (open) setListed([...saved]); }
  const [chosen, toggle] = useNotices();
  const items = exhibitions.filter(({ id }) => listed.includes(id)).sort((a, b) => a.end.localeCompare(b.end));
  return (
    <Modal open={open} onClose={onClose} labelledBy="saved-title" className="mr-0 h-dvh w-[400px] max-sm:w-full">
      <div className="flex h-full flex-col overflow-y-auto overscroll-contain">
        <div className="flex items-center justify-between py-3 pr-3 pl-5">
          <h2 id="saved-title" tabIndex={-1} className="outline-none text-lg font-bold">保存した展覧会</h2>
          <IconButton label="閉じる" onClick={onClose} className="hover:bg-wash"><Icon name="close" /></IconButton>
        </div>
        {items.length ? (
          <ul className="px-5">
            {items.map(item => (
              <li key={item.id} className="relative flex items-center gap-3 border-t border-line py-3">
                <img src={`/images/art/${item.art}.jpg`} alt="" width={64} height={52} className="h-[52px] w-16 shrink-0 rounded-[3px] object-cover" />
                <div className="min-w-0 flex-1">
                  <button type="button" onClick={() => onOpen(item.id)} className="stretched block text-left leading-snug font-bold">{item.title}</button>
                  <p className="text-[13px] text-muted">{period(item.start, item.end)}</p>
                </div>
                <SaveButton saved={saved.has(item.id)} onToggle={() => onSave(item.id)} className="z-1 -mr-2.5" />
              </li>
            ))}
          </ul>
        ) : (
          <div className="grid justify-items-center gap-4 px-5 py-14">
            <p>保存した展覧会はありません</p>
            <Button onClick={onClose}>展覧会を見る</Button>
          </div>
        )}
        <section className="mt-auto bg-wash px-5 py-4">
          <h3 className="text-[13px] font-bold">お知らせ</h3>
          {(Object.keys(notices) as (keyof typeof notices)[]).map(key => (
            <Switch key={key} checked={chosen.has(key)} onChange={() => toggle(key)} className="w-full flex-row-reverse justify-between">{notices[key]}</Switch>
          ))}
        </section>
      </div>
    </Modal>
  );
}
