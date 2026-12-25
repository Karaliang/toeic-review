import { useCallback, useEffect, useState } from 'react';
import { stopSpeaking } from '../audio/speech.ts';
import { setById, wordById } from '../content/index.ts';
import { localDate } from '../core/date.ts';
import { isFinished, isRepeat } from '../core/session.ts';
import type { DailySession, Settings } from '../core/types.ts';
import { answerSingle, getSession, nextItem, rateWord } from '../db/repo.ts';
import { go } from '../ui/hooks.ts';
import { QuestionCard } from './QuestionCard.tsx';
import { WordCard } from './WordCard.tsx';

export function Practice({ settings }: { settings: Settings }) {
  // 固定在開始時的日期:練習跨過午夜也能把同一份清單做完
  const [date] = useState(() => localDate(new Date()));
  const [session, setSession] = useState<DailySession>();
  const refresh = useCallback(async () => {
    const s = await getSession(date);
    if (!s || isFinished(s)) location.replace('#/');
    else setSession(s);
  }, [date]);
  useEffect(() => { void refresh(); return stopSpeaking; }, [refresh]);
  useEffect(() => { stopSpeaking(); scrollTo(0, 0); }, [session?.index]);
  useEffect(() => {
    const hide = () => { if (document.hidden) stopSpeaking(); };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, []);

  if (!session) return <main className="page" aria-busy="true" />;
  const { items, index, answered } = session;
  const item = items[index]!;
  const word = item.kind === 'word' ? wordById.get(item.id) : undefined;
  const set = item.kind === 'set' ? setById.get(item.id) : undefined;
  const now = () => localDate(new Date());
  return (
    <>
      <header className="practice-bar">
        <button className="quiet" onClick={() => go('/')}>離開</button>
        <progress max={items.length} value={index} aria-label="練習進度" />
        <span className="count">{index + 1} / {items.length}</span>
      </header>
      {word && (
        <WordCard
          key={index} word={word} settings={settings} repeat={isRepeat(session)}
          onRate={(r) => rateWord(date, index, r, settings, now()).then(refresh)}
        />
      )}
      {set && (
        <QuestionCard
          key={index} set={set} seed={`${date}:${set.id}`} answeredId={answered?.choiceId} last={index + 1 === items.length}
          onAnswer={(choiceId, seconds) => answerSingle(date, index, set, choiceId, seconds, now(), Date.now()).then(refresh)}
          onNext={() => nextItem(date, index).then(refresh)}
        />
      )}
    </>
  );
}
