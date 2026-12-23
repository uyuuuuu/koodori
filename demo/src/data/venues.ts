export type Facility = 'locker' | 'step' | 'cafe';
export interface Venue {
  /** Matches `venue` in the exhibitions. */
  name: string;
  /** Position on the map, from 0 to 100. */
  x: number;
  y: number;
  walk: number;
  opens: string;
  closes: string;
  /** Closes later on Fridays. */
  friday?: string;
  /** 0 is Sunday. */
  closed: number[];
  facilities: Facility[];
}
export const facilities: Record<Facility, string> = { locker: '荷物入れ', step: '段差なし', cafe: '喫茶' };

export const venues: Venue[] = [
  { name: '清澄展示室', x: 79, y: 56, walk: 6, opens: '10:00', closes: '18:00', friday: '20:00', closed: [1], facilities: ['locker', 'step'] },
  { name: '深川小展示室', x: 86, y: 66, walk: 4, opens: '10:30', closes: '17:30', closed: [1, 2], facilities: ['step'] },
  { name: '水路美術室', x: 90, y: 44, walk: 9, opens: '11:00', closes: '18:00', closed: [1], facilities: ['step', 'cafe'] },
  { name: '月島版画室', x: 74, y: 76, walk: 5, opens: '10:00', closes: '18:00', friday: '20:00', closed: [2], facilities: ['locker', 'step', 'cafe'] },
  { name: '新橋アート室', x: 60, y: 73, walk: 3, opens: '11:00', closes: '19:00', closed: [0], facilities: ['locker'] },
  { name: '雲間ギャラリー', x: 72, y: 24, walk: 8, opens: '11:00', closes: '18:00', closed: [1], facilities: ['step'] },
  { name: '北町アート室', x: 85, y: 20, walk: 11, opens: '10:00', closes: '17:00', closed: [3], facilities: [] },
  { name: '坂下ギャラリー', x: 38, y: 64, walk: 7, opens: '11:00', closes: '19:00', closed: [1], facilities: ['cafe'] },
  { name: '灯台ギャラリー', x: 30, y: 78, walk: 5, opens: '10:00', closes: '18:00', friday: '20:00', closed: [2], facilities: ['locker', 'step'] },
  { name: '神楽坂アート室', x: 45, y: 38, walk: 4, opens: '10:00', closes: '18:00', closed: [1], facilities: ['locker', 'step', 'cafe'] },
  { name: '目白ギャラリー', x: 32, y: 24, walk: 6, opens: '11:00', closes: '18:00', closed: [1], facilities: ['step'] },
  { name: '西荻小展示室', x: 12, y: 46, walk: 3, opens: '12:00', closes: '19:00', closed: [3, 4], facilities: ['cafe'] },
];

export const venueOf = (name: string) => venues.find(venue => venue.name === name)!;
export function hoursOn(venue: Venue, day: number) {
  if (venue.closed.includes(day)) return null;
  return `${venue.opens}〜${day === 5 && venue.friday ? venue.friday : venue.closes}`;
}
