import { validateSets, validateWords } from '../src/content/validate.ts';
import { loadSets, loadWords } from './content.ts';

const words = loadWords();
const sets = loadSets();
const errors = [...validateWords(words), ...validateSets(sets)];

const count = <T,>(items: T[], key: (item: T) => unknown) => {
  const out: Record<string, number> = {};
  for (const i of items) { const k = String(key(i)); out[k] = (out[k] ?? 0) + 1; }
  return JSON.stringify(out);
};
console.log(`單字 ${words.length} 個,難度 ${count(words, (w) => w.level)}`);
for (const part of new Set(sets.map((s) => s.part))) {
  const group = sets.filter((s) => s.part === part);
  const questions = group.flatMap((s) => s.questions);
  const longest = questions.filter((q) => {
    const len = (id: string) => q.choices.find((c) => c.id === id)?.text.length ?? 0;
    return q.choices.every((c) => c.id === q.answerId || c.text.length < len(q.answerId));
  }).length;
  console.log(`Part ${part}:${group.length} 組 ${questions.length} 題,難度 ${count(group, (s) => s.level)}`);
  console.log(`  標籤 ${count(questions.flatMap((q) => q.tags), (t) => t)}`);
  console.log(`  正解為唯一最長選項:${longest}/${questions.length}`);
}

if (errors.length) {
  console.error(`\n發現 ${errors.length} 個問題:\n${errors.join('\n')}`);
  process.exit(1);
}
console.log('格式檢查通過');
