'use client';
import { useId, useRef, type ComponentProps, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Icon } from './icon';

const buttonStyles = {
  primary: 'bg-accent text-white hover:bg-accent-deep disabled:bg-accent',
  plain: 'border border-edge bg-white hover:bg-wash',
};
export function Button({ look = 'plain', className, ...props }: ComponentProps<'button'> & { look?: keyof typeof buttonStyles }) {
  return <button type="button" className={cn('inline-flex h-10 items-center justify-center gap-2 rounded-md px-4 font-medium whitespace-nowrap max-sm:h-11', buttonStyles[look], className)} {...props} />;
}

/** When the last tip closed. Moving along a row of icons should not wait again at each one. */
let lastTip = 0;
/** An icon alone needs a name. It appears on hover and keyboard focus. */
export function IconButton({ label, className, children, ...props }: ComponentProps<'button'> & { label: string }) {
  const anchor = `--tip${useId().replace(/\W/g, '')}`;
  const tip = useRef<HTMLSpanElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = (delay: number) => { clearTimeout(timer.current); timer.current = setTimeout(() => tip.current?.isConnected && tip.current.showPopover(), performance.now() - lastTip < 300 ? 0 : delay); };
  const hide = () => { clearTimeout(timer.current); if (tip.current?.matches(':popover-open')) { lastTip = performance.now(); tip.current.hidePopover(); } };
  return (
    <>
      <button
        type="button" aria-label={label} className={cn('grid size-10 shrink-0 place-items-center rounded-md max-sm:size-11', className)} style={{ anchorName: anchor }}
        onPointerEnter={event => event.pointerType === 'mouse' && show(400)} onPointerLeave={hide}
        onFocus={event => event.currentTarget.matches(':focus-visible') && show(0)} onBlur={hide} onPointerDown={hide}
        {...props}
      >
        {children}
      </button>
      <span ref={tip} popover="manual" role="tooltip" className="tip rounded bg-ink px-2 py-1 text-[13px] leading-snug text-white" style={{ positionAnchor: anchor }}>{label}</span>
    </>
  );
}

export function Chip({ pressed, onPress, className, children }: { pressed: boolean; onPress: () => void; className?: string; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={pressed} onClick={onPress} className={cn('group/chip inline-flex h-10 shrink-0 items-center gap-1 rounded-md border border-line px-3 font-medium whitespace-nowrap hover:border-edge max-sm:px-2.5 aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent max-sm:h-11', className)}>
      <Icon name="plus" size={15} className="text-muted group-aria-pressed/chip:hidden" />
      <Icon name="check" size={15} className="hidden group-aria-pressed/chip:block" />
      {children}
    </button>
  );
}

export function Switch({ checked, onChange, className, children }: { checked: boolean; onChange: () => void; className?: string; children: ReactNode }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={onChange} className={cn('group/switch inline-flex h-10 shrink-0 items-center gap-2 font-medium whitespace-nowrap max-sm:h-11', className)}>
      <span className="flex h-6 w-10 rounded-full bg-[#aab2bd] p-[3px] group-aria-checked/switch:bg-accent">
        <span className="size-[18px] rounded-full bg-white group-aria-checked/switch:translate-x-4" />
      </span>
      {children}
    </button>
  );
}

const moves: Record<string, number> = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };
/** Moves through a set of radio-like items with the arrow keys. */
export function moveFocus(event: KeyboardEvent<HTMLElement>, selector: string) {
  const items = [...event.currentTarget.querySelectorAll<HTMLElement>(selector)];
  const index = items.indexOf(document.activeElement as HTMLElement);
  const step = moves[event.key];
  if (!step || index < 0) return;
  event.preventDefault();
  const next = items[(index + step + items.length) % items.length];
  next.focus();
  return next;
}

export function Segment<T extends string>({ label, options, value, onChange, icons, className }: { label: string; options: Record<T, string>; value: T; onChange: (value: T) => void; icons?: Partial<Record<T, ReactNode>>; className?: string }) {
  return (
    <div role="radiogroup" aria-label={label} onKeyDown={event => moveFocus(event, '[role=radio]')?.click()} className={cn('inline-flex shrink-0 rounded-lg bg-[#e9ecf0] p-[3px]', className)}>
      {(Object.keys(options) as T[]).map(key => (
        <button key={key} type="button" role="radio" aria-checked={key === value} tabIndex={key === value ? 0 : -1} onClick={() => onChange(key)} className="inline-flex h-[34px] items-center gap-1.5 rounded-md px-3 font-medium whitespace-nowrap text-muted hover:text-ink aria-checked:bg-white aria-checked:text-ink aria-checked:shadow-[0_1px_3px_#1d243030] max-sm:h-[38px]">
          {icons?.[key]}<span className={cn(icons && 'max-sm:sr-only')}>{options[key]}</span>
        </button>
      ))}
    </div>
  );
}

