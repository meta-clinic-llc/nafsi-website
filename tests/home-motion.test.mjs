import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { careScrollScale, heroIsCovered } from '../lib/home-motion.mjs';

test('care image follows the reference viewport progress in both scroll directions', () => {
  const positions = [957, 237, -143, 237, 957];
  assert.deepEqual(positions.map(top => careScrollScale(top, 603.28125, 720)), [1, 1.0365, 1.06522, 1.0365, 1]);
});

test('Arabic scale reaches its limit at half the viewport traversal', () => {
  assert.equal(careScrollScale(150, 420, 720, 'ar'), 1.1);
  assert.equal(careScrollScale(150, 420, 720, 'en'), 1.05);
});

test('scroll scaling stays bounded offscreen and handles hidden panels', () => {
  assert.equal(careScrollScale(5000, 600, 720), 1);
  assert.equal(careScrollScale(-5000, 600, 720), 1.1);
  assert.equal(careScrollScale(0, 0, 720), 1);
  assert.equal(careScrollScale(0, 600, 0), 1);
});

test('hero playback and coverage reverse at the original 150vh boundary', () => {
  assert.deepEqual([0, 720, 1080, 1081, 1400, 1080, 0].map(top => heroIsCovered(top, 720)), [false, false, false, true, true, false, false]);
});

test('flow covers the fixed hero after the reference header offset', async () => {
  const styles = await readFile(new URL('../components/native/home.css', import.meta.url), 'utf8');
  assert.match(styles, /\.nf-home-hero\s*\{\s*position: fixed;/);
  assert.match(styles, /\.nf-home-flow\s*\{[^}]*margin-top: 137px;/);
  assert.match(styles, /\.nf-home-flow\s*\{\s*margin-top: 84px;/);
  assert.match(styles, /\[dir=rtl\] \.nf-home-care\s*\{\s*padding-top: 180px;/);
});

test('scroll motion responds to reduced motion, screen changes and removes listeners', async () => {
  const source = await readFile(new URL('../components/native/CareVisual.jsx', import.meta.url), 'utf8');
  assert.match(source, /prefers-reduced-motion: reduce/);
  assert.match(source, /motion\.matches \|\| !desktop\.matches \? 1/);
  assert.match(source, /cancelAnimationFrame\(frame\)/);
  assert.match(source, /observer\.disconnect\(\)/);
  assert.match(source, /removeEventListener\('scroll', schedule\)/);
});

test('mobile illustrations enter individually once, without replacing slide motion with a fade', async () => {
  const source = await readFile(new URL('../components/native/HowItWorks.jsx', import.meta.url), 'utf8');
  const styles = await readFile(new URL('../components/native/home.css', import.meta.url), 'utf8');
  assert.match(source, /querySelectorAll\('\.nf-works-phone,\.nf-works-specialties,\.nf-works-times,\.nf-works-calendar'\)/);
  assert.match(source, /threshold: 0/);
  assert.match(source, /observer\.unobserve\(entry\.target\)/);
  assert.match(styles, /@keyframes nf-slide-up\s*\{\s*from \{ transform: translate3d\(0,100%,0\);/);
  assert.match(styles, /\[data-visible=true\] \{ animation: nf-slide-up \.75s ease both;/);
  assert.doesNotMatch(styles, /nf-works-enter/);
});

test('desktop logo changes at the viewport boundary rather than one scroll event late', async () => {
  const source = await readFile(new URL('../components/native/Header.jsx', import.meta.url), 'utf8');
  assert.match(source, /window\.innerWidth < 768 \? window\.scrollY <= window\.innerHeight : window\.scrollY < window\.innerHeight/);
});
