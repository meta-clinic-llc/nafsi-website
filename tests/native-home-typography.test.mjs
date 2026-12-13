import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const styles = await readFile(new URL('../components/native/home.css', import.meta.url), 'utf8');
const desktop = styles.split('@media (max-width:1024px)')[0];
const mobile = styles.split('@media (max-width:767px)')[1];

test('homepage desktop type keeps the measured WordPress sizes between breakpoints', () => {
  assert.match(desktop, /\.nf-home \.nf-hero-headline\s*\{\s*font-size:\s*76px;/);
  assert.match(desktop, /\.nf-hero-tagline\s*\{\s*font-size:\s*34px;/);
  for (const selector of ['.nf-home-care h2', '.nf-home-therapists .nf-section-intro>h2', '.nf-home-works>h2']) {
    const rule = desktop.slice(desktop.indexOf(selector)).split('}')[0];
    assert.ok(desktop.includes(selector), selector);
    assert.match(rule, /font-size:\s*60px;/, selector);
    assert.doesNotMatch(rule, /clamp\(/, selector);
  }
});

test('generic home headings do not override the shared FAQ typography', () => {
  assert.match(desktop, /\.nf-home :where\(h2\)\s*\{/);
  assert.doesNotMatch(desktop, /\.nf-home h2\s*\{/);
  assert.doesNotMatch(styles, /\.nf-home h2\s*\{\s*font-size:\s*36px/);
});

test('mobile headings preserve the reference size without leaking desktop type', () => {
  assert.ok(mobile);
  assert.match(mobile, /\.nf-home h2\s*\{\s*font-size:\s*30px;/);
  assert.match(mobile, /\.nf-home \.nf-hero-headline\s*\{\s*font-size:\s*33px;/);
  assert.match(mobile, /\.nf-hero-tagline\s*\{\s*font-size:\s*14px;\s*line-height:\s*1\.3;/);
});

test('care image uses the reference flex proportions with a separate mobile layout', () => {
  assert.match(desktop, /\.nf-care-panel\s*\{\s*display:\s*flex;/);
  assert.match(desktop, /\.nf-care-visual\s*\{\s*width:\s*35%;[^}]*align-self:\s*start;/);
  assert.match(desktop, /\.nf-care-copy\s*\{\s*width:\s*65%;/);
  assert.match(mobile, /\.nf-care-panel\s*\{\s*display:\s*grid;/);
  assert.match(mobile, /\.nf-care-copy,\[dir=rtl\] \.nf-care-copy\s*\{\s*width:\s*auto;/);
});

test('Arabic typography and care composition follow their own reference', () => {
  assert.match(desktop, /\[dir=rtl\] \.nf-home \.nf-hero-headline\s*\{\s*font-size:\s*78px;/);
  assert.match(desktop, /\[dir=rtl\] \.nf-home \.nf-faq-intro>h2\s*\{\s*font-size:\s*48px;/);
  assert.match(desktop, /\[dir=rtl\] \.nf-care-panel\s*\{\s*flex-direction:\s*row-reverse;/);
  assert.match(desktop, /\[dir=rtl\] \.nf-care-image\s*\{\s*width:\s*95%;\s*margin-inline-start:\s*auto;/);
  assert.match(mobile, /\.nf-care-visual,\[dir=rtl\] \.nf-care-visual\s*\{[^}]*padding:\s*0 12px;/);
});

test('mobile navigation retains the measured light font weight and vector close icon', async () => {
  const shared = await readFile(new URL('../components/native/native.css', import.meta.url), 'utf8');
  const header = await readFile(new URL('../components/native/Header.jsx', import.meta.url), 'utf8');
  assert.match(shared, /\.nf-mobile-menu nav>a\s*\{[^}]*font-weight:\s*300;/);
  assert.match(shared, /\.nf-mobile-menu-head \.nf-language\s*\{[^}]*font-weight:\s*300;/);
  assert.match(header, /<Icon name="close"\s*\/>/);
});
