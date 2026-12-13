import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const component = await readFile(new URL('../components/native/HowItWorks.jsx', import.meta.url), 'utf8');
const styles = await readFile(new URL('../components/native/home.css', import.meta.url), 'utf8');

test('homepage booking keeps one phone and never overlays the complete profile mockup', () => {
  assert.equal((component.match(/className="nf-works-phone"/g) || []).length, 1);
  assert.doesNotMatch(component, /app-booking-|1200|1000/);
  assert.match(component, /index === 1 && <>/);
  assert.match(component, /<picture className="nf-works-times">/);
  assert.match(component, /<picture className="nf-works-calendar">/);
});

for (const [name, width, height] of [['times', 177, 138], ['calendar', 183, 171], ['times-mobile', 142, 68], ['calendar-mobile', 160, 126]]) {
  test(`booking ${name} is a self-contained decorative card, not another phone`, async () => {
    const svg = await readFile(new URL(`../public/native/works-${name}.svg`, import.meta.url), 'utf8');
    assert.ok(svg.includes(`viewBox="0 0 ${width} ${height}"`));
    assert.doesNotMatch(svg, /<image|<foreignObject|<script|https?:\/\/(?!www\.w3\.org)/i);
    assert.ok(component.includes(`/native/works-${name}.svg`));
    if (name.startsWith('times')) {
      assert.equal((svg.match(/(?:AM|PM)<\/text>/g) || []).length, 8);
      assert.match(svg, /Select a time/);
    } else {
      assert.equal((svg.match(/<circle /g) || []).length, 1);
      assert.match(svg, /October 2026/);
    }
  });
}

test('desktop overlays are anchored to a phone-sized stage rather than the whole column', () => {
  assert.match(styles, /\.nf-works-sidebar \{ width: 25%;[^}]*padding-left: 20px;/);
  assert.match(styles, /\.nf-works-illustration\[data-step="2"\] \{ width: 100%;/);
  assert.match(styles, /\.nf-works-times \{ top: 156px; inset-inline-end: -5px; width: 68%;/);
  assert.match(styles, /\.nf-works-calendar \{ bottom: 0; inset-inline-start: -18px; width: 70%;/);
  assert.match(styles, /pointer-events: none;/);
});

test('mobile uses separately sized artwork and mirrored logical positioning', () => {
  assert.equal((component.match(/<source media="\(max-width:767px\)"/g) || []).length, 2);
  assert.match(styles, /\.nf-works-panel \.nf-works-times \{ top: 90px; inset-inline-end: 40px; width: 142px;/);
  assert.match(styles, /\.nf-works-panel \.nf-works-calendar \{ bottom: 40px; inset-inline-start: 20px; width: 160px;/);
});

test('mockup calendar and slots stay out of page text and the keyboard tab order', () => {
  assert.match(component, /className="nf-works-illustration"[^>]*aria-hidden="true"/);
  assert.doesNotMatch(component, /October 2026|Select a time|Previous month|Next month/);
  assert.match(component, /src="\/native\/works-times.svg" alt=""/);
  assert.match(component, /src="\/native\/works-calendar.svg" alt=""/);
});
