import { shuffle } from '../src/core/random.ts';
import type { Question } from '../src/content/schema.ts';

export const LETTERS = ['A', 'B', 'C', 'D'];
/** 盲測用的選項順序;換一個 round 就會重新洗牌,避免靠位置記答案 */
export const blindChoices = (q: Question, round: string) => shuffle(q.choices, `blind:${round}:${q.id}`);
export const blindDir = new URL('../blind/', import.meta.url);
