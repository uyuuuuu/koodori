import { areas, exhibitions, kinds, type Area, type Exhibition, type Kind } from '../data/exhibitions.ts';
import { addMonths, daysBetween, monthOf, TODAY } from './dates.ts';

export const periods = { all: 'すべて', now: '開催中', soon: 'これから' } as const;
export const sorts = { ending: '終了が近い順', starting: '始まる日が近い順', cheap: '安い順' } as const;
export const views = { list: '一覧', schedule: '会期' } as const;

export interface Filters {
  period: keyof typeof periods;
  kinds: Kind[];
  free: boolean;
  area: Area | 'all';
  query: string;
  sort: keyof typeof sorts;
  view: keyof typeof views;
  month: string;
  show: string | null;
}

export const isOpen = ({ start, end }: Exhibition) => start <= TODAY && TODAY <= end;
export const endsSoon = (exhibition: Exhibition) => isOpen(exhibition) && daysBetween(TODAY, exhibition.end) <= 2;
export const priceText = (price: number) => price ? `${price.toLocaleString('ja-JP')}円` : '無料';

export const firstMonth = exhibitions.map(item => monthOf(item.start)).sort()[0];
export const lastMonth = exhibitions.map(item => monthOf(item.end)).sort().at(-1)!;

const oneOf = <T extends string>(options: Record<T, unknown>, value: string | null, fallback: T) => value && Object.hasOwn(options, value) ? value as T : fallback;

/** Unknown values in a shared or edited URL fall back to the defaults. */
export function readFilters(params: URLSearchParams): Filters {
  const month = params.get('month') ?? '';
  const show = params.get('show');
  return {
    period: oneOf(periods, params.get('period'), 'all'),
    kinds: (Object.keys(kinds) as Kind[]).filter(kind => params.get('kind')?.split(',').includes(kind)),
    free: params.get('free') === '1',
    area: oneOf({ ...areas, all: '' }, params.get('area'), 'all'),
    query: params.get('q') ?? '',
    sort: oneOf(sorts, params.get('sort'), 'ending'),
    view: oneOf(views, params.get('view'), 'list'),
    month: /^\d{4}-(0[1-9]|1[0-2])$/.test(month) && month >= firstMonth && month <= lastMonth ? month : monthOf(TODAY),
    show: exhibitions.some(item => item.id === show) ? show : null,
  };
}

/** Default values are left out of the URL. */
export function writeFilters(filters: Filters) {
  const params = new URLSearchParams();
  if (filters.period !== 'all') params.set('period', filters.period);
  if (filters.kinds.length) params.set('kind', filters.kinds.join(','));
  if (filters.free) params.set('free', '1');
  if (filters.area !== 'all') params.set('area', filters.area);
  if (filters.query) params.set('q', filters.query);
  if (filters.sort !== 'ending') params.set('sort', filters.sort);
  if (filters.view !== 'list') params.set('view', filters.view);
  if (filters.month !== monthOf(TODAY)) params.set('month', filters.month);
  if (filters.show) params.set('show', filters.show);
  return params;
}

const compare: Record<Filters['sort'], (a: Exhibition, b: Exhibition) => number> = {
  ending: (a, b) => a.end.localeCompare(b.end),
  // Exhibitions that are already open count as starting today.
  starting: (a, b) => (a.start > TODAY ? a.start : TODAY).localeCompare(b.start > TODAY ? b.start : TODAY) || a.end.localeCompare(b.end),
  cheap: (a, b) => a.price - b.price || a.end.localeCompare(b.end),
};

export function findExhibitions(filters: Filters, items = exhibitions) {
  const words = filters.query.normalize('NFKC').toLowerCase().split(/\s+/).filter(Boolean);
  return items.filter(item => {
    const text = `${item.title} ${item.venue} ${item.alt}`.normalize('NFKC').toLowerCase();
    return (filters.period === 'all' || (filters.period === 'now' ? isOpen(item) : item.start > TODAY))
      && (!filters.kinds.length || filters.kinds.includes(item.kind))
      && (!filters.free || item.price === 0)
      && (filters.area === 'all' || filters.area === item.area)
      && words.every(word => text.includes(word));
  }).sort(compare[filters.sort]);
}

export const inMonth = (month: string) => (item: Exhibition) => item.start < `${addMonths(month, 1)}-01` && item.end >= `${month}-01`;
