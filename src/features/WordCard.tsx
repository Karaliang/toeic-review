import { useState } from 'react';
import { speak } from '../audio/speech.ts';
import type { Word } from '../content/schema.ts';
import type { Rating, Settings } from '../core/types.ts';
import { useVoices } from '../ui/hooks.ts';

const RATINGS: { value: Rating; label: string }[] = [
  { value: 'no', label: '不會' }, { value: 'fuzzy', label: '模糊' }, { value: 'yes', label: '會' },
];

export function WordCard({ word, settings, repeat, onRate }: {
  word: Word; settings: Settings; repeat: boolean; onRate: (r: Rating) => void;
}) {
  const [flipped, setFlipped] = useState(false);
  const { canSpeak } = useVoices();
  return (
    <main className="page with-actions">
      <div className={`card ${flipped ? 'flipped' : ''}`} onClick={() => setFlipped(true)}>
        {repeat && <p className="muted">再看一次</p>}
        <h1 className="word" lang="en">{word.word}</h1>
        {canSpeak && (
          <button className="secondary" onClick={(e) => { e.stopPropagation(); speak(word.word, settings.accent, settings.rate); }}>
            聽發音
          </button>
        )}
        {flipped && (
          <div className="back">
            <p className="meaning"><span className="muted" lang="en">{word.pos}</span> {word.zh}</p>
            <p className="english" lang="en">{word.example}</p>
            <p>{word.exampleZh}</p>
            <h2>常見搭配</h2>
            <ul className="english" lang="en">{word.collocations.map((c) => <li key={c}>{c}</li>)}</ul>
          </div>
        )}
      </div>
      <div className="actions">
        {flipped ? (
          <div className="ratings">
            {RATINGS.map((r) => <button key={r.value} className="secondary" onClick={() => onRate(r.value)}>{r.label}</button>)}
          </div>
        ) : (
          <button className="primary" onClick={() => setFlipped(true)}>看意思</button>
        )}
      </div>
    </main>
  );
}
