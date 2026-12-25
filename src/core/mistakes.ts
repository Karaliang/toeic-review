import { addDays } from './date.ts';
import type { MistakeState } from './types.ts';

/** 題組以整組計算。回傳 undefined 表示不在(或移出)錯題清單。 */
export function reviewMistake(
  setId: string, state: MistakeState | undefined, allCorrect: boolean, today: string,
): MistakeState | undefined {
  if (!allCorrect) return { setId, due: addDays(today, 1), streak: 0 };
  if (!state || state.streak >= 1) return undefined;
  return { setId, due: addDays(today, 3), streak: 1 };
}
