import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { fixLegacyScripts } from '../tools/source/fix-legacy-scripts.mjs';

const source = await readFile(new URL('../public/nafsi-directory-filters.js', import.meta.url), 'utf8');
const settle = () => new Promise(resolve => setImmediate(resolve));

function scenario({ locale = 'en', width = 1440, query = '' } = {}) {
  const events = {}, windowEvents = {}, nodes = new Map(), requests = [], timers = new Map(), historyCalls = [];
  const location = new URL(`http://local.test/${locale === 'ar' ? 'ar/المعالجون/' : 'therapists/'}${query}`);
  location.assign = () => assert.fail('A directory interaction must not navigate the document');
  let timerId = 0, popupClosed = 0, popupShow;
  function element(id = '') {
    return { id, childNodes: ['original'], dataset: {}, style: {}, attrs: {},
      setAttribute(key, value) { this.attrs[key] = value; },
      replaceChildren(...children) { this.childNodes = children; },
      before(node) { nodes.set('#' + node.id, node); },
      scrollIntoView() { this.scrolled = true; },
      classList: { toggle(name, active) { this[name] = active; } },
    };
  }
  const results = element(locale === 'ar' ? 'therapists-results-ar' : 'therapists-results');
  const chips = element('selected-filters-container');
  results.dataset.directoryStatus = 'ok';
  const input = { value: location.searchParams.get('q') || '', matches: () => true };
  const hidden = [];
  const form = {
    matches: selector => selector === 'form.search-container',
    querySelector: () => input,
    querySelectorAll: () => hidden.slice(),
    append(node) { node.remove = () => hidden.splice(hidden.indexOf(node), 1); hidden.push(node); },
  };
  const boxes = Object.fromEntries(['type', 'specialist', 'language', 'focus'].map(group => [group, []]));
  const popup = { querySelector: () => ({ click() { popupClosed++; } }) };
  const apply = { ...element('apply-filters'), closest: () => popup };
  nodes.set('#therapists-results, #therapists-results-ar', results);
  nodes.set('#selected-filters-container', chips);
  nodes.set('#apply-filters', apply);
  nodes.set('.search-container input[name="q"]', input);
  nodes.set('form.search-container', form);
  function select(group, values) {
    boxes[group] = values.map(value => ({ value, checked: true }));
  }
  const document = {
    readyState: 'loading', body: {},
    addEventListener(name, callback) { events[name] = callback; },
    querySelector(selector) {
      if (selector === '.options-group input:checked') return Object.values(boxes).flat().find(box => box.checked);
      return nodes.get(selector);
    },
    querySelectorAll(selector) {
      const match = selector.match(/^input\.filter-(type|specialist|language|focus)(:checked)?$/);
      if (match) return boxes[match[1]].filter(box => !match[2] || box.checked);
      return [];
    },
    createElement: () => element(),
  };
  function historyUpdate(method, url) { historyCalls.push({ method, url }); location.href = url; }
  vm.runInNewContext(source, {
    document, location, URL, URLSearchParams, AbortController,
    window: { innerWidth: width, addEventListener(name, callback) { windowEvents[name] = callback; },
      jQuery: () => ({ on(name, callback) { popupShow = callback; } }) },
    history: { pushState: (state, title, url) => historyUpdate('push', url), replaceState: (state, title, url) => historyUpdate('replace', url) },
    setTimeout(callback, delay) { timers.set(++timerId, { callback, delay }); return timerId; },
    clearTimeout(id) { timers.delete(id); },
    MutationObserver: class { observe() {} },
    fetch(url, options) { return new Promise((resolve, reject) => { requests.push({ url, options, resolve, reject }); }); },
    DOMParser: class { parseFromString(doc) { return doc; } },
  });
  events.DOMContentLoaded();
  function click(selector, node = apply, modifiers = {}) {
    const event = { target: { closest: candidate => candidate === selector ? node : null }, button: 0,
      preventDefault() { this.prevented = true; }, ...modifiers };
    events.click(event);
    return event;
  }
  async function respond(index = requests.length - 1, { status = 'ok', missingChips = false, ok = true, redirected = false, label = 'updated' } = {}) {
    const replacement = { ...element(results.id), dataset: { directoryStatus: status }, childNodes: [label] };
    const replacementChips = { ...element(chips.id), childNodes: [label + '-chips'], style: { display: 'flex' } };
    requests[index].resolve({ ok, redirected, text: async () => ({ getElementById: id => id === results.id ? replacement : missingChips ? null : replacementChips }) });
    await settle();
  }
  function runTimer(delay) {
    for (const [id, timer] of timers) if (timer.delay === delay) { timers.delete(id); timer.callback(); break; }
  }
  return { events, windowEvents, location, results, chips, boxes, input, form, hidden, requests, historyCalls, apply,
    select, click, respond, runTimer, popupShow: () => popupShow(), closed: () => popupClosed,
    status: () => nodes.get('#nafsi-directory-search-status')?.textContent };
}

