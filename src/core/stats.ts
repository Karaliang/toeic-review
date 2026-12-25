import type { Part } from '../content/schema.ts';
import { addDays } from './date.ts';
import type { Attempt, DailySession } from './types.ts';

export const RECENT_COUNT = 30;
export const MIN_ATTEMPTS = 10;

export function recentAccuracy(attempts: readonly Attempt[], part: Part): { count: number; accuracy: number } {
  const recent = attempts.filter((a) => a.part === part).sort((a, b) => b.at - a.at).slice(0, RECENT_COUNT);
  const correct = recent.filter((a) => a.correct).length;
  return { count: recent.length, accuracy: recent.length ? correct / recent.length : 0 };
}

/** 有做任何一題就算有練習。今天還沒練時,從昨天往回算,不會提早歸零。 */
export function practiceStreak(sessions: readonly DailySession[], today: string): number {
  const days = new Set(sessions.filter((s) => s.index > 0 || s.answered).map((s) => s.date));
  let day = days.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (days.has(day)) { n++; day = addDays(day, -1); }
  return n;
}
