// 產生去掉答案、詳解、whyWrong 與考點標籤的題目。用法:npm run blind -- [round] [只測這些題組,以逗號分隔]
import { mkdirSync, writeFileSync } from 'node:fs';
import { blindChoices, blindDir, LETTERS } from './blind-shared.ts';
import { loadSets } from './content.ts';

const round = process.argv[2] ?? '1';
const only = process.argv[3]?.split(',');
const out = loadSets().filter((s) => !only || only.includes(s.id)).map((s) => ({
  id: s.id, part: s.part, passage: s.passage, script: s.script,
  questions: s.questions.map((q) => ({
    id: q.id, prompt: q.prompt,
    choices: Object.fromEntries(blindChoices(q, round).map((c, i) => [LETTERS[i], c.text])),
  })),
}));
mkdirSync(blindDir, { recursive: true });
writeFileSync(new URL(`questions-${round}.json`, blindDir), JSON.stringify(out, null, 1));
console.log(`已產生 blind/questions-${round}.json,共 ${out.length} 組`);