for (const locale of ['en', 'ar']) for (const width of [1440, 390]) {
  test(`${locale} ${width}: Show Results replaces only the directory and chips, without document navigation`, async () => {
    const state = scenario({ locale, width, query: '?therapists_page=2' });
    state.select('language', ['french', 'arabic']);
    state.select('type', ['individual']);
    assert.equal(state.click('#apply-filters').prevented, true);
    assert.equal(state.closed(), 1);
    assert.deepEqual(state.results.childNodes, ['original']);
    assert.equal(state.results.attrs['aria-busy'], 'true');
    const params = new URL(state.requests[0].url).searchParams;
    assert.deepEqual(params.getAll('language'), ['french', 'arabic']);
    assert.equal(params.get('view_size'), width === 390 ? '10' : '20');
    assert.equal(params.has('therapists_page'), false);
    await state.respond();
    assert.deepEqual(state.results.childNodes, ['updated']);
    assert.deepEqual(state.chips.childNodes, ['updated-chips']);
    assert.equal(state.results.attrs['aria-busy'], 'false');
    assert.equal(state.results.scrolled, undefined);
    assert.equal(state.location.search, '?' + params);
    assert.equal(state.historyCalls[0].method, 'push');
    assert.deepEqual(state.hidden.filter(node => node.name === 'language').map(node => node.value), ['french', 'arabic']);
    state.boxes.language[0].checked = false;
    state.popupShow();
    assert.equal(state.boxes.language[0].checked, true);
  });
}

test('removing a chip and resetting filters update asynchronously and retain search text', async () => {
  const state = scenario({ query: '?q=Safa&language=french&language=arabic&therapists_page=2' });
  state.click('.remove-chip[data-filter-key][data-filter-value]', { dataset: { filterKey: 'language', filterValue: 'french' } });
  await state.respond();
  assert.deepEqual(state.location.searchParams.getAll('language'), ['arabic']);
  state.click('#clear-all-chips, #reset-filters');
  await state.respond();
  assert.equal(state.location.searchParams.has('language'), false);
  assert.equal(state.location.searchParams.get('q'), 'Safa');
  assert.equal(state.hidden.some(node => node.name === 'language'), false);
});

test('search submit prevents reload and cancels the pending typing debounce', async () => {
  const state = scenario();
  state.input.value = 'Safa';
  state.events.input({ target: state.input });
  const event = { target: state.form, preventDefault() { this.prevented = true; } };
  state.events.submit(event);
  state.runTimer(350);
  assert.equal(event.prevented, true);
  assert.equal(state.requests.length, 1);
  await state.respond();
  assert.equal(state.location.searchParams.get('q'), 'Safa');
});

test('a late older response cannot overwrite a newer selection or clear its loading state', async () => {
  const state = scenario();
  state.select('language', ['french']); state.click('#apply-filters');
  state.select('language', ['arabic']); state.click('#apply-filters');
  assert.equal(state.requests[0].options.signal.aborted, true);
  await state.respond(0, { label: 'old' });
  assert.deepEqual(state.results.childNodes, ['original']);
  assert.equal(state.results.attrs['aria-busy'], 'true');
  await state.respond(1, { label: 'new' });
  assert.deepEqual(state.results.childNodes, ['new']);
  assert.equal(state.location.searchParams.get('language'), 'arabic');
});

test('typing invalidates an in-flight response before the debounce finishes', async () => {
  const state = scenario();
  state.input.value = 'Safa'; state.events.input({ target: state.input }); state.runTimer(350);
  state.input.value = 'Sarika'; state.events.input({ target: state.input });
  await state.respond(0, { label: 'Safa' });
  assert.deepEqual(state.results.childNodes, ['original']);
  state.runTimer(350);
  await state.respond(1, { label: 'Sarika' });
  assert.deepEqual(state.results.childNodes, ['Sarika']);
  assert.equal(state.historyCalls[0].method, 'replace');
});

