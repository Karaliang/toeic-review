import { useEffect, useMemo, useRef, useState } from 'react';
import type { QuestionSet } from '../content/schema.ts';
import { shuffle } from '../core/random.ts';
import { isFlagged, setFlag } from '../db/repo.ts';
import { useSeconds } from '../ui/hooks.ts';

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** Part 5:一組一題 */
export function QuestionCard({ set, seed, answeredId, last, onAnswer, onNext }: {
  set: QuestionSet; seed: string; answeredId: string | undefined; last: boolean;
  onAnswer: (choiceId: string, seconds: number) => void; onNext: () => void;
}) {
  const q = set.questions[0]!;
  // 種子固定,重開 App 回到同一題時選項順序不變
  const choices = useMemo(() => shuffle(q.choices, seed), [q, seed]);
  const [selected, setSelected] = useState(answeredId);
  const [flagged, setFlagged] = useState(false);
  const done = answeredId !== undefined;
  const seconds = useSeconds(!done);
  const result = useRef<HTMLHeadingElement>(null);
  const correct = answeredId === q.answerId;
  const answer = choices.find((c) => c.id === q.answerId)!;

  useEffect(() => { void isFlagged(set.id).then(setFlagged); }, [set.id]);
  useEffect(() => { if (done) result.current?.focus({ preventScroll: true }); }, [done]);

  const toggleFlag = async () => { await setFlag(set.id, !flagged, Date.now()); setFlagged(!flagged); };
  return (
    <main className="page with-actions">
      <p className="muted row"><span>句子填空</span>{!done && <span className="count">{clock(seconds)}（建議 0:30）</span>}</p>
      <p className="english prompt" lang="en">{q.prompt}</p>
      <div className="choices" role="radiogroup" aria-label="選項">
        {choices.map((c) => {
          const mark = !done ? '' : c.id === q.answerId ? 'right' : c.id === answeredId ? 'wrong' : '';
          return (
            <label key={c.id} className={`choice ${mark}`}>
              <input type="radio" name="choice" disabled={done} checked={selected === c.id} onChange={() => setSelected(c.id)} />
              <span lang="en" className="english">{c.text}</span>
              {mark === 'right' && <span className="mark">✓ 正解</span>}
              {mark === 'wrong' && <span className="mark">✕ 你的答案</span>}
            </label>
          );
        })}
      </div>
      {done && (
        <section className="explain">
          <h2 ref={result} tabIndex={-1} className={correct ? 'right' : 'wrong'}>
            {correct ? '✓ 答對了' : <>✕ 答錯了，正解是 <span lang="en">{answer.text}</span></>}
          </h2>
          <p>{q.explanation}</p>
          <h3>其他選項為什麼不對</h3>
          <dl>
            {choices.filter((c) => c.whyWrong).map((c) => (
              <div key={c.id}><dt lang="en">{c.text}</dt><dd>{c.whyWrong}</dd></div>
            ))}
          </dl>
          <p className="muted">考點：{q.tags.join('、')}</p>
          <button className="quiet" aria-pressed={flagged} onClick={toggleFlag}>
            {flagged ? '已標記有問題，之後不再出現（點此取消）' : '這題有問題'}
          </button>
        </section>
      )}
      <div className="actions">
        {done
          ? <button key="next" className="primary" onClick={onNext}>{last ? '完成' : '下一題'}</button>
          : <button key="ok" className="primary" disabled={!selected} onClick={() => onAnswer(selected!, seconds)}>確認</button>}
      </div>
    </main>
  );
}
