import { expect, test } from 'vitest';
import { reviewMistake } from './mistakes.ts';

test('答錯 → 1 天後;第一次答對 → 3 天後;第二次答對 → 移出', () => {
  const wrong = reviewMistake('s', undefined, false, '2027-01-10');
  expect(wrong).toEqual({ setId: 's', due: '2027-01-11', streak: 0 });
  const once = reviewMistake('s', wrong, true, '2027-01-11');
  expect(once).toEqual({ setId: 's', due: '2027-01-14', streak: 1 });
  expect(reviewMistake('s', once, true, '2027-01-14')).toBeUndefined();
});

test('答對一次後又答錯,連續答對數歸零', () => {
  expect(reviewMistake('s', { setId: 's', due: '2027-01-14', streak: 1 }, false, '2027-01-14'))
    .toEqual({ setId: 's', due: '2027-01-15', streak: 0 });
});

test('本來就不在錯題清單、答對時不加入', () => {
  expect(reviewMistake('s', undefined, true, '2027-01-10')).toBeUndefined();
});
