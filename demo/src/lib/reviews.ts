import type { Review } from '../data/reviews.ts';

export const PER_PAGE = 3;
export const LIMIT = 120;
export const average = (reviews: Review[]) => reviews.reduce((sum, { stars }) => sum + stars, 0) / reviews.length;
/** From five stars down to one. */
export const spread = (reviews: Review[]) => [5, 4, 3, 2, 1].map(stars => ({ stars, count: reviews.filter(review => review.stars === stars).length }));
export const pageOf = (reviews: Review[], page: number) => reviews.slice((page - 1) * PER_PAGE, page * PER_PAGE);

export interface ReviewDraft { exhibition: string; stars: number; text: string; name: string }
export function reviewProblems({ stars, text }: ReviewDraft) {
  const found: { stars?: string; text?: string } = {};
  if (!stars) found.stars = '星を選んでください';
  if (!text.trim()) found.text = '感想を入力してください';
  else if ([...text].length > LIMIT) found.text = `${LIMIT}字までにしてください`;
  return found;
}
