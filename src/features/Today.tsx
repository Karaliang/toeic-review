import { useEffect, useState } from 'react';
import { daysBetween } from '../core/date.ts';
import { NEW_WORD_SECONDS, REVIEW_WORD_SECONDS, SET_SECONDS } from '../core/plan.ts';
import { isFinished } from '../core/session.ts';
import type { DailySession, Settings } from '../core/types.ts';
import { setById } from '../content/index.ts';
import { loadToday, startSession, type TodayView } from '../db/repo.ts';
import { go } from '../ui/hooks.ts';
import { SummaryView } from './Summary.tsx';

const minutes = (seconds: number) => Math.max(1, Math.round(seconds / 60));
const counts = (items: DailySession['items']) => {
  const words = new Set(items.filter((i) => i.kind === 'word').map((i) => i.id)).size;
  const sets = items.filter((i) => i.kind === 'set').length;
  return [words && `單字 ${words} 個`, sets && `句子填空 ${sets} 題`].filter(Boolean).join('、');
};
/** 進行中的清單不區分新舊單字,取兩者中間值估計 */
const remaining = (s: DailySession) => s.items.slice(s.index).reduce((n, i) => {
  const set = i.kind === 'set' ? setById.get(i.id) : undefined;
  return n + (set ? SET_SECONDS[set.part] : (NEW_WORD_SECONDS + REVIEW_WORD_SECONDS) / 2);
}, 0);

function countdown(examDate: string | null, today: string) {
  if (!examDate) return <><strong className="big">8 週</strong><span>考試日期未定，先以 8 週安排</span></>;
  const days = daysBetween(today, examDate);
  if (days > 0) return <><strong className="big">{days} 天</strong><span>距離考試</span></>;
  if (days === 0) return <><strong className="big">今天考試</strong><span>放輕鬆，你準備好了</span></>;
  return <><strong className="big">考試日期已過</strong><span>可到設定頁更新日期</span></>;
}

export function Today({ settings, today }: { settings: Settings; today: string }) {
  const [view, setView] = useState<TodayView>();
  const [starting, setStarting] = useState(false);
  useEffect(() => {
    let alive = true;
    void loadToday(settings, today).then((v) => { if (alive) setView(v); });
    return () => { alive = false; };
  }, [settings, today]);
  if (!view) return <main className="page" aria-busy="true" />;

  const { session, plan, streak } = view;
  if (session && isFinished(session)) return <SummaryView session={session} settings={settings} today={today} streak={streak} />;

  const start = async () => {
    setStarting(true);
    await startSession(settings, today);
    go('/practice');
  };
  const list = session ? session.items.slice(session.index) : plan.items;
  return (
    <main className="page today with-actions">
      <h1>今日練習</h1>
      <div className="countdown">{countdown(settings.examDate, today)}</div>
      <dl className="facts">
        <div><dt>{session ? '還剩' : '今天預估'}</dt><dd>約 {minutes(session ? remaining(session) : plan.seconds)} 分鐘</dd></div>
        <div><dt>內容</dt><dd>{counts(list) || '沒有可練習的項目'}</dd></div>
        <div><dt>連續練習</dt><dd>{streak} 天</dd></div>
      </dl>
      {list.length > 0 && (
        <div className="actions">
          <button className="primary" disabled={starting} onClick={start}>{session ? '繼續' : '開始'}</button>
        </div>
      )}
    </main>
  );
}
