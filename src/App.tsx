import { useEffect, useState } from 'react';
import type { Settings } from './core/types.ts';
import { loadSettings, saveSettings } from './db/repo.ts';
import { Onboarding } from './features/Onboarding.tsx';
import { Practice } from './features/Practice.tsx';
import { SettingsPage } from './features/SettingsPage.tsx';
import { Today } from './features/Today.tsx';
import { useHashRoute, useToday } from './ui/hooks.ts';

export function App() {
  const route = useHashRoute();
  const today = useToday();
  const [settings, setSettings] = useState<Settings | null>();
  const [error, setError] = useState('');
  useEffect(() => {
    loadSettings().then((s) => setSettings(s ?? null), (e: unknown) => setError(String(e)));
  }, []);
  useEffect(() => {
    if (settings?.theme && settings.theme !== 'system') document.documentElement.dataset.theme = settings.theme;
    else delete document.documentElement.dataset.theme;
  }, [settings?.theme]);

  if (error) return <main className="page"><h1>無法讀取進度</h1><p>請確認不是無痕模式，並且手機還有儲存空間，再重新開啟。</p><p className="muted">{error}</p></main>;
  if (settings === undefined) return <main className="page" aria-busy="true" />;

  const save = (s: Settings) => { setSettings(s); saveSettings(s).catch((e: unknown) => setError(String(e))); };
  if (settings === null) return <Onboarding today={today} onDone={save} />;
  if (route === '/practice') return <Practice settings={settings} />;

  const tab = route === '/settings' ? '/settings' : '/';
  return (
    <>
      {tab === '/settings'
        ? <SettingsPage settings={settings} today={today} onChange={save} />
        : <Today settings={settings} today={today} />}
      <nav className="tabs" aria-label="主要分頁">
        <a href="#/" aria-current={tab === '/' ? 'page' : undefined}>今日</a>
        <a href="#/settings" aria-current={tab === '/settings' ? 'page' : undefined}>設定</a>
      </nav>
    </>
  );
}
