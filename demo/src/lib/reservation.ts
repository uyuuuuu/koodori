import type { Exhibition } from '../data/exhibitions.ts';
import { TODAY } from './dates.ts';

export const times = ['10:00', '13:00', '16:00'];
export const extras = { audio: { label: '音声ガイド', price: 300 }, catalogue: { label: '図録', price: 1200 } };
export const MOST = 6;

export interface Draft {
  date: string;
  time: string;
  count: number;
  audio: boolean;
  catalogue: boolean;
  email: string;
}
export const firstDate = ({ start }: Exhibition) => start > TODAY ? start : TODAY;
export const newDraft = (exhibition: Exhibition): Draft => ({ date: firstDate(exhibition), time: times[0], count: 1, audio: false, catalogue: false, email: '' });

export const total = ({ price }: Exhibition, draft: Draft) => (price + (draft.audio ? extras.audio.price : 0) + (draft.catalogue ? extras.catalogue.price : 0)) * draft.count;

export function problems(exhibition: Exhibition, { date, email }: Draft) {
  const found: { date?: string; email?: string } = {};
  if (!date || date < firstDate(exhibition) || date > exhibition.end) found.date = '会期中の日付を選んでください';
  if (!email.trim()) found.email = 'メールアドレスを入力してください';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) found.email = '「name@example.com」の形で入力してください';
  return found;
}
