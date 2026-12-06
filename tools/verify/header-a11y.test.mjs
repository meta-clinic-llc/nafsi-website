import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { labelHeaderLinks } from '../source/header-a11y.mjs';

const directory = new URL('../../components/site/', import.meta.url);
const labels = / aria-label=\{"(?:Open menu|فتح القائمة|Nafsi Health, home|نفسي هيلث، الصفحة الرئيسية)"\}/g;
test('generated headers retain menu and home names without changing any other markup', async () => {
  const files = (await readdir(directory)).filter(file => /^Header(?:51|1790(?:V\d+)?|2202|2397(?:V\d+)?)\.jsx$/.test(file));
  assert.equal(files.length, 9);
  let menuCount = 0, homeCount = 0;
  for (const file of files) {
    const actual = await readFile(new URL(file, directory), 'utf8');
    const original = actual.replace(labels, '');
    assert.equal(labelHeaderLinks(file.slice(0, -4), original), actual, file);
    assert.equal(labelHeaderLinks(file.slice(0, -4), actual), actual, file);
    const names = [...actual.matchAll(labels)].map(match => match[0]);
    menuCount += names.filter(name => name.includes('menu') || name.includes('القائمة')).length;
    homeCount += names.filter(name => name.includes('home') || name.includes('الرئيسية')).length;
  }
  assert.equal(menuCount, 11);
  assert.equal(homeCount, 22);
});
test('unrelated components are not changed', () => {
  const text = '<a className={"elementor-icon"} href={"/"}>';
  assert.equal(labelHeaderLinks('Footer317', text), text);
});
