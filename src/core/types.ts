import type { Part } from '../content/schema.ts';

export type Rating = 'no' | 'fuzzy' | 'yes';

export interface WordState { wordId: string; box: number; due: string; lastReviewed: string }
export interface Attempt {
  id?: number; questionId: string; setId: string; part: Part; tags: string[];
  choiceId: string; correct: boolean; seconds: number; replayed: boolean;
  date: string; at: number;
}
export interface MistakeState { setId: string; due: string; streak: number }
export interface SessionItem { kind: 'word' | 'set'; id: string }
export interface DailySession {
  date: string;
  items: SessionItem[];
  /** 目前進行到第幾項 */
  index: number;
  completed: boolean;
  /** 目前這題已作答、還沒按「下一題」。重開 App 時用來回到同一題的詳解。 */
  answered?: { choiceId: string };
}
export interface FlaggedSet { setId: string; note?: string; at: number }
export type DailyMinutes = 10 | 20 | 30;
export type Accent = 'us' | 'uk' | 'au' | 'mixed';
export interface Settings {
  examDate: string | null; dailyMinutes: DailyMinutes;
  accent: Accent; rate: number; theme: 'system' | 'light' | 'dark';
}
