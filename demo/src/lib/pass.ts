import { exhibitions } from '../data/exhibitions.ts';

const paid = exhibitions.filter(item => item.price > 0);
/** Rounded to 10 yen, because it is only a guide. */
export const AVERAGE = Math.round(paid.reduce((sum, item) => sum + item.price, 0) / paid.length / 10) * 10;
export const PASS = 2800;
export const MOST = paid.length;
export const passSaving = (count: number) => AVERAGE * count - PASS;
