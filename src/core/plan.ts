import type { Part, QuestionSet, Word } from '../content/schema.ts';
import { addDays, daysBetween } from './date.ts';
import { shuffle } from './random.ts';
import { MIN_ATTEMPTS, recentAccuracy } from './stats.ts';
import type { Attempt, DailyMinutes, MistakeState, SessionItem, WordState } from './types.ts';

export const REVIEW_WORD_SECONDS = 8;
export const NEW_WORD_SECONDS = 25;
export const SET_SECONDS: Record<Part, number> = { 2: 25, 3: 150, 4: 150, 5: 30, 6: 150, 7: 180 };
const EXAM_QUESTIONS: Record<Part, number> = { 2: 25, 3: 39, 4: 30, 5: 30, 6: 16, 7: 54 };
const PARTS: readonly Part[] = [2, 3, 4, 5, 6, 7];
const LISTENING: ReadonlySet<Part> = new Set<Part>([2, 3, 4]);
const NEW_WORDS: Record<DailyMinutes, number> = { 10: 5, 20: 10, 30: 15 };
const DEFAULT_ACCURACY = 0.6;

export interface PlanInput {
  today: string;
  examDate: string | null;
  words: readonly Word[];
  sets: readonly QuestionSet[];
  wordStates: readonly WordState[];
  mistakes: readonly MistakeState[];
  attempts: readonly Attempt[];
  flagged: ReadonlySet<string>;
  excludeListening?: boolean;
}

export interface Plan { items: SessionItem[]; seconds: number }

/** 還沒決定考試日期時,以今天起 8 週計算 */
export const effectiveExamDate = (examDate: string | null, today: string) => examDate ?? addDays(today, 56);

export function buildDailyPlan(input: PlanInput & { dailyMinutes: DailyMinutes }): Plan {
  const untilExam = daysBetween(input.today, effectiveExamDate(input.examDate, input.today));
  const nearExam = untilExam >= 0 && untilExam <= 7;
  return build(input, input.dailyMinutes * 60, nearExam ? 0 : NEW_WORDS[input.dailyMinutes], new Set());
}

/** 「再練 5 分鐘」:不加新單字,也不重複今天清單裡已有的項目 */
export function buildExtraPlan(input: PlanInput, already: readonly SessionItem[]): Plan {
  return build(input, 300, 0, new Set(already.map((i) => i.id)));
}

function build(input: PlanInput, budget: number, newWordCount: number, exclude: ReadonlySet<string>): Plan {
  const { today } = input;
  let used = 0;

  // 單字:到期的先,再加新的
  const wordById = new Map(input.words.map((w) => [w.id, w]));
  const dueWords = input.wordStates
    .filter((s) => s.due <= today && wordById.has(s.wordId) && !exclude.has(s.wordId))
    .sort((a, b) => a.due.localeCompare(b.due) || a.wordId.localeCompare(b.wordId))
    .slice(0, Math.floor((budget * 0.35) / REVIEW_WORD_SECONDS))
    .map((s) => s.wordId);
  used += dueWords.length * REVIEW_WORD_SECONDS;

  const seenWords = new Set(input.wordStates.map((s) => s.wordId));
  const newWords = input.words
    .filter((w) => !seenWords.has(w.id) && !exclude.has(w.id))
    .sort((a, b) => a.level - b.level || a.id.localeCompare(b.id))
    .slice(0, newWordCount)
    .map((w) => w.id);
  used += newWords.length * NEW_WORD_SECONDS;

  // 題目
  const usable = input.sets
    .filter((s) => !input.flagged.has(s.id) && !exclude.has(s.id) && !(input.excludeListening && LISTENING.has(s.part)))
    .sort((a, b) => a.id.localeCompare(b.id));
  const setById = new Map(usable.map((s) => [s.id, s]));
  const chosen: Record<Part, string[]> = { 2: [], 3: [], 4: [], 5: [], 6: [], 7: [] };
  const picked = new Set<string>();
  const seconds: Record<Part, number> = { 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 };
  let setSeconds = 0;
  const add = (set: QuestionSet) => {
    const cost = SET_SECONDS[set.part];
    chosen[set.part].push(set.id);
    picked.add(set.id);
    seconds[set.part] += cost;
    setSeconds += cost;
    used += cost;
  };

  // 到期錯題,上限為預算的 20%
  const dueMistakes = input.mistakes
    .filter((m) => m.due <= today)
    .sort((a, b) => a.due.localeCompare(b.due) || a.setId.localeCompare(b.setId));
  for (const m of dueMistakes) {
    const set = setById.get(m.setId);
    if (set && setSeconds + SET_SECONDS[set.part] <= budget * 0.2) add(set);
  }

  // 依弱點比重填滿剩餘時間
  const queues = candidateQueues(input, usable, picked);
  const weight = (part: Part) => {
    const { count, accuracy } = recentAccuracy(input.attempts, part);
    return EXAM_QUESTIONS[part] * (1.5 - (count < MIN_ATTEMPTS ? DEFAULT_ACCURACY : accuracy));
  };
  const weights = new Map(PARTS.filter((p) => queues[p].length > 0).map((p) => [p, weight(p)]));
  const totalWeight = [...weights.values()].reduce((a, b) => a + b, 0);
  for (;;) {
    let best: Part | undefined;
    let bestGap = -Infinity;
    for (const [part, w] of weights) {
      if (queues[part].length === 0 || used + SET_SECONDS[part] > budget) continue;
      const gap = w / totalWeight - (setSeconds ? seconds[part] / setSeconds : 0);
      if (gap > bestGap) { best = part; bestGap = gap; }
    }
    if (best === undefined) break;
    add(queues[best].shift()!);
  }

  const items: SessionItem[] = [
    ...[...dueWords, ...newWords].map((id) => ({ kind: 'word' as const, id })),
    ...PARTS.flatMap((p) => chosen[p]).map((id) => ({ kind: 'set' as const, id })),
  ];
  return { items, seconds: used };
}

/** 每個 Part 的候選題,依「沒做過 → 最久沒做」排序 */
function candidateQueues(input: PlanInput, usable: readonly QuestionSet[], picked: ReadonlySet<string>) {
  const lastDone = new Map<string, string>();
  for (const a of input.attempts) {
    const prev = lastDone.get(a.setId);
    if (!prev || a.date > prev) lastDone.set(a.setId, a.date);
  }
  // 還沒到期的錯題不提前出現,以免打亂間隔
  const waiting = new Set(input.mistakes.filter((m) => m.due > input.today).map((m) => m.setId));
  const queues: Record<Part, QuestionSet[]> = { 2: [], 3: [], 4: [], 5: [], 6: [], 7: [] };
  for (const part of PARTS) {
    // 7 天內做過的自然排在最後:同一 Part 還有其他題時不會選到,用完了才放寬限制
    queues[part] = shuffle(
      usable.filter((s) => s.part === part && !picked.has(s.id) && !waiting.has(s.id)),
      `${input.today}:${part}`,
    ).sort((a, b) => (lastDone.get(a.id) ?? '').localeCompare(lastDone.get(b.id) ?? ''));
  }
  return queues;
}
