import { expect, test } from '@playwright/test';
import { preview } from 'vite';
import type { Attempt, DailySession, MistakeState, WordState } from '../src/core/types.ts';
import { answer, count, enter, expectNoOverflow, finish, next, rate, readAll, setup } from './helpers.ts';

const shot = (name: string) => ({ path: `test-results/shots/${name}.png` });

test('中途關閉後回到同一題,作答後重開也停在同一題的詳解', async ({ page, context }) => {
  await setup(page);
  await enter(page, '開始');
  await rate(page, '會');
  await rate(page, '會');
  const word = await page.locator('.word').innerText();
  await page.close();

  let reopened = await context.newPage();
  await reopened.goto('./');
  await enter(reopened, '繼續');
  await expect(reopened.locator('.word')).toHaveText(word);
  while (await reopened.locator('.word').count()) await rate(reopened, '會');

  const prompt = await reopened.locator('.prompt').innerText();
  const order = await reopened.locator('.choice .english').allInnerTexts();
  await reopened.close();
  reopened = await context.newPage();
  await reopened.goto('./');
  await enter(reopened, '繼續');
  await expect(reopened.locator('.prompt')).toHaveText(prompt);
  expect(await reopened.locator('.choice .english').allInnerTexts()).toEqual(order);

  await answer(reopened, false);
  await reopened.reload();
  await expect(reopened.locator('.explain h2')).toContainText('答錯了');
  await expect(reopened.locator('.prompt')).toHaveText(prompt);
  expect(await readAll<Attempt>(reopened, 'attempts')).toHaveLength(1);
  await next(reopened);
  await finish(reopened);
});

test('關掉伺服器(等同飛航模式)後重開,仍可完成一次練習', async ({ browser }) => {
  const server = await preview({ preview: { port: 4199, strictPort: true }, logLevel: 'silent' });
  const context = await browser.newContext({ baseURL: 'http://localhost:4199', timezoneId: 'Asia/Taipei', viewport: { width: 375, height: 667 } });
  let page = await context.newPage();
  await setup(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.close();
  await server.close();
  await expect(fetch('http://localhost:4199/')).rejects.toThrow();

  page = await context.newPage();
  await page.goto('./');
  await enter(page, '開始');
  await finish(page);
  await context.close();
});

test('台灣早上 7:30 的日期、錯題隔天重現、不會的單字再出現一次', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-10T07:30:00+08:00'));
  await setup(page);
  await enter(page, '開始');
  const total = async () => Number((await count(page)).split('/')[1]);
  const before = await total();
  const word = await page.locator('.word').innerText();
  await rate(page, '不會');
  expect(await total()).toBe(before + 1);
  for (let i = 0; i < 4; i++) await rate(page, '會');
  const wrong = await answer(page, false);
  await next(page);
  await expect(page.locator('.word')).toHaveText(word);
  await expect(page.getByText('再看一次')).toBeVisible();
  await rate(page, '會');
  await finish(page);
  await page.screenshot({ ...shot('summary'), fullPage: true });

  expect((await readAll<DailySession>(page, 'sessions')).map((s) => s.date)).toEqual(['2027-01-10']);
  // 再次出現時按「會」不改變盒子
  const states = await readAll<WordState>(page, 'wordStates');
  expect(states.filter((s) => s.box === 1)).toHaveLength(1);
  expect(states.find((s) => s.box === 1)?.due).toBe('2027-01-11');
  expect(await readAll<MistakeState>(page, 'mistakes')).toEqual([{ setId: wrong.id, due: '2027-01-11', streak: 0 }]);

  // 再練 5 分鐘
  await page.getByRole('button', { name: '再練 5 分鐘' }).click();
  await expect(page.locator('.prompt')).toBeVisible();
  await answer(page, true);
  await page.goto('./#/');
  await expect(page.getByRole('button', { name: '繼續' })).toBeVisible();

  // 隔天:重新產生清單,錯題與單字都回來
  await page.clock.setFixedTime(new Date('2027-01-11T07:30:00+08:00'));
  await page.reload();
  await expect(page.getByText('1 天', { exact: true })).toBeVisible();
  await enter(page, '開始');
  await expect(page.locator('.word')).toHaveText(word);
  while (await page.locator('.word').count()) await rate(page, '會');
  await expect(page.locator('.prompt')).toHaveText(wrong.prompt);
});

test('連點兩下不會跳題或重複記錄', async ({ page }) => {
  await setup(page);
  await enter(page, '開始');
  await page.getByRole('button', { name: '看意思' }).click();
  await page.getByRole('button', { name: '會', exact: true }).evaluate((b: HTMLButtonElement) => { b.click(); b.click(); });
  await expect.poll(() => count(page)).toMatch(/^2 \//);
  while (await page.locator('.word').count()) await rate(page, '會');
  await page.locator('.choice').first().click();
  await page.getByRole('button', { name: '確認' }).evaluate((b: HTMLButtonElement) => { b.click(); b.click(); });
  await expect(page.locator('.explain h2')).toBeVisible();
  expect(await readAll(page, 'attempts')).toHaveLength(1);
});

test('標記有問題的題目,會列在設定頁並可取消', async ({ page }) => {
  await setup(page);
  await enter(page, '開始');
  while (await page.locator('.word').count()) await rate(page, '會');
  const q = await answer(page, true);
  await page.getByRole('button', { name: '這題有問題' }).click();
  await expect(page.getByRole('button', { name: /已標記有問題/ })).toBeVisible();
  await page.goto('./#/settings');
  await expect(page.getByText(q.id)).toBeVisible();
  await page.getByRole('button', { name: '取消標記' }).click();
  await expect(page.getByText('目前沒有。')).toBeVisible();
});

for (const [name, width, height, scheme] of [['375', 375, 667, 'light'], ['320', 320, 568, 'light'], ['dark', 375, 667, 'dark'], ['desktop', 1280, 800, 'light']] as const) {
  test(`版面 ${name}:沒有橫向捲動,觸控目標夠大`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ colorScheme: scheme });
    const check = async (label: string) => {
      await expectNoOverflow(page);
      const small = await page.locator('button:visible, a:visible, .option:visible, .choice:visible, .check:visible').evaluateAll((els) =>
        els.map((e) => ({ t: e.textContent, w: e.getBoundingClientRect().width, h: e.getBoundingClientRect().height })).filter((r) => r.w < 44 || r.h < 44));
      expect(small, label).toEqual([]);
      await page.screenshot(shot(`${name}-${label}`));
    };
    await page.goto('./');
    await expect(page.getByRole('heading', { name: '先設定三件事' })).toBeVisible();
    await check('1-setup');
    await setup(page);
    await check('2-today');
    await enter(page, '開始');
    await check('3-word');
    await page.getByRole('button', { name: '看意思' }).click();
    await check('4-word-back');
    await page.getByRole('button', { name: '會', exact: true }).click();
    await expect.poll(() => count(page)).toMatch(/^2 \//);
    while (await page.locator('.word').count()) await rate(page, '會');
    await check('5-question');
    await answer(page, false);
    await check('6-answer');
    await page.goto('./#/settings');
    await expect(page.getByRole('heading', { name: '設定', exact: true })).toBeVisible();
    await check('7-settings');
  });
}
