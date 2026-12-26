// Форк «engraving CRM» (на основе today CRM, AGPL-3.0-only): перенос карточки начинается с любой точки,
// включая кнопку счётчика задач; щелчок по кнопке без движения по-прежнему открывает панель сделки.
import { test, expect, uniqueName } from './fixtures.js';
import { WIDE, card, column } from './board.js';

const HOUR = 36e5;
const at = hours => new Date(Date.now() + hours * HOUR).toISOString();

const counterOf = (page, name) =>
  card(page, name)
    .getByRole('button', { name: /^Задачи сделки/ })
    .first();

test('перенос с кнопки счётчика задач: карточка уезжает в другой этап, панель не открывается', async ({
  page,
  api,
}) => {
  await page.setViewportSize(WIDE);
  const [first, second] = await api.stages();
  const name = uniqueName('Перенос с кнопки');
  const deal = await api.createDeal(name, first.id);
  await api.post('/api/tasks', { title: 'Позвонить', deal_id: deal.id, due_at: at(48) });
  await page.goto('/deals');

  const from = await counterOf(page, name).boundingBox();
  const to = await column(page, second.id).boundingBox();
  const x = from.x + from.width / 2,
    y = from.y + from.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 12, y + 8, { steps: 3 });
  await page.mouse.move(to.x + to.width / 2, to.y + 120, { steps: 15 });
  await page.mouse.up();

  await expect(column(page, second.id).getByText(name)).toBeVisible();
  await expect(page.getByRole('dialog', { name: `Панель сделки ${name}` })).toHaveCount(0);
  await expect.poll(async () => (await api.deal(deal.id)).stage_id).toBe(second.id);
});

test('щелчок по счётчику задач без движения открывает панель сделки', async ({ page, api }) => {
  await page.setViewportSize(WIDE);
  const [first] = await api.stages();
  const name = uniqueName('Щелчок по счётчику');
  const deal = await api.createDeal(name, first.id);
  await api.post('/api/tasks', { title: 'Позвонить', deal_id: deal.id, due_at: at(48) });
  await page.goto('/deals');

  await counterOf(page, name).click();
  await expect(page.getByRole('dialog', { name: `Панель сделки ${name}` })).toBeVisible();
});
