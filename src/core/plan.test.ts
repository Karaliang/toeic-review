import { describe, expect, test } from 'vitest';
import type { Part, QuestionSet, Word } from '../content/schema.ts';
import { addDays } from './date.ts';
import { buildDailyPlan, buildExtraPlan, SET_SECONDS, type PlanInput } from './plan.ts';
import type { Attempt, DailyMinutes, WordState } from './types.ts';

const today = '2027-01-10';
const id4 = (n: number) => String(n).padStart(4, '0');
const words = Array.from({ length: 150 }, (_, i) => ({ id: `w-${id4(i + 1)}`, level: (i % 3) + 1 }) as Word);
const makeSets = (part: Part, n: number) =>
  Array.from({ length: n }, (_, i) => ({ id: `p${part}-${id4(i + 1)}`, part }) as QuestionSet);
const p5 = makeSets(5, 60);
const mixed = [...makeSets(2, 40), ...makeSets(3, 10), ...makeSets(4, 10), ...p5, ...makeSets(6, 6), ...makeSets(7, 10)];

const base = (over: Partial<PlanInput> = {}): PlanInput => ({
  today, examDate: '2027-03-01', words, sets: p5, wordStates: [], mistakes: [], attempts: [], flagged: new Set(), ...over,
});
const plan = (over: Partial<PlanInput> = {}, dailyMinutes: DailyMinutes = 20) => buildDailyPlan({ ...base(over), dailyMinutes });
const attempt = (setId: string, date: string, correct = true, at = 0): Attempt => ({
  questionId: setId, setId, part: Number(setId[1]) as Part, tags: [], choiceId: 'c1', correct, seconds: 10, replayed: false, date, at,
});
const setIds = (p: { items: { kind: string; id: string }[] }) => p.items.filter((i) => i.kind === 'set').map((i) => i.id);
const wordIds = (p: { items: { kind: string; id: string }[] }) => p.items.filter((i) => i.kind === 'word').map((i) => i.id);
const dueStates = (n: number): WordState[] =>
  Array.from({ length: n }, (_, i) => ({ wordId: `w-${id4(i + 1)}`, box: 1, due: addDays(today, -i), lastReviewed: today }));

describe('今日清單', () => {
  test('相同輸入得到相同清單,且不受輸入順序影響', () => {
    expect(plan()).toEqual(plan());
    expect(plan({ sets: [...p5].reverse(), words: [...words].reverse() })).toEqual(plan());
  });

  test.each([10, 20, 30] as const)('%i 分鐘:總時間不超過預算、項目不重複', (m) => {
    for (const sets of [p5, mixed]) {
      const p = plan({ sets, wordStates: dueStates(100), mistakes: p5.slice(0, 20).map((s) => ({ setId: s.id, due: today, streak: 0 })) }, m);
      expect(p.seconds).toBeLessThanOrEqual(m * 60);
      expect(m * 60 - p.seconds).toBeLessThan(30); // 填滿到放不下一題
      expect(new Set(p.items.map((i) => i.id)).size).toBe(p.items.length);
    }
  });

  test('新單字數量與難度順序', () => {
    expect([10, 20, 30].map((m) => wordIds(plan({}, m as DailyMinutes)).length)).toEqual([5, 10, 15]);
    expect(wordIds(plan({}, 10))).toEqual(['w-0001', 'w-0004', 'w-0007', 'w-0010', 'w-0013']);
  });

  test('到期單字最早到期優先,上限為預算 35%', () => {
    const ids = wordIds(plan({ wordStates: dueStates(100), examDate: '2027-01-12' }, 10));
    expect(ids.length).toBe(26); // floor(600 × 0.35 / 8)
    expect(ids[0]).toBe('w-0100');
  });

  test('考前 7 天內不加新單字;考試當天也不加;未定日期照常', () => {
    expect(wordIds(plan({ examDate: '2027-01-18' }))).toHaveLength(10);
    expect(wordIds(plan({ examDate: '2027-01-17' }))).toHaveLength(0);
    expect(wordIds(plan({ examDate: today }))).toHaveLength(0);
    expect(wordIds(plan({ examDate: null }))).toHaveLength(10);
  });

  test('到期錯題上限為預算 20%,未到期的不出現', () => {
    const mistakes = p5.map((s, i) => ({ setId: s.id, due: i < 30 ? addDays(today, -i) : addDays(today, 1), streak: 0 }));
    const attempts = p5.map((s) => attempt(s.id, addDays(today, -1)));
    const ids = setIds(plan({ mistakes, attempts }));
    expect(ids.slice(0, 8)).toEqual(Array.from({ length: 8 }, (_, i) => `p5-${id4(30 - i)}`)); // 240 秒 / 30
    expect(ids.every((id) => Number(id.slice(3)) <= 30)).toBe(true);
  });

  test('沒做過的優先,其次最久沒做;用完才放寬 7 天限制', () => {
    const attempts = p5.slice(0, 50).map((s, i) => attempt(s.id, addDays(today, i < 5 ? -20 : -2)));
    const ids = setIds(plan({ attempts }));
    expect(new Set(ids.slice(0, 10))).toEqual(new Set(p5.slice(50).map((s) => s.id)));
    expect(new Set(ids.slice(10, 15))).toEqual(new Set(p5.slice(0, 5).map((s) => s.id)));
    expect(ids.length).toBe(31);
  });

  test('排除已標記的題目,忽略已刪除的內容', () => {
    const p = plan({
      flagged: new Set(p5.slice(1).map((s) => s.id)),
      mistakes: [{ setId: 'p5-9999', due: today, streak: 0 }],
      wordStates: [{ wordId: 'w-9999', box: 1, due: today, lastReviewed: today }],
    });
    expect(setIds(p)).toEqual(['p5-0001']);
    expect(wordIds(p)).not.toContain('w-9999');
  });

  test('單字在前,同一 Part 排在一起', () => {
    const p = plan({ sets: mixed }, 30);
    const keys = p.items.map((i) => (i.kind === 'word' ? 0 : Number(i.id[1])));
    expect(keys).toEqual([...keys].sort());
  });

  test('不方便聽時沒有聽力題,時間由閱讀補足', () => {
    const p = plan({ sets: mixed, excludeListening: true });
    expect(setIds(p).some((id) => /^p[234]/.test(id))).toBe(false);
    expect(1200 - p.seconds).toBeLessThan(30);
  });

  test('某 Part 正確率下降後占比上升', () => {
    const share = (correct: boolean) => {
      const attempts = mixed.filter((s) => s.part === 5).slice(0, 30).map((s, i) => attempt(s.id, addDays(today, -1), correct, i));
      const ids = setIds(plan({ sets: mixed, attempts }, 30));
      const time = (list: string[]) => list.reduce((n, id) => n + SET_SECONDS[Number(id[1]) as Part], 0);
      return time(ids.filter((id) => id.startsWith('p5'))) / time(ids);
    };
    expect(share(false)).toBeGreaterThan(share(true));
  });
});

test('再練 5 分鐘:不加新單字、不重複今天的題目', () => {
  const daily = plan();
  const extra = buildExtraPlan(base(), daily.items);
  expect(wordIds(extra)).toHaveLength(0);
  expect(extra.items).toHaveLength(10);
  expect(extra.items.some((i) => daily.items.some((d) => d.id === i.id))).toBe(false);
});
