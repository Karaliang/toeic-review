import type { DailySession } from './types.ts';

const REPEAT_AFTER = 5;

/** 目前的單字在這次練習中是否已出現過(再次出現只供練習,不改變盒子) */
export function isRepeat(session: DailySession): boolean {
  const current = session.items[session.index];
  return !!current && session.items.slice(0, session.index).some((i) => i.kind === current.kind && i.id === current.id);
}

/** 按「不會」時,隔幾項後再出現一次 */
export function scheduleRepeat(session: DailySession): DailySession {
  const current = session.items[session.index];
  if (!current || isRepeat(session)) return session;
  const items = [...session.items];
  items.splice(Math.min(session.index + 1 + REPEAT_AFTER, items.length), 0, current);
  return { ...session, items };
}

export function advance(session: DailySession): DailySession {
  const index = session.index + 1;
  const { answered: _, ...rest } = session;
  // completed 一旦為 true 就保留,「再練 5 分鐘」沒做完也不會變回未完成
  return { ...rest, index, completed: session.completed || index >= session.items.length };
}

export const isFinished = (s: DailySession) => s.index >= s.items.length;
