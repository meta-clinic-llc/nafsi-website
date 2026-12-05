import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fixArabicHomeProfileLinks } from '../source/arabic-home-profile-links.mjs';
import { resolve } from '../../lib/pages.mjs';

test('Arabic homepage therapist cards link to existing Arabic profiles', async () => {
  const corrected = await readFile('components/content/ContentP1910.jsx', 'utf8');
  const cardLink = /<a href=\{"\/ar\/المعالج\/\?id=([0-9a-f]{24})"\} className=\{"therapist-card-link"\}>/g;
  const ids = [...corrected.matchAll(cardLink)].map(match => match[1]);
  assert.equal(ids.length, 8);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) {
    assert.equal(resolve('/المعالج/', new URLSearchParams({id})).status, 404);
    assert.equal(resolve('/ar/المعالج/', new URLSearchParams({id})).status, 200);
  }
  const original = corrected.replace(cardLink, '<a href={"/المعالج/?id=$1"} className={"therapist-card-link"}>');
  assert.equal(fixArabicHomeProfileLinks(original, 'ContentP1910'), corrected);
  assert.equal(fixArabicHomeProfileLinks(corrected, 'ContentP1910'), corrected);
  assert.equal(fixArabicHomeProfileLinks(original, 'ContentP11'), original);
});

test('repair leaves unrelated Arabic links and non-profile cards untouched', () => {
  const id = '6ade6dcace2302c21fb79967';
  const other = `<a href={"/المعالج/?id=${id}"} className={"other"}>`;
  const card = `<a href={"/المعالج/?id=${id}"} className={"therapist-card-link"}>`;
  assert.equal(fixArabicHomeProfileLinks(other + card, 'ContentP1910'), other + card.replace('/المعالج/', '/ar/المعالج/'));
});
