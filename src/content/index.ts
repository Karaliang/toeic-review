import part5 from './part5.json';
import type { QuestionSet, Word } from './schema.ts';
import words from './words.json';

export const WORDS = words as Word[];
export const SETS = part5 as QuestionSet[];
export const wordById = new Map(WORDS.map((w) => [w.id, w]));
export const setById = new Map(SETS.map((s) => [s.id, s]));
