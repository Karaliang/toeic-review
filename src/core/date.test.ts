import { expect, test } from 'vitest';
import { addDays, daysBetween, localDate } from './date.ts';

test('台灣早上 7:30 仍是當天,不會變成前一天', () => {
  const now = new Date('2027-01-10T07:30:00+08:00');
  expect(now.toISOString().slice(0, 10)).toBe('2027-01-09'); // 證明這個時間點會踩到陷阱
  expect(localDate(now)).toBe('2027-01-10');
});

test('午夜前後換日', () => {
  expect(localDate(new Date('2027-01-10T23:59:59+08:00'))).toBe('2027-01-10');
  expect(localDate(new Date('2027-01-11T00:00:00+08:00'))).toBe('2027-01-11');
});

test('日期加減跨月、跨年、閏年', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  expect(daysBetween('2026-12-25', '2027-01-10')).toBe(16);
  expect(daysBetween('2027-01-10', '2027-01-09')).toBe(-1);
});
