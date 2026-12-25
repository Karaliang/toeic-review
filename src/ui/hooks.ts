import { useEffect, useState } from 'react';
import { availableAccents, canSpeak, whenVoicesReady } from '../audio/speech.ts';
import { localDate } from '../core/date.ts';

export function useHashRoute(): string {
  const read = () => location.hash.replace(/^#/, '') || '/';
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const update = () => setRoute(read());
    addEventListener('hashchange', update);
    return () => removeEventListener('hashchange', update);
  }, []);
  return route;
}
export const go = (path: string) => { location.hash = path; };

/** App 可能在背景放到隔天,回到前景時要更新日期 */
export function useToday(): string {
  const [today, setToday] = useState(() => localDate(new Date()));
  useEffect(() => {
    const update = () => setToday(localDate(new Date()));
    document.addEventListener('visibilitychange', update);
    const timer = setInterval(update, 60_000);
    return () => { document.removeEventListener('visibilitychange', update); clearInterval(timer); };
  }, []);
  return today;
}

/** 只累計畫面在前景的秒數 */
export function useSeconds(running: boolean): number {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => { if (!document.hidden) setSeconds((s) => s + 1); }, 1000);
    return () => clearInterval(timer);
  }, [running]);
  return seconds;
}

export function useVoices() {
  const read = () => ({ ready: false, accents: availableAccents(), canSpeak: canSpeak() });
  const [state, setState] = useState(read);
  useEffect(() => {
    let alive = true;
    void whenVoicesReady().then(() => { if (alive) setState({ ...read(), ready: true }); });
    return () => { alive = false; };
  }, []);
  return state;
}
