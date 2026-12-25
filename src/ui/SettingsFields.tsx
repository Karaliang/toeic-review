import type { Accent, DailyMinutes, Settings } from '../core/types.ts';
import { useVoices } from './hooks.ts';

const ACCENT_NAMES: Record<Accent, string> = { us: '美式', uk: '英式', au: '澳式', mixed: '混合' };

export function Options<T extends string | number>(props: {
  legend: string; name: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <fieldset className="field">
      <legend>{props.legend}</legend>
      <div className="options">
        {props.options.map((o) => (
          <label key={o.value} className="option">
            <input type="radio" name={props.name} checked={o.value === props.value} onChange={() => props.onChange(o.value)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** 首次設定與設定頁共用的三個欄位 */
export function SettingsFields({ value, today, onChange }: { value: Settings; today: string; onChange: (s: Settings) => void }) {
  const voices = useVoices();
  const accents: Accent[] = [...voices.accents, 'mixed'];
  // 已選的口音在這台手機上不存在時仍顯示,讓使用者看得到目前設定
  if (!accents.includes(value.accent)) accents.unshift(value.accent);
  return (
    <>
      <div className="field">
        <label htmlFor="exam-date">考試日期</label>
        <input
          id="exam-date" type="date" min={today} value={value.examDate ?? ''}
          onChange={(e) => onChange({ ...value, examDate: e.target.value || null })}
        />
        <label className="check">
          <input
            type="checkbox" checked={value.examDate === null}
            onChange={(e) => { if (e.target.checked) onChange({ ...value, examDate: null }); else document.getElementById('exam-date')?.focus(); }}
          />
          <span>還沒決定（先以 8 週後安排）</span>
        </label>
      </div>
      <Options<DailyMinutes>
        legend="每天練習時間" name="minutes" value={value.dailyMinutes}
        options={[10, 20, 30].map((m) => ({ value: m as DailyMinutes, label: `${m} 分鐘` }))}
        onChange={(dailyMinutes) => onChange({ ...value, dailyMinutes })}
      />
      <Options<Accent>
        legend="英語口音" name="accent" value={value.accent}
        options={accents.map((a) => ({ value: a, label: ACCENT_NAMES[a] }))}
        onChange={(accent) => onChange({ ...value, accent })}
      />
      {voices.ready && !voices.canSpeak && (
        <p className="note">這台裝置沒有英文語音，所以不會顯示發音按鈕。可到手機的語音設定下載英文語音後再開啟 App。</p>
      )}
    </>
  );
}
