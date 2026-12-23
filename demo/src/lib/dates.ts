/** The demo stays on this day. With the real date, every exhibition would soon be over. */
export const TODAY = '2027-01-09';

const DAY = 86_400_000;
const WEEK = '日月火水木金土';
const parse = (day: string) => new Date(`${day}T00:00:00Z`);
const text = (date: Date) => date.toISOString().slice(0, 10);

export const addDays = (day: string, count: number) => text(new Date(parse(day).getTime() + count * DAY));
export const daysBetween = (from: string, to: string) => Math.round((parse(to).getTime() - parse(from).getTime()) / DAY);
export const weekday = (day: string) => parse(day).getUTCDay();
export const weekdayName = (day: string) => WEEK[weekday(day)];
export const dayNumber = (day: string) => Number(day.slice(8));
export const shortDate = (day: string) => `${Number(day.slice(5, 7))}/${dayNumber(day)}（${weekdayName(day)}）`;
export const period = (start: string, end: string) => start === end ? shortDate(start) : `${shortDate(start)}〜${shortDate(end)}`;

export const monthOf = (day: string) => day.slice(0, 7);
export const monthName = (month: string) => `${month.slice(0, 4)}年${Number(month.slice(5))}月`;
export function addMonths(month: string, count: number) {
  const date = parse(`${month}-01`);
  date.setUTCMonth(date.getUTCMonth() + count);
  return monthOf(text(date));
}
export function daysIn(month: string) {
  const first = `${month}-01`;
  return Array.from({ length: daysBetween(first, `${addMonths(month, 1)}-01`) }, (_, i) => addDays(first, i));
}
