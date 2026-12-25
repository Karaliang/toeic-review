import { TOPICS, type QuestionSet, type Word } from './schema.ts';
import { ALL_TAGS } from './tags.ts';

const filled = (s: unknown): s is string => typeof s === 'string' && s.trim() !== '';
const hasZh = (s: unknown) => typeof s === 'string' && /[\u4e00-\u9fff]/.test(s);
const norm = (s: string) => s.trim().toLowerCase();
/** 「選項 A」「(B)」「答案是 C」這類寫法:選項會隨機排序,所以不能用字母指稱 */
const LETTER_REF = /選項\s*[A-Da-d1-4一二三四](?![A-Za-z])|[(\uff08][A-D][)\uff09]|(?:答案|正解)\s*[是為:\uff1a]?\s*[A-D](?![A-Za-z])/;

export function validateWords(words: Word[]): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const texts = new Set<string>();
  for (const w of words) {
    const err = (m: string) => errors.push(`${w.id} (${w.word}): ${m}`);
    if (!/^w-\d{4}$/.test(w.id)) err('ID 格式錯誤');
    if (ids.has(w.id)) err('ID 重複');
    ids.add(w.id);
    if (!filled(w.word)) err('缺少單字');
    const key = `${norm(w.word)}|${w.pos}`;
    if (texts.has(key)) err('單字重複');
    texts.add(key);
    if (!/^(n|v|adj|adv|prep|conj|phr)\.$/.test(w.pos)) err(`詞性不合法:${w.pos}`);
    if (!hasZh(w.zh) || !hasZh(w.exampleZh)) err('缺少中文');
    if (!filled(w.example)) err('缺少例句');
    if (!Array.isArray(w.collocations) || w.collocations.length < 1 || w.collocations.length > 3 || !w.collocations.every(filled))
      err('搭配詞需為 1 到 3 個');
    if (!TOPICS.includes(w.topic)) err(`主題不合法:${w.topic}`);
    if (![1, 2, 3].includes(w.level)) err('難度不合法');
  }
  return errors;
}

export function validateSets(sets: QuestionSet[]): string[] {
  const errors: string[] = [];
  const setIds = new Set<string>();
  const qIds = new Set<string>();
  const prompts = new Set<string>();
  const part2Positions = [0, 0, 0];

  for (const s of sets) {
    const err = (m: string) => errors.push(`${s.id}: ${m}`);
    if (![2, 3, 4, 5, 6, 7].includes(s.part)) err('Part 不合法');
    if (!new RegExp(`^p${s.part}-\\d{4}$`).test(s.id)) err('題組 ID 格式錯誤');
    if (setIds.has(s.id)) err('題組 ID 重複');
    setIds.add(s.id);
    if (!TOPICS.includes(s.topic)) err('主題不合法');
    if (![1, 2, 3].includes(s.level)) err('難度不合法');

    const single = s.part === 2 || s.part === 5;
    const count = s.questions.length;
    if (single && count !== 1) err('Part 2、5 每組只能有 1 題');
    if ((s.part === 3 || s.part === 4) && count !== 3) err('Part 3、4 每組要有 3 題');
    if (s.part === 6 && count !== 4) err('Part 6 每篇要有 4 題');
    if (s.part === 7 && (count < 2 || count > 4)) err('Part 7 每篇要有 2 到 4 題');
    if ((s.part === 3 || s.part === 4) && !s.script?.length) err('缺少逐字稿');
    if ((s.part === 6 || s.part === 7) && !filled(s.passage)) err('缺少文章');
    if (s.part === 6) {
      const blanks = [...(s.passage ?? '').matchAll(/\[(\d+)\]/g)].map((m) => m[1]).join(',');
      if (blanks !== '1,2,3,4') err('Part 6 文章需依序有 [1] 到 [4] 各一個空格');
    }

    s.questions.forEach((q, i) => {
      const qerr = (m: string) => errors.push(`${q.id}: ${m}`);
      if (q.id !== (single ? s.id : `${s.id}-${i + 1}`)) qerr('題目 ID 與題組不符');
      if (qIds.has(q.id)) qerr('題目 ID 重複');
      qIds.add(q.id);
      if (!filled(q.prompt)) qerr('缺少題目');
      if (s.part === 5) {
        if ((q.prompt.match(/_+/g) ?? []).join('|') !== '____') qerr('Part 5 需剛好一個 ____');
        if (prompts.has(norm(q.prompt))) qerr('題目重複');
        prompts.add(norm(q.prompt));
      }
      if (q.choices.length !== (s.part === 2 ? 3 : 4)) qerr('選項數錯誤');
      if (new Set(q.choices.map((c) => c.id)).size !== q.choices.length) qerr('選項 ID 重複');
      if (new Set(q.choices.map((c) => norm(c.text))).size !== q.choices.length) qerr('選項文字重複');
      const answerAt = q.choices.findIndex((c) => c.id === q.answerId);
      if (answerAt < 0) qerr('answerId 不存在');
      if (s.part === 2 && answerAt >= 0) part2Positions[answerAt]!++;
      for (const c of q.choices) {
        if (!filled(c.text)) qerr('選項空白');
        if (c.id === q.answerId ? c.whyWrong !== undefined : !hasZh(c.whyWrong)) qerr(`${c.id} 的 whyWrong 有誤`);
        if (c.whyWrong && LETTER_REF.test(c.whyWrong)) qerr('whyWrong 引用了選項字母');
      }
      if (!hasZh(q.explanation)) qerr('缺少中文詳解');
      if (LETTER_REF.test(q.explanation)) qerr('詳解引用了選項字母');
      if (q.tags.length === 0) qerr('缺少標籤');
      for (const t of q.tags) if (!ALL_TAGS.has(t)) qerr(`標籤不合法:${t}`);
    });
  }

  const total2 = part2Positions.reduce((a, b) => a + b, 0);
  if (total2 >= 10 && Math.max(...part2Positions) / total2 > 0.45)
    errors.push(`Part 2 正解位置不平均:${part2Positions.join(' / ')}`);
  return errors;
}
