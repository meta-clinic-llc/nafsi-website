import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { loadPage } from './pages.mjs';
import { localizeArabicProfileYears } from './profile-arabic-years.mjs';

test('every saved Arabic profile localizes years in both display variants without changing counts', async () => {
  const routes = JSON.parse(await readFile('content/site/routes.json', 'utf8'));
  const profiles = Object.entries(routes).filter(([route]) => route.startsWith('/ar/المعالج/?id='));
  assert.equal(profiles.length, 25);
  for (const [route, key] of profiles) {
    const saved = JSON.parse(await readFile(`content/site/pages/${key}.json`, 'utf8'));
    const copy = structuredClone(saved);
    const actual = localizeArabicProfileYears(saved);
    for (const field of ['iconBoxText2', 'iconBoxText5']) {
      const number = Number(saved.data[field].trim().match(/^(\d+) yrs$/)?.[1]);
      assert.ok(Number.isSafeInteger(number) && number > 0, route);
      const value = actual.data[field];
      assert.doesNotMatch(value, /\byrs\b/i, route);
      if (number === 1) assert.equal(value, 'سنة واحدة', route);
      else if (number === 2) assert.equal(value, 'سنتان', route);
      else assert.equal(Number(value.match(/^\d+/)?.[0]), number, route);
      assert.equal((await loadPage(key)).data[field], value, route);
    }
    assert.deepEqual(saved, copy, 'saved source remains unchanged');
  }
});

test('generic profile does not claim an unknown duration; unexpected fields and English pages stay unchanged', () => {
  const page = { template: 'WpPage2449', locale: 'ar', data: { iconBoxText2: ' yrs ', iconBoxText5: 'unknown 4 yrs' } };
  const actual = localizeArabicProfileYears(page);
  assert.equal(actual.data.iconBoxText2, '');
  assert.equal(actual.data.iconBoxText5, 'unknown 4 yrs');
  assert.strictEqual(localizeArabicProfileYears({ ...page, locale: 'en' }).data, page.data);
  assert.strictEqual(localizeArabicProfileYears({ ...page, template: 'WpPage1437' }).data, page.data);
});

test('Arabic year forms distinguish one, two, few and many without changing values', () => {
  for (const [number, expected] of [[1, 'سنة واحدة'], [2, 'سنتان'], [3, '3 سنوات'], [10, '10 سنوات'], [11, '11 سنة'], [26, '26 سنة']]) {
    const page = { template: 'WpPage2449', locale: 'ar', data: { iconBoxText2: `${number} yrs`, iconBoxText5: `${number} yrs` } };
    assert.equal(localizeArabicProfileYears(page).data.iconBoxText2, expected);
  }
});
