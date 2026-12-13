import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fixArabicHomeProfileLinks } from '../source/arabic-home-profile-links.mjs';
import { canonicalLinks } from '../source/canonical-links.mjs';
import { therapistHref } from '../../lib/therapist-urls.mjs';
import { resolve } from '../../lib/pages.mjs';

test('both homepage carousels use eight existing slug profiles and retain rating identity', async () => {
  for (const [name, locale] of [['ContentP11', 'en'], ['ContentP1910', 'ar']]) {
    const source = await readFile('components/content/' + name + '.jsx', 'utf8');
    const cards = [...source.matchAll(/<a href=\{"([^"]+)"\} data-nafsi-profile-id=\{"([a-f0-9]{24})"\} className=\{"therapist-card-link"\}>/g)];
    assert.equal(cards.length, 8);
    assert.equal(new Set(cards.map(card => card[2])).size, 8);
    for (const [, href, id] of cards) {
      assert.equal(href, therapistHref(id, locale));
      assert.equal(resolve(href, new URLSearchParams()).status, 200);
    }
    assert.equal(canonicalLinks(source), source);
  }
});

test('source refresh corrects the broken Arabic link before canonicalizing it', () => {
  const id = '6ade6dcace2302c21fb79967';
  const card = '<a href={"/المعالج/?id=' + id + '"} className={"therapist-card-link"}>';
  const updated = canonicalLinks(fixArabicHomeProfileLinks(card, 'ContentP1910'));
  assert.ok(updated.includes(therapistHref(id, 'ar')));
  assert.ok(updated.includes('data-nafsi-profile-id'));
  assert.equal(canonicalLinks(updated), updated);
});