export function Select({ className, children, ...props }: ComponentProps<'select'>) {
  return (
    <span className={cn('relative inline-flex shrink-0', className)}>
      <select className="h-10 appearance-none rounded-md border border-edge bg-white pr-9 pl-3 font-medium hover:bg-wash max-sm:h-11" {...props}>{children}</select>
      <Icon name="down" size={16} className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2" />
    </span>
  );
}

export function Menu<T extends string>({ label, options, value, onChange, className }: { label: string; options: Record<T, string>; value: T; onChange: (value: T) => void; className?: string }) {
  const id = useId();
  const anchor = `--menu${id.replace(/\W/g, '')}`;
  const list = useRef<HTMLDivElement>(null);
  return (
    <>
      <button type="button" popoverTarget={id} aria-haspopup="menu" aria-label={`${label}：${options[value]}`} style={{ anchorName: anchor }} className={cn('inline-flex h-10 shrink-0 items-center gap-1.5 rounded-md border border-edge bg-white px-3 font-medium whitespace-nowrap hover:bg-wash max-sm:h-11', className)}>
        <Icon name="sort" size={16} />
        {/* As wide as the longest choice, so the controls beside it stay where they are. */}
        <span className="grid text-left">
          {(Object.keys(options) as T[]).map(key => <span key={key} className={cn('col-start-1 row-start-1', key !== value && 'invisible')}>{options[key]}</span>)}
        </span>
      </button>
      <div
        ref={list} id={id} popover="auto" role="menu" aria-label={label} style={{ positionAnchor: anchor }}
        onToggle={event => event.newState === 'open' && list.current?.querySelector<HTMLElement>('[aria-checked=true]')?.focus()}
        onKeyDown={event => moveFocus(event, '[role=menuitemradio]')}
        className="menu min-w-52 rounded-[10px] bg-white p-1.5 shadow-layer"
      >
        {(Object.keys(options) as T[]).map(key => (
          <button key={key} type="button" role="menuitemradio" aria-checked={key === value} tabIndex={-1} onClick={() => { onChange(key); list.current?.hidePopover(); }} className="group/item flex h-10 w-full items-center gap-3 rounded-md px-2.5 text-left hover:bg-wash focus-visible:bg-wash max-sm:h-11">
            <Icon name="check" size={16} className="invisible relative -top-px text-accent group-aria-checked/item:visible" />{options[key]}
          </button>
        ))}
      </div>
    </>
  );
}

const mark = 'pointer-events-none absolute inset-0 m-auto';
export function Checkbox({ className, children, ...props }: ComponentProps<'input'>) {
  return (
    <label className={cn('flex min-h-10 cursor-pointer items-center gap-2.5 max-sm:min-h-11', className)}>
      <span className="relative size-5 shrink-0">
        <input type="checkbox" className="peer block size-5 cursor-pointer appearance-none rounded-[5px] border-[1.5px] border-edge bg-white checked:border-accent checked:bg-accent" {...props} />
        <Icon name="check" size={14} className={cn(mark, 'text-white opacity-0 peer-checked:opacity-100 [stroke-width:3]')} />
      </span>
      {children}
    </label>
  );
}
export function Radio({ className, children, ...props }: ComponentProps<'input'>) {
  return (
    <label className={cn('flex h-11 cursor-pointer items-center gap-2.5 rounded-md border border-line px-3 hover:border-edge has-checked:border-accent has-checked:bg-accent-soft', className)}>
      <span className="relative size-5 shrink-0">
        <input type="radio" className="peer block size-5 cursor-pointer appearance-none rounded-full border-[1.5px] border-edge bg-white checked:border-accent" {...props} />
        <svg className={cn(mark, 'scale-0 text-accent peer-checked:scale-100')} viewBox="0 0 10 10" width="10" height="10" fill="currentColor" aria-hidden="true"><circle cx="5" cy="5" r="5" /></svg>
      </span>
      {children}
    </label>
  );
}
