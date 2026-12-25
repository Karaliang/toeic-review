import { expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { QuestionSet } from '../src/content/schema.ts';

const sets: QuestionSet[] = JSON.parse(readFileSync(new URL('../src/content/part5.json', import.meta.url), 'utf8'));
const byPrompt = new Map(sets.map((s) => [s.questions[0]!.prompt, s.questions[0]!]));

export async function setup(page: Page, minutes = 10) {
  await page.goto('./');
  await page.getByText(`${minutes} 分鐘`).click();
  await page.getByRole('button', { name: '完成設定' }).click();
  await expect(page.getByRole('button', { name: '開始' })).toBeVisible();
}

/** 進入練習,等第一項出現 */
export async function enter(page: Page, label: '開始' | '繼續') {
  await page.getByRole('button', { name: label }).click();
  await expect(page.locator('.word, .prompt')).toBeVisible();
}

export const count = (page: Page) => page.locator('.practice-bar .count').innerText();

export async function rate(page: Page, label: '會' | '模糊' | '不會') {
  const before = await count(page);
  await page.getByRole('button', { name: '看意思' }).click();
  await page.getByRole('button', { name: label, exact: true }).click();
  // 最後一題按完會離開練習頁
  await page.waitForFunction((b) => document.querySelector('.practice-bar .count')?.textContent !== b, before);
}

export async function answer(page: Page, right: boolean) {
  const q = byPrompt.get(await page.locator('.prompt').innerText())!;
  const choice = q.choices.find((c) => (c.id === q.answerId) === right)!;
  await page.locator('.choice').getByText(choice.text, { exact: true }).click();
  await page.getByRole('button', { name: '確認' }).click();
  await expect(page.locator('.explain h2')).toContainText(right ? '答對了' : '答錯了');
  return q;
}

export async function next(page: Page) {
  const before = await count(page);
  await page.getByRole('button', { name: /下一題|完成/ }).click();
  await page.waitForFunction((b) => document.querySelector('.practice-bar .count')?.textContent !== b, before);
}

/** 把目前的練習做到結束 */
export async function finish(page: Page, right = true) {
  while (await page.locator('.practice-bar').count()) {
    if (await page.locator('.word').count()) await rate(page, '會');
    else { await answer(page, right); await next(page); }
  }
  await expect(page.getByRole('heading', { name: '今天練完了' })).toBeVisible();
}

export const readAll = <T>(page: Page, store: string) => page.evaluate((name) => new Promise<unknown[]>((resolve, reject) => {
  const open = indexedDB.open('toeic-review');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const req = open.result.transaction(name).objectStore(name).getAll();
    req.onsuccess = () => { open.result.close(); resolve(req.result); };
  };
}), store) as Promise<T[]>;

export async function expectNoOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}
