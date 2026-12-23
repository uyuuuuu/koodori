export interface Stop {
  id: string;
  arrive: string;
  /** Minutes in the exhibition, and on foot to the next one. */
  stay: number;
  walk?: number;
}
const fields = { id: 'fields', arrive: '10:00', stay: 45, walk: 15 }, harvest = { id: 'harvest', arrive: '11:00', stay: 40, walk: 20 };
const toledo = { id: 'toledo', arrive: '13:00', stay: 40, walk: 35 }, wave = { id: 'wave', arrive: '14:15', stay: 50, walk: 25 };

/** Every stop is open on the day the demo stays on. The gap before 13:00 is for lunch. */
export const courses = {
  short: { name: '2時間', stops: [fields, { ...harvest, walk: undefined }] },
  half: { name: '半日', stops: [fields, harvest, { ...toledo, walk: undefined }] },
  day: { name: '1日', stops: [fields, harvest, toledo, wave, { id: 'stories', arrive: '15:30', stay: 50 }] },
} satisfies Record<string, { name: string; stops: Stop[] }>;
export type CourseId = keyof typeof courses;
