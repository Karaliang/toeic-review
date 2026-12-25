import { SETS, setById, WORDS, wordById } from '../content/index.ts';
import type { QuestionSet } from '../content/schema.ts';
import { reviewMistake } from '../core/mistakes.ts';
import { buildDailyPlan, buildExtraPlan, effectiveExamDate, type Plan, type PlanInput } from '../core/plan.ts';
import { advance, isRepeat, scheduleRepeat } from '../core/session.ts';
import { practiceStreak } from '../core/stats.ts';
import type { Attempt, DailySession, Rating, Settings } from '../core/types.ts';
import { reviewWord } from '../core/words.ts';
import { db } from './db.ts';

export async function loadSettings(): Promise<Settings | undefined> {
  const row = await db.settings.get('app');
  if (!row) return undefined;
  const { key: _, ...settings } = row;
  return settings;
}
export const saveSettings = (s: Settings) => db.settings.put({ ...s, key: 'app' });

async function planInput(settings: Settings, today: string): Promise<PlanInput> {
  const [wordStates, mistakes, attempts, flagged] = await Promise.all([
    db.wordStates.toArray(), db.mistakes.toArray(), db.attempts.toArray(), db.flagged.toArray(),
  ]);
  return {
    today, examDate: settings.examDate, words: WORDS, sets: SETS,
    wordStates, mistakes, attempts, flagged: new Set(flagged.map((f) => f.setId)),
  };
}

export interface TodayView { session: DailySession | undefined; plan: Plan; streak: number }

/** 還沒開始時只預覽清單、不存檔,所以改設定會立刻反映 */
export async function loadToday(settings: Settings, today: string): Promise<TodayView> {
  const [session, input, sessions] = await Promise.all([
    getSession(today), planInput(settings, today), db.sessions.toArray(),
  ]);
  return {
    session,
    plan: buildDailyPlan({ ...input, dailyMinutes: settings.dailyMinutes }),
    streak: practiceStreak(sessions, today),
  };
}

const exists = (i: DailySession['items'][number]) => (i.kind === 'word' ? wordById.has(i.id) : setById.has(i.id));

/** 讀取當天練習;題庫更新後已不存在的項目直接略過 */
export async function getSession(date: string): Promise<DailySession | undefined> {
  const s = await db.sessions.get(date);
  if (!s || s.items.every(exists)) return s;
  const index = s.items.slice(0, s.index).filter(exists).length;
  const items = s.items.filter(exists);
  const current = s.items[s.index];
  const { answered, ...rest } = s;
  return {
    ...rest, items, index, completed: s.completed || index >= items.length,
    ...(answered && current && exists(current) ? { answered } : {}),
  };
}

/** 開始今天的練習;已經開始過就沿用原本的清單 */
export async function startSession(settings: Settings, today: string): Promise<void> {
  const { items } = buildDailyPlan({ ...(await planInput(settings, today)), dailyMinutes: settings.dailyMinutes });
  await db.transaction('rw', db.sessions, async () => {
    if (await db.sessions.get(today)) return;
    if (items.length) await db.sessions.put({ date: today, items, index: 0, completed: false });
  });
}

/** 在今天的清單後面加 5 分鐘。沒有可加的項目時回傳 false。 */
export async function extendSession(settings: Settings, today: string): Promise<boolean> {
  const session = await getSession(today);
  if (!session) return false;
  const { items } = buildExtraPlan(await planInput(settings, today), session.items);
  if (!items.length) return false;
  await db.sessions.put({ ...session, items: [...session.items, ...items] });
  return true;
}

/** 以 index 確認畫面與存檔一致,連點兩下時第二下不會生效 */
async function currentSession(date: string, index: number): Promise<DailySession | undefined> {
  const s = await getSession(date);
  return s && s.index === index ? s : undefined;
}

export async function rateWord(date: string, index: number, rating: Rating, settings: Settings, today: string) {
  await db.transaction('rw', db.sessions, db.wordStates, async () => {
    let session = await currentSession(date, index);
    const item = session?.items[index];
    if (!session || item?.kind !== 'word') return;
    if (!isRepeat(session)) {
      const state = await db.wordStates.get(item.id);
      await db.wordStates.put(reviewWord(item.id, state, rating, today, effectiveExamDate(settings.examDate, today)));
      if (rating === 'no') session = scheduleRepeat(session);
    }
    await db.sessions.put(advance(session));
  });
}

/** 確認答案當下就存檔;停在同一題,等使用者看完詳解再前進 */
export async function answerSingle(
  date: string, index: number, set: QuestionSet, choiceId: string, seconds: number, today: string, at: number,
) {
  await db.transaction('rw', db.sessions, db.attempts, db.mistakes, async () => {
    const session = await currentSession(date, index);
    const q = set.questions[0]!;
    if (!session || session.answered || session.items[index]?.id !== set.id) return;
    const correct = choiceId === q.answerId;
    await db.attempts.add({
      questionId: q.id, setId: set.id, part: set.part, tags: q.tags,
      choiceId, correct, seconds, replayed: false, date: today, at,
    });
    const next = reviewMistake(set.id, await db.mistakes.get(set.id), correct, today);
    if (next) await db.mistakes.put(next); else await db.mistakes.delete(set.id);
    await db.sessions.put({ ...session, answered: { choiceId } });
  });
}

export async function nextItem(date: string, index: number) {
  await db.transaction('rw', db.sessions, async () => {
    const session = await currentSession(date, index);
    if (session?.answered) await db.sessions.put(advance(session));
  });
}

export async function setFlag(setId: string, on: boolean, at: number) {
  if (on) await db.flagged.put({ setId, at }); else await db.flagged.delete(setId);
}
export const isFlagged = async (setId: string) => !!(await db.flagged.get(setId));
export const listFlagged = () => db.flagged.orderBy('setId').toArray();

export interface Summary { answered: number; correct: number; words: number; wrong: { set: QuestionSet; attempt: Attempt }[] }

export async function loadSummary(session: DailySession): Promise<Summary> {
  const done = session.items.slice(0, session.index);
  const setIds = new Set(done.filter((i) => i.kind === 'set').map((i) => i.id));
  // 跨午夜時作答日期可能是隔天,所以以清單中的題目取最後一次作答
  const latest = new Map<string, Attempt>();
  for (const a of await db.attempts.where('setId').anyOf([...setIds]).toArray())
    if (a.at >= (latest.get(a.questionId)?.at ?? 0)) latest.set(a.questionId, a);
  const attempts = [...latest.values()];
  return {
    answered: attempts.length,
    correct: attempts.filter((a) => a.correct).length,
    words: new Set(done.filter((i) => i.kind === 'word').map((i) => i.id)).size,
    wrong: attempts.filter((a) => !a.correct).flatMap((attempt) => {
      const set = setById.get(attempt.setId);
      return set ? [{ set, attempt }] : [];
    }),
  };
}
