import Dexie, { type EntityTable, type Table } from 'dexie';
import type { Attempt, DailySession, FlaggedSet, MistakeState, Settings, WordState } from '../core/types.ts';

class AppDb extends Dexie {
  wordStates!: Table<WordState, string>;
  attempts!: EntityTable<Attempt, 'id'>;
  mistakes!: Table<MistakeState, string>;
  sessions!: Table<DailySession, string>;
  flagged!: Table<FlaggedSet, string>;
  settings!: Table<Settings & { key: 'app' }, string>;

  constructor() {
    super('toeic-review');
    this.version(1).stores({
      wordStates: 'wordId, due',
      attempts: '++id, setId, part, date',
      mistakes: 'setId, due',
      sessions: 'date',
      flagged: 'setId',
      settings: 'key',
    });
  }
}

export const db = new AppDb();