for (const invalid of [{ ok: false }, { redirected: true }, { status: 'error' }, { missingChips: true }]) {
  test(`failed/incomplete response keeps previous results, chips and URL: ${JSON.stringify(invalid)}`, async () => {
    const state = scenario({ query: '?language=arabic' });
    const originalUrl = state.location.href;
    state.select('language', ['french']); state.click('#apply-filters');
    await state.respond(0, invalid);
    assert.deepEqual(state.results.childNodes, ['original']);
    assert.deepEqual(state.chips.childNodes, ['original']);
    assert.equal(state.location.href, originalUrl);
    assert.equal(state.results.attrs['aria-busy'], 'false');
    assert.match(state.status(), /Previous results/);
  });
}

test('a timed-out request reports an error instead of leaving the directory busy', async () => {
  const state = scenario(); state.click('#apply-filters');
  state.runTimer(20000);
  assert.equal(state.requests[0].options.signal.aborted, true);
  state.requests[0].reject(Object.assign(Error('timeout'), { name: 'AbortError' }));
  await settle();
  assert.equal(state.results.attrs['aria-busy'], 'false');
  assert.match(state.status(), /Previous results/);
});

test('Back/Forward refreshes results and form selections without adding a history entry', async () => {
  const state = scenario({ query: '?language=arabic' });
  state.location.search = '?language=french&q=Safa';
  state.windowEvents.popstate();
  await state.respond();
  assert.equal(state.input.value, 'Safa');
  assert.equal(state.historyCalls.length, 0);
  state.location.search = '?language=italian';
  state.windowEvents.popstate();
  await state.respond(1, { ok: false });
  assert.equal(state.location.searchParams.get('language'), 'french');
  assert.deepEqual(state.results.childNodes, ['updated']);
});

test('pagination updates in place and scrolls to results; modified clicks remain native', async () => {
  const state = scenario();
  const page = { href: 'http://local.test/therapists/?language=arabic&therapists_page=2#therapists-results' };
  assert.equal(state.click('.therapists-pagination a[href]', page, { metaKey: true }).prevented, undefined);
  assert.equal(state.requests.length, 0);
  assert.equal(state.click('.therapists-pagination a[href]', page).prevented, true);
  await state.respond();
  assert.equal(state.results.scrolled, true);
  assert.equal(state.location.searchParams.get('therapists_page'), '2');
  assert.equal(state.location.hash, '');
  assert.equal(state.click('.therapists-pagination a[href]', { href: 'https://example.com/' }).prevented, undefined);
});

test('generated pages retain cache-busting and native GET search fallback', async () => {
  const generator = await readFile(new URL('../tools/source/directory-content.mjs', import.meta.url), 'utf8');
  for (const [name, locale] of [['ContentP1353', 'en'], ['ContentP2144', 'ar']]) {
    const content = await readFile(new URL(`../components/content/${name}.jsx`, import.meta.url), 'utf8');
    assert.match(content, /nafsi-directory-filters\.js\?ver=async-results-20261210b/);
    assert.ok(content.includes(`<DirectorySearch locale="${locale}" query={directoryQuery} />`));
  }
  const search = await readFile(new URL('../components/therapists/DirectorySearch.mjs', import.meta.url), 'utf8');
  assert.match(search, /method: 'get'/);
  assert.match(generator, /nafsi-directory-filters\.js\?ver=async-results-20261210b/);
});

test('Arabic pagination also works after opening a lowercase percent-encoded menu link', async () => {
  const state = scenario({ locale: 'ar' });
  const page = { href: state.location.href + '?therapists_page=2' };
  state.location.pathname = state.location.pathname.toLowerCase();
  assert.equal(state.click('.therapists-pagination a[href]', page).prevented, true);
  await state.respond();
  assert.equal(state.location.searchParams.get('therapists_page'), '2');
});

test('regeneration does not restore the broken delayed Arabic popup close handler', async () => {
  const popup = await readFile(new URL('../components/site/Popup2188.jsx', import.meta.url), 'utf8');
  const handler = ' onclick=\\"setTimeout(function(){ if(typeof elementorProFrontend !== \'undefined\'){ elementorProFrontend.modules.popup.closePopup(); } }, 500);\\"';
  const before = popup.replace('id=\\"apply-filters\\" type=\\"button\\"', 'id=\\"apply-filters\\" type=\\"button\\"' + handler);
  assert.notEqual(before, popup);
  assert.equal(fixLegacyScripts(before, 'Popup2188'), popup);
  assert.equal(fixLegacyScripts(popup, 'Popup2188'), popup);
  assert.doesNotMatch(popup, /closePopup\(/);
});
