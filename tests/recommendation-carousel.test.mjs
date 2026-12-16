import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../public/nafsi-recommendations.js', import.meta.url), 'utf8');
function scenario({ ar = false, native = false, reduced = false, total = 6, visible = 3 } = {}) {
  function element() {
    return { dataset: {}, attrs: {}, children: [], events: {},
      setAttribute(key, value) { this.attrs[key] = value; },
      getAttribute(key) { return this.attrs[key]; },
      append(...nodes) { this.children.push(...nodes); },
      addEventListener(name, callback) { this.events[name] = callback; },
    };
  }
  const slides = Array.from({ length: total }, () => ({ getBoundingClientRect: () => ({ width: 300 }) }));
  const viewport = { ...element(), scrollLeft: 0, clientWidth: visible * 332 - 32,
    scrollTo(options) { this.lastScroll = options; this.scrollLeft = options.left; this.events.scroll?.(); },
  };
  viewport.attrs.dir = ar ? 'rtl' : 'ltr';
  const handlers = {}, movements = [];
  const slider = { realIndex: 0, on(name, callback) { handlers[name] = callback; },
    slideNext(speed) { movements.push({ direction: 1, speed }); this.realIndex = (this.realIndex + 1) % total; handlers.slideChange?.(); },
    slidePrev(speed) { movements.push({ direction: -1, speed }); this.realIndex = (this.realIndex - 1 + total) % total; handlers.slideChange?.(); },
    autoplay: { running: true, stop() { this.running = false; handlers.autoplayStop?.(); }, start() { this.running = true; handlers.autoplayStart?.(); } },
  };
  if (!native) viewport.swiper = slider;
  const widget = { ...element(), querySelector: () => viewport, querySelectorAll: () => slides };
  const media = { matches: reduced, addEventListener(name, callback) { this.changed = callback; } };
  const document = { readyState: 'complete', querySelectorAll: () => [widget], createElement: element };
  let observer;
  const context = { document, window: { matchMedia: () => media }, MutationObserver: class { constructor(callback) { observer = callback; } observe() {} } };
  vm.runInNewContext(source, context);
  const [previous, count, next, toggle] = widget.children[0]?.children || [];
  function key(key, extra = {}) {
    const event = { key, preventDefault() { this.prevented = true; }, ...extra };
    viewport.events.keydown(event);
    return event;
  }
  return { widget, viewport, slider, previous, count, next, toggle, movements, media, key,
    connect() { viewport.swiper = slider; observer(); }, repeat() { vm.runInNewContext(source, context); } };
}

for (const ar of [false, true]) {
  test(`${ar ? 'Arabic' : 'English'} carousel moves next/previous, wraps and keeps content in place`, () => {
    const state = scenario({ ar });
    assert.equal(state.count.textContent, '1 / 6');
    state.next.events.click();
    assert.equal(state.count.textContent, '2 / 6');
    assert.equal(state.slider.autoplay.running, false);
    state.previous.events.click();
    state.previous.events.click();
    assert.equal(state.count.textContent, '6 / 6');
    assert.equal(state.next.attrs['aria-label'], ar ? 'المقال التالي' : 'Next article');
    assert.equal(state.next.attrs['aria-controls'], state.viewport.id);
    assert.equal(state.widget.attrs.role, 'region');
    state.repeat();
    assert.equal(state.widget.children.length, 1);
  });

  test(`${ar ? 'RTL' : 'LTR'} keyboard navigation follows the visual direction`, () => {
    const state = scenario({ ar });
    assert.equal(state.key(ar ? 'ArrowLeft' : 'ArrowRight').prevented, true);
    assert.equal(state.slider.realIndex, 1);
    state.key(ar ? 'ArrowRight' : 'ArrowLeft');
    assert.equal(state.slider.realIndex, 0);
    assert.equal(state.key('ArrowRight', { metaKey: true }).prevented, undefined);
  });

  for (const visible of [1, 2, 3]) test(`${ar ? 'RTL' : 'LTR'} native fallback scrolls and wraps with ${visible} cards visible`, () => {
    const state = scenario({ ar, native: true, visible });
    assert.equal(state.toggle.hidden, true);
    state.next.events.click();
    assert.equal(state.viewport.scrollLeft, ar ? -332 : 332);
    assert.equal(state.count.textContent, '2 / 6');
    state.previous.events.click();
    state.previous.events.click();
    assert.equal(Math.abs(state.viewport.scrollLeft), (6 - visible) * 332);
    state.next.events.click();
    assert.equal(Math.abs(state.viewport.scrollLeft), 0);
  });
}

