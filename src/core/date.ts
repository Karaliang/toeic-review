/** 日期一律是手機當地的 YYYY-MM-DD。不可用 toISOString() 取日期,台灣早上 8 點前會變成前一天。 */
const pad = (n: number, width = 2) => String(n).padStart(width, '0');

export function localDate(now: Date): string {
  return `${pad(now.getFullYear(), 4)}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** 以「第幾天」計算,不受時區與日光節約時間影響 */
function toDayNumber(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return Date.UTC(y!, m! - 1, d!) / 86_400_000;
}

export function addDays(date: string, days: number): string {
  const d = new Date((toDayNumber(date) + days) * 86_400_000);
  return `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** to 比 from 晚幾天;較早則為負數 */
export function daysBetween(from: string, to: string): number {
  return toDayNumber(to) - toDayNumber(from);
}
