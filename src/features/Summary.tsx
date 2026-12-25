import { useEffect, useState } from 'react';
import type { DailySession, Settings } from '../core/types.ts';
import { extendSession, loadSummary, type Summary } from '../db/repo.ts';
import { go } from '../ui/hooks.ts';

export function SummaryView({ session, settings, today, streak }: {
  session: DailySession; settings: Settings; today: string; streak: number;
}) {
  const [summary, setSummary] = useState<Summary>();
  const [message, setMessage] = useState('');
  useEffect(() => { void loadSummary(session).then(setSummary); }, [session]);
  if (!summary) return <main className="page" aria-busy="true" />;

  const more = async () => {
    if (await extendSession(settings, today)) go('/practice');
    else setMessage('目前沒有其他可練的內容了，明天再來。');
  };
  return (
    <main className="page with-actions">
      <h1>今天練完了</h1>
      <dl className="facts">
        {summary.answered > 0 && (
          <div><dt>正確率</dt><dd>{Math.round((summary.correct / summary.answered) * 100)}%（{summary.correct} / {summary.answered} 題）</dd></div>
        )}
        <div><dt>單字</dt><dd>{summary.words} 個</dd></div>
        <div><dt>連續練習</dt><dd>{streak} 天</dd></div>
      </dl>
      {summary.wrong.length > 0 && (
        <section>
          <h2>錯題</h2>
          <p className="muted">明天會自動再出現。</p>
          {summary.wrong.map(({ set, attempt }) => {
            const q = set.questions[0]!;
            const text = (id: string) => q.choices.find((c) => c.id === id)?.text;
            return (
              <details key={set.id} className="wrong">
                <summary lang="en">{q.prompt}</summary>
                <p>你的答案：<span lang="en">{text(attempt.choiceId)}</span></p>
                <p>正解：<strong lang="en">{text(q.answerId)}</strong></p>
                <p>{q.explanation}</p>
              </details>
            );
          })}
        </section>
      )}
      <div className="actions">
        <p role="status" className="muted">{message}</p>
        <button className="primary" onClick={more}>再練 5 分鐘</button>
      </div>
    </main>
  );
}
