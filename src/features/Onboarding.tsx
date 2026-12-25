import { useState } from 'react';
import type { Settings } from '../core/types.ts';
import { SettingsFields } from '../ui/SettingsFields.tsx';

export const DEFAULT_SETTINGS: Settings = { examDate: null, dailyMinutes: 20, accent: 'mixed', rate: 1, theme: 'system' };

export function Onboarding({ today, onDone }: { today: string; onDone: (s: Settings) => void }) {
  const [draft, setDraft] = useState(DEFAULT_SETTINGS);
  return (
    <main className="page with-actions">
      <h1>先設定三件事</h1>
      <p className="muted">之後都可以在設定頁修改。</p>
      <SettingsFields value={draft} today={today} onChange={setDraft} />
      <div className="actions"><button className="primary" onClick={() => onDone(draft)}>完成設定</button></div>
    </main>
  );
}
