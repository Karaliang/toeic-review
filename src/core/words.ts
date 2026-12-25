import { addDays } from './date.ts';
import type { Rating, WordState } from './types.ts';

export const BOX_DAYS = [1, 2, 4, 7, 14] as const;
export const MAX_BOX = 5;
export const MASTERED_BOX = 4;

function nextBox(current: number | undefined, rating: Rating): number {
  if (rating === 'no') return 1;
  if (current === undefined) return rating === 'yes' ? 3 : 1;
  return rating === 'yes' ? Math.min(current + 1, MAX_BOX) : current;
}

/** 首次作答與到期複習都用這個;同一次練習中的再次出現不可呼叫(不改變盒子)。 */
export function reviewWord(
  wordId: string, state: WordState | undefined, rating: Rating, today: string, examDate: string,
): WordState {
  const box = nextBox(state?.box, rating);
  let due = addDays(today, BOX_DAYS[box - 1]!);
  const dayBeforeExam = addDays(examDate, -1);
  if (due > dayBeforeExam && dayBeforeExam > today) due = dayBeforeExam;
  return { wordId, box, due, lastReviewed: today };
}
