import { describe, expect, test } from 'vitest';
import type { WordState } from './types.ts';
import { reviewWord } from './words.ts';

const today = '2027-01-10';
const farExam = '2027-06-01';
const at = (box: number): WordState => ({ wordId: 'w', box, due: today, lastReviewed: '2027-01-01' });
const review = (state: WordState | undefined, r: 'yes' | 'fuzzy' | 'no', exam = farExam) => {
  const { box, due } = reviewWord('w', state, r, today, exam);
  return [box, due];
};

describe('新單字', () => {
  test('會 → box3', () => expect(review(undefined, 'yes')).toEqual([3, '2027-01-14']));
  test('模糊 → box1', () => expect(review(undefined, 'fuzzy')).toEqual([1, '2027-01-11']));
  test('不會 → box1', () => expect(review(undefined, 'no')).toEqual([1, '2027-01-11']));
});

describe('複習單字', () => {
  test('會 → 盒子 +1', () => {
    expect(review(at(1), 'yes')).toEqual([2, '2027-01-12']);
    expect(review(at(3), 'yes')).toEqual([4, '2027-01-17']);
    expect(review(at(4), 'yes')).toEqual([5, '2027-01-24']);
  });
  test('最高 box5', () => expect(review(at(5), 'yes')).toEqual([5, '2027-01-24']));
  test('模糊 → 盒子不變', () => expect(review(at(3), 'fuzzy')).toEqual([3, '2027-01-14']));
  test('不會 → 回 box1', () => expect(review(at(5), 'no')).toEqual([1, '2027-01-11']));
});

describe('考前調整', () => {
  test('超過考試前一天時,提前到考試前一天', () =>
    expect(review(at(4), 'yes', '2027-01-15')).toEqual([5, '2027-01-14']));
  test('剛好等於考試前一天,不變', () =>
    expect(review(undefined, 'yes', '2027-01-15')).toEqual([3, '2027-01-14']));
  test('今天就是考試前一天,不調整', () =>
    expect(review(at(4), 'yes', '2027-01-11')).toEqual([5, '2027-01-24']));
  test('考試日期已過,不調整', () =>
    expect(review(at(4), 'yes', '2027-01-01')).toEqual([5, '2027-01-24']));
});