test('automatic sliding can be paused and resumed; keyboard focus pauses it', () => {
  const state = scenario();
  state.toggle.events.click();
  assert.equal(state.slider.autoplay.running, false);
  assert.equal(state.toggle.attrs['aria-label'], 'Start automatic sliding');
  state.toggle.events.click();
  assert.equal(state.slider.autoplay.running, true);
  state.viewport.events.focusin();
  assert.equal(state.slider.autoplay.running, false);
  state.slider.autoplay.start();
  assert.equal(state.slider.autoplay.running, false, 'Leaving a hover target must not undo a manual pause');
});

test('reduced motion stops automatic sliding and removes navigation animation', () => {
  const state = scenario({ reduced: true });
  assert.equal(state.slider.autoplay.running, false);
  state.next.events.click();
  assert.equal(state.movements[0].speed, 0);
  const fallback = scenario({ reduced: true, native: true });
  fallback.next.events.click();
  assert.equal(fallback.viewport.lastScroll.behavior, 'instant');
});

test('late Swiper initialization preserves a manual pause and does not duplicate controls', () => {
  const state = scenario({ native: true });
  state.next.events.click();
  state.connect();
  assert.equal(state.slider.autoplay.running, false);
  assert.equal(state.toggle.hidden, false);
  state.next.events.click();
  assert.equal(state.slider.realIndex, 1);
  state.connect();
  assert.equal(state.widget.children.length, 1);
});

test('empty/single-card collections do not create misleading carousel controls', () => {
  for (const total of [0, 1]) assert.equal(scenario({ total }).widget.children.length, 0);
});

test('all 22 article pages retain six recommendations in the React loop carousel', async () => {
  let count = 0;
  const directory = new URL('../content/site/pages/', import.meta.url);
  for (const file of await readdir(directory)) {
    if (!file.endsWith('.json')) continue;
    const page = JSON.parse(await readFile(new URL(file, directory)));
    if (!['SinglePost1802', 'SinglePost2384'].includes(page.template)) continue;
    assert.equal(page.data.recommendationIds.length, 6, file);
    assert.equal(new Set(page.data.recommendationIds).size, 6, file);
    count++;
  }
  assert.equal(count, 22);
  const article = await readFile(new URL('../components/native/Article.jsx', import.meta.url), 'utf8');
  // The article page uses the shared Swiper-based carousel (kind "recommended"), matching the live loop carousel.
  assert.match(article, /import HomeCarousel from '\.\/HomeCarousel.jsx'/);
  assert.match(article, /<HomeCarousel kind="recommended"/);
  assert.doesNotMatch(article, /import Carousel from '\.\/Carousel.jsx'/);
  assert.match(article, /article.mobileRecommendations/);
  assert.doesNotMatch(article, /nafsi-recommendations\.js|elementor|swiper/);
  const carousel = await readFile(new URL('../components/native/HomeCarousel.jsx', import.meta.url), 'utf8');
  const recommended = carousel.match(/recommended: \{[\s\S]*?\n  \},/)?.[0] || '';
  assert.match(recommended, /spaceBetween: 32/);
  assert.match(recommended, /speed: 500/);
  assert.match(recommended, /autoplay: \{ delay: 5000, disableOnInteraction: true \}/);
  assert.match(recommended, /breakpoints: \{ 768: \{ slidesPerView: 2 \}, 1024: \{ slidesPerView: 3 \} \}/);
  assert.match(carousel, /kind === 'news' \|\| kind === 'recommended'/);
  const css = await readFile(new URL('../components/native/content.css', import.meta.url), 'utf8');
  assert.match(css, /\(100% - 64px\)\/3/);
  assert.match(css, /\(100% - 32px\)\/2/);
  assert.match(css, /max-width:767px/);
  assert.match(css, /scroll-snap-type:x mandatory/);
  assert.match(css, /overflow-x:auto/);
  assert.match(css, /min-width:0/);
});
