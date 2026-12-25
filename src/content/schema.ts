export type Part = 2 | 3 | 4 | 5 | 6 | 7;

export const TOPICS = [
  'office', 'hr', 'finance', 'marketing', 'travel', 'dining',
  'purchasing', 'manufacturing', 'technology', 'housing', 'health', 'events',
] as const;
export type Topic = (typeof TOPICS)[number];
export type Level = 1 | 2 | 3;

export interface Word {
  id: string;
  word: string;
  pos: string;
  zh: string;
  example: string;
  exampleZh: string;
  collocations: string[];
  topic: Topic;
  level: Level;
}

export interface Choice {
  id: string;
  text: string;
  /** 錯誤選項必填 */
  whyWrong?: string;
}

export interface Question {
  id: string;
  prompt: string;
  choices: Choice[];
  answerId: string;
  explanation: string;
  tags: string[];
}

export interface QuestionSet {
  id: string;
  part: Part;
  topic: Topic;
  level: Level;
  title?: string;
  passage?: string;
  script?: { speaker: 'M' | 'W' | 'M2' | 'W2'; text: string }[];
  questions: Question[];
}
