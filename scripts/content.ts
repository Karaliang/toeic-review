import { readdirSync, readFileSync } from 'node:fs';
import type { QuestionSet, Word } from '../src/content/schema.ts';

const dir = new URL('../src/content/', import.meta.url);
const read = (file: string) => JSON.parse(readFileSync(new URL(file, dir), 'utf8'));

export const loadWords = (): Word[] => read('words.json');
export const loadSets = (): QuestionSet[] =>
  readdirSync(dir).filter((f) => /^part\d\.json$/.test(f)).sort().flatMap(read);
