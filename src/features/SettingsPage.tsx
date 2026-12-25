import { useEffect, useState } from 'react';
import { setById } from '../content/index.ts';
import type { FlaggedSet, Settings } from '../core/types.ts';
import { listFlagged, setFlag } from '../db/repo.ts';
import { Options, SettingsFields } from '../ui/SettingsFields.tsx';

export function SettingsPage({ settings, today, onChange }: { settings: Settings; today: string; onChange: (s: Settings) => void }) {
  const [flagged, setFlagged] = useState<FlaggedSet[]>([]);
  const [copied, setCopied] = useState('');
  const load = () => void listFlagged().then(setFlagged);
  useEffect(load, []);
  const copy = () => navigator.clipboard.writeText(flagged.map((f) => f.setId).join('\n'))
    .then(() => setCopied('已複製'), () => setCopied('無法複製，請手動記下題號'));
  return (
    <main className="page">
      <h1>設定</h1>
      <SettingsFields value={settings} today={today} onChange={onChange} />
      <p className="note">修改會立即儲存。今天的練習若已開始，新的練習時間從明天生效。</p>
      <Options
        legend="深淺色" name="theme" value={settings.theme}
        options={[{ value: 'system', label: '跟隨系統' }, { value: 'light', label: '淺色' }, { value: 'dark', label: '深色' }]}
        onChange={(theme) => onChange({ ...settings, theme })}
      />
      <section>
        <h2>標記有問題的題目</h2>
        {flagged.length === 0 && <p className="muted">目前沒有。</p>}
        <ul className="flagged">
          {flagged.map((f) => (
            <li key={f.setId}>
              <div><strong>{f.setId}</strong><p className="english" lang="en">{setById.get(f.setId)?.questions[0]?.prompt ?? ''}</p></div>
              <button className="quiet" onClick={() => void setFlag(f.setId, false, 0).then(load)}>取消標記</button>
            </li>
          ))}
        </ul>
        {flagged.length > 0 && <button className="secondary" onClick={copy}>複製題號</button>}
        <p role="status" className="muted">{copied}</p>
      </section>
    </main>
  );
}
