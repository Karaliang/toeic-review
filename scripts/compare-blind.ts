// 比對盲測答案。用法:npm run blind:compare -- [round] [只比對這些題組,以逗號分隔]
// 讀取 blind/answers-<round>.json,格式:{ "p5-0001": { "answer": "A", "doubt": "有疑慮時的說明" } }
import { readFileSync } from 'node:fs';
import { blindChoices, blindDir, LETTERS } from './blind-shared.ts';
import { loadSets } from './content.ts';

const round = process.argv[2] ?? '1';
const answers: Record<string, { answer: string; doubt?: string }> =
  JSON.parse(readFileSync(new URL(`answers-${round}.json`, blindDir), 'utf8'));
const only = process.argv[3]?.split(',');
const questions = loadSets().filter((s) => !only || only.includes(s.id)).flatMap((s) => s.questions);
let bad = 0;
for (const q of questions) {
  const a = answers[q.id];
  const picked = a && blindChoices(q, round)[LETTERS.indexOf(a.answer)];
  const right = q.choices.find((c) => c.id === q.answerId)!;
  if (picked?.id === q.answerId && !a?.doubt) continue;
  bad++;
  console.log(`${q.id} ${picked?.id === q.answerId ? '有疑慮' : '不一致'}\n  ${q.prompt}\n  標準答案:${right.text};盲測:${picked?.text ?? '未作答'}${a?.doubt ? `\n  疑慮:${a.doubt}` : ''}`);
}
console.log(`共 ${questions.length} 題,${bad} 題需要處理`);
if (bad) process.exitCode = 1;
