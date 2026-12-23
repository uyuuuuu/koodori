import type { MouseEvent } from 'react';
import type { Exhibition } from '@/data/exhibitions';
import { cn } from '@/lib/cn';
import { period } from '@/lib/dates';
import { endsSoon, priceText } from '@/lib/filters';
import { Icon } from './ui/icon';
import { IconButton } from './ui/controls';

export function SaveButton({ saved, onToggle, className }: { saved: boolean; onToggle: () => void; className?: string }) {
  return (
    <IconButton label={saved ? '保存を外す' : '保存する'} aria-pressed={saved} onClick={onToggle} className={cn('group/save hover:text-accent aria-pressed:text-accent', className)}>
      <Icon name="heart" size={20} className="group-aria-pressed/save:fill-current" />
    </IconButton>
  );
}

/** Opens in place on a normal click. A modified click still opens a new tab. */
export function DetailLink({ exhibition, onOpen }: { exhibition: Exhibition; onOpen: (id: string) => void }) {
  const open = (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onOpen(exhibition.id);
  };
  return <a href={`?show=${exhibition.id}`} aria-haspopup="dialog" onClick={open} className="stretched decoration-1 underline-offset-4 group-hover/item:underline">{exhibition.title}</a>;
}

export interface ItemProps {
  exhibition: Exhibition;
  saved: boolean;
  onSave: (id: string) => void;
  onOpen: (id: string) => void;
}

export function ExhibitionCard({ exhibition, saved, onSave, onOpen }: ItemProps) {
  const { id, art, width, height, alt, venue, start, end, price } = exhibition;
  return (
    <article className="group/item relative flex flex-col">
      <div className="flex items-end sm:h-[262px]">
        <div className="w-full overflow-hidden rounded-[3px]">
          <img src={`/images/art/${art}.jpg`} width={width} height={height} alt={alt} className="block h-auto w-full object-cover object-[50%_20%] sm:max-h-[262px]" />
        </div>
      </div>
      <div className="mt-2.5 flex items-start gap-2">
        <div className="min-w-0 flex-1">
          {endsSoon(exhibition) && <p className="text-[13px] font-medium text-warn">まもなく終了</p>}
          <h2 className="text-base leading-snug font-bold"><DetailLink exhibition={exhibition} onOpen={onOpen} /></h2>
          <p className="text-[13px] text-muted">{venue}</p>
        </div>
        <SaveButton saved={saved} onToggle={() => onSave(id)} className="z-1 -mt-1.5 -mr-2" />
      </div>
      <p className="mt-0.5 flex justify-between gap-3 text-[13px]"><span>{period(start, end)}</span><span className="font-medium">{priceText(price)}</span></p>
    </article>
  );
}
