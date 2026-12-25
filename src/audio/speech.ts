import type { Accent } from '../core/types.ts';

const LANGS: Record<Exclude<Accent, 'mixed'>, string> = { us: 'en-US', uk: 'en-GB', au: 'en-AU' };
const ACCENTS = Object.keys(LANGS) as (keyof typeof LANGS)[];
// macOS / iOS 內建的趣味語音,不適合拿來聽單字
const NOVELTY = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|kathy|ralph|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley/i;

const lang = (v: SpeechSynthesisVoice) => v.lang.replace('_', '-');

function englishVoices(): SpeechSynthesisVoice[] {
  if (!('speechSynthesis' in window)) return [];
  return speechSynthesis.getVoices().filter((v) => lang(v).startsWith('en'));
}

/** getVoices() 一開始可能是空的:等 voiceschanged,最多等 2 秒 */
export function whenVoicesReady(): Promise<void> {
  if (!('speechSynthesis' in window) || speechSynthesis.getVoices().length) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => { clearTimeout(timer); speechSynthesis.removeEventListener?.('voiceschanged', done); resolve(); };
    const timer = setTimeout(done, 2000);
    speechSynthesis.addEventListener?.('voiceschanged', done);
  });
}

export function availableAccents(): (keyof typeof LANGS)[] {
  const langs = new Set(englishVoices().map(lang));
  return ACCENTS.filter((a) => langs.has(LANGS[a]));
}

export const canSpeak = () => englishVoices().length > 0;

function pickVoice(accent: Accent): SpeechSynthesisVoice | undefined {
  const voices = englishVoices();
  const accents = accent === 'mixed' ? availableAccents() : [accent];
  const chosen = accents[Math.floor(Math.random() * accents.length)];
  const matches = chosen ? voices.filter((v) => lang(v) === LANGS[chosen]) : [];
  const usable = (list: SpeechSynthesisVoice[]) => list.find((v) => v.localService && !NOVELTY.test(v.name)) ?? list.find((v) => !NOVELTY.test(v.name)) ?? list[0];
  return usable(matches) ?? usable(voices);
}

/** 只能在使用者點擊時呼叫,iOS 會擋下自動播放 */
export function speak(text: string, accent: Accent, rate: number) {
  const voice = pickVoice(accent);
  if (!voice) return;
  stopSpeaking();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = lang(voice);
  u.rate = rate;
  speechSynthesis.speak(u);
}

export function stopSpeaking() {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}
