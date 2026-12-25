import { expect, test } from 'vitest';
import { advance, isFinished, isRepeat, scheduleRepeat } from './session.ts';
import { practiceStreak } from './stats.ts';
import type { DailySession } from './types.ts';

const session = (ids: string[], index = 0): DailySession => ({
  date: '2027-01-10', items: ids.map((id) => ({ kind: 'word', id })), index, completed: false,
});
const ids = (s: DailySession) => s.items.map((i) => i.id).join('');

test('不會的單字隔 5 項再出現,而且只多一次', () => {
  let s = scheduleRepeat(session([...'abcdefgh']));
  expect(ids(s)).toBe('abcdefagh');
  s = { ...s, index: 6 };
  expect(isRepeat(s)).toBe(true);
  expect(ids(scheduleRepeat(s))).toBe('abcdefagh');
});

test('剩餘項目不夠時放在最後', () => expect(ids(scheduleRepeat(session([...'abc'], 2)))).toBe('abcc'));

test('做完最後一項才算完成,且清除作答狀態', () => {
  const s = advance({ ...session(['a', 'b'], 1), answered: { choiceId: 'c1' } });
  expect(s.completed).toBe(true);
  expect(s.answered).toBeUndefined();
  expect(isFinished(s)).toBe(true);
  expect(advance(session(['a', 'b'])).completed).toBe(false);
});

test('連續天數:今天還沒練也不會歸零,中斷就重算', () => {
  const on = (date: string, index = 1) => ({ ...session(['a', 'b'], index), date });
  const past = [on('2027-01-06'), on('2027-01-08'), on('2027-01-09')];
  expect(practiceStreak(past, '2027-01-10')).toBe(2);
  expect(practiceStreak([...past, on('2027-01-10')], '2027-01-10')).toBe(3);
  expect(practiceStreak([...past, on('2027-01-10', 0)], '2027-01-10')).toBe(2);
  expect(practiceStreak(past, '2027-01-12')).toBe(0);
});
