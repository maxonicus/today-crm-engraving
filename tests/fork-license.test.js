// Форк «engraving CRM» (на основе today CRM, AGPL-3.0-only): проверка пометки изменённой версии (NOTICE, условие 7(c))
// и ссылки на исходный код этой версии (NOTICE, условие 7(b); AGPLv3, раздел 13).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = file => readFileSync(file, 'utf8');
const field = name => read('src/donate.js').match(new RegExp(`^  ${name}: '([^']*)',$`, 'm'))?.[1];
const UPSTREAM = 'https://github.com/today-crm-official/today-crm';

// файлы, изменённые в форке: у каждого в начале пометка
const CHANGED = [
  'src/main.jsx',
  'src/DealCard.jsx',
  'src/board-drag.js',
  'src/board-pan.js',
  'src/deal-card.css',
  'src/donate.js',
  'src/Donate.jsx',
  'src/donate.css',
  'src/i18n/en.js',
  'src/i18n/sr.js',
  'scripts/e2e-server.mjs',
  'e2e/board-pan.spec.js',
  'e2e/board-drag-anywhere.spec.js',
];

test('ссылка «Исходный код» ведёт на код этой версии, ссылки проекта не подменены', () => {
  const source = field('source');
  assert.match(source, /^https:\/\/github\.com\/\S+$/, 'исходный код — адрес на GitHub');
  assert.notEqual(source, UPSTREAM, 'изменённая версия указывает на свой код');
  assert.equal(field('github'), UPSTREAM, 'репозиторий проекта не подменён');
  assert.equal(field('site'), 'https://today-crm.ru');
  assert.equal(field('feedback'), 'https://t.me/tgcrafter');
});

test('в разделе «Поддержать проект» есть пометка изменённой версии, строка авторства на месте', () => {
  const view = read('src/Donate.jsx');
  assert.match(view, /className="donate-modified"/);
  assert.match(view, /Изменённая версия на основе today CRM/);
  assert.match(view, /<p className="donate-author">\s*\{t\(donate\.author\)\},/);
});

test('у каждого изменённого файла в начале пометка форка', () => {
  for (const file of CHANGED) {
    const head = read(file).split('\n').slice(0, 6).join('\n');
    assert.match(head, /«engraving CRM»/, file);
    assert.match(head, /AGPL-3\.0-only/, file);
  }
});
