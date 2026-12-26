// Форк «engraving CRM» (на основе today CRM, AGPL-3.0-only): захват пустого места доски левой кнопкой мыши
// двигает доску по горизонтали; карточка по-прежнему переносится, щелчок без движения ничего не двигает.
import { test, expect, uniqueName } from './fixtures.js';
import { card, column } from './board.js';

// окно уже доски (колонки по 300 px): прокрутка есть
const NARROW = { width: 1200, height: 800 };
const SKIP = 'a,button,input,select,textarea,label,[role="button"],[data-board-item]';

const scrollLeft = page => page.locator('.board').evaluate(el => el.scrollLeft);
const panning = page => page.evaluate(() => document.body.classList.contains('board-panning'));

// свободная точка на доске (не карточка и не кнопка), ближе к правому краю: тянуть будем влево, не выходя за окно
const grabPoint = page =>
  page.evaluate(skip => {
    const board = document.querySelector('.board');
    const r = board.getBoundingClientRect();
    for (let y = r.top + 24; y < r.bottom - 24; y += 16) {
      for (let x = r.right - 40; x > r.left + 40; x -= 16) {
        const el = document.elementFromPoint(x, y);
        if (el && !el.closest(skip)) return { x, y };
      }
    }
    return null;
  }, SKIP);

test('захват пустого места доски двигает её по горизонтали', async ({ page, api }) => {
  await page.setViewportSize(NARROW);
  const [first] = await api.stages();
  const name = uniqueName('Холст');
  await api.createDeal(name, first.id);
  await page.goto('/deals');
  await expect(card(page, name)).toBeVisible();

  const point = await grabPoint(page);
  expect(point).not.toBeNull();
  const before = await scrollLeft(page);
  await page.mouse.move(point.x, point.y);
  await page.mouse.down();
  await page.mouse.move(point.x - 240, point.y, { steps: 12 });
  expect(await panning(page)).toBe(true);
  await page.mouse.up();

  expect(await scrollLeft(page)).toBeGreaterThan(before + 120);
  expect(await panning(page)).toBe(false);
});

test('щелчок по пустому месту без движения доску не двигает', async ({ page }) => {
  await page.setViewportSize(NARROW);
  await page.goto('/deals');
  await expect(page.locator('.board')).toBeVisible();

  const point = await grabPoint(page);
  expect(point).not.toBeNull();
  const before = await scrollLeft(page);
  await page.mouse.move(point.x, point.y);
  await page.mouse.down();
  await page.mouse.move(point.x - 2, point.y, { steps: 2 });
  await page.mouse.up();

  expect(await scrollLeft(page)).toBe(before);
  expect(await panning(page)).toBe(false);
});

test('перенос карточки доску не прокручивает', async ({ page, api }) => {
  await page.setViewportSize(NARROW);
  const [first] = await api.stages();
  const name = uniqueName('Карточка не двигает доску');
  const deal = await api.createDeal(name, first.id);
  await page.goto('/deals');
  await expect(card(page, name)).toBeVisible();

  const box = await card(page, name).boundingBox();
  const before = await scrollLeft(page);
  await page.mouse.move(box.x + box.width / 2, box.y + 12);
  await page.mouse.down();
  // ведём вниз внутри колонки: до края доски далеко, автопрокрутка не сработает
  await page.mouse.move(box.x + box.width / 2, box.y + 160, { steps: 10 });
  expect(await panning(page)).toBe(false);
  await page.keyboard.press('Escape');
  await page.mouse.up();

  expect(await scrollLeft(page)).toBe(before);
  await expect(column(page, first.id).getByText(name)).toBeVisible();
  await expect.poll(async () => (await api.deal(deal.id)).stage_id).toBe(first.id);
});
