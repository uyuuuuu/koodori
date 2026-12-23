'use client';
import { useState } from 'react';
import { closeUps } from '@/data/close-ups';
import { exhibitions } from '@/data/exhibitions';
import { Button, IconButton } from './ui/controls';
import { Icon } from './ui/icon';
import { Modal } from './ui/modal';

const works = closeUps.map(cut => ({ ...cut, item: exhibitions.find(({ id }) => id === cut.id)! }));
type Work = (typeof works)[number];

function Cut({ item, x, y, size }: Work) {
  const width = 100 / size;
  return <img src={`/images/art/${item.art}.jpg`} alt="" className="absolute max-w-none" style={{ width: `${width}%`, left: `${-x * width}%`, top: `${-y * width * item.height / item.width}%` }} />;
}

export function CloseUps({ onOpen }: { onOpen: (id: string) => void }) {
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(false);
  const work = works[at];
  const move = (step: number) => setAt((at + step + works.length) % works.length);
  return (
    <section id="works" aria-labelledby="works-title" className="mt-20 scroll-mt-16 bg-ink py-14 text-white max-sm:py-10">
      <div className="page">
        <h2 id="works-title" className="text-xl font-bold">一部分から見る</h2>
        <p className="mt-1 text-[#c3cad5]">押すと、どの絵の一部か分かります</p>
        <ul className="mt-6 grid grid-cols-6 gap-4 max-lg:grid-cols-3 max-sm:grid-cols-2 max-sm:gap-3">
          {works.map((cut, i) => (
            <li key={cut.id}>
              <button type="button" aria-haspopup="dialog" aria-label={`絵の一部 ${i + 1}`} onClick={() => { setAt(i); setOpen(true); }} className="relative block aspect-square w-full overflow-hidden rounded-[3px] focus-visible:outline-white"><Cut {...cut} /></button>
            </li>
          ))}
        </ul>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} labelledBy="work-title" className="w-[min(100%-32px,880px)] overflow-y-auto rounded-[10px] max-sm:max-h-[calc(100dvh-32px)]">
        <div className="grid grid-cols-[1fr_300px] max-md:grid-cols-1" onKeyDown={event => { const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]; if (step) move(step); }}>
          <div className="grid h-[560px] place-items-center bg-wash p-6 max-md:h-[min(52dvh,420px)] max-md:p-4">
            <div className="relative max-h-full" style={{ aspectRatio: `${work.item.width} / ${work.item.height}`, width: `min(100%, ${work.item.width / work.item.height} * (min(560px, 100dvh) - 48px))` }}>
              <img key={work.id} src={`/images/art/${work.item.art}.jpg`} alt={work.item.alt} className="size-full rounded-[3px]" />
              <span aria-hidden="true" className="absolute border-2 border-white shadow-[0_0_0_1.5px_#1d2430]" style={{ left: `${work.x * 100}%`, top: `${work.y * 100}%`, width: `${work.size * 100}%`, aspectRatio: 1 }} />
            </div>
          </div>
          <div className="flex flex-col p-5">
            <div className="-mt-2 -mr-2 flex justify-end"><IconButton label="閉じる" onClick={() => setOpen(false)} className="hover:bg-wash"><Icon name="close" /></IconButton></div>
            <h2 id="work-title" tabIndex={-1} className="mt-1 text-lg leading-snug font-bold outline-none">{work.item.alt}</h2>
            <p className="mt-2 min-h-[4.8em]">{work.note}</p>
            <Button onClick={() => { setOpen(false); onOpen(work.id); }} className="mt-4 self-start">展覧会を見る<Icon name="arrow" size={17} /></Button>
            <div className="mt-auto flex items-center gap-1 pt-6">
              <IconButton label="前の絵" onClick={() => move(-1)} className="-ml-2.5 hover:bg-wash"><Icon name="left" /></IconButton>
              <span className="min-w-12 text-center tabular-nums [text-box:trim-both_cap_alphabetic]" aria-live="polite">{at + 1} / {works.length}</span>
              <IconButton label="次の絵" onClick={() => move(1)} className="hover:bg-wash"><Icon name="right" /></IconButton>
            </div>
          </div>
        </div>
      </Modal>
    </section>
  );
}
