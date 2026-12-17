// Load each upstream page sequentially. For text search, read the complete
// filtered directory before matching both languages, then paginate the matches.
export const THERAPIST_ENDPOINT = 'https://api.nafsihealth.com/api/public/therapists';
const UPSTREAM_PAGE_SIZE = 20;
const FRESH_MS = 5 * 60_000;
const RETRY_MS = 2_000;
const caches = new WeakMap();
const MAX_PAGES = 25;
// Only cache public, unfiltered pages. Search terms and filters are never stored.
// A short-lived last successful response permits an explicitly-labelled fallback
// after an outage; on a cold start we report the outage honestly.
const FALLBACK_MS = 10 * 60 * 1000;
export const FILTERS = ['type', 'specialistType', 'language', 'focus'];

export function directoryPage(value) {
  if (typeof value !== 'string' || !/^[1-9]\d{0,2}$/.test(value)) return 1;
  return Number(value);
}
export function directoryQuery(params, mobile = false) {
  const q = (params.get('q') || '').trim().slice(0, 150);
  const filters = {};
  for (const key of FILTERS) {
    const values = [...new Set(params.getAll(key).filter(value => value && value.length <= 150))].slice(0, 40);
    if (values.length) filters[key] = values;
  }
  const rawSize = params.get('view_size');
  // WordPress initially serves 20 cards on both devices; the browser asks
  // for 10 after a mobile search or filter interaction.
  const size = rawSize === '10' ? 10 : 20;
  return { q, filters, size, page: directoryPage(params.get('therapists_page') || params.get('therapist_page')) };
}
function normalize(value) { return String(value ?? '').normalize('NFKC').toLocaleLowerCase().replace(/[\s_\-/]+/g, '').trim(); }
const LANGUAGE_CODES = { arabic: 'ar', english: 'en', french: 'fr', turkish: 'tr', hindi: 'hi', urdu: 'ur', italian: 'it', tagalog: 'tl', russian: 'ru' };
const LANGUAGE_NAMES = { ar: 'العربية', en: 'الإنكليزية', fr: 'الفرنسية', it: 'الإيطالية', ur: 'الأردية', hi: 'الهندية', tr: 'التركية', tl: 'التاغالوغية', ru: 'الروسية' };
function valuesOf(input) {
  if (Array.isArray(input)) return input.flatMap(valuesOf);
  if (input && typeof input === 'object') return Object.values(input).flatMap(valuesOf);
  return typeof input === 'string' ? [normalize(input)] : [];
}
function selectedValues(filters, key) {
  return Array.isArray(filters[key]) ? filters[key] : typeof filters[key] === 'string' ? [filters[key]] : [];
}
export function matchesFilters(item, filters) {
  const fields = { type: item.type, specialistType: item.specialistType, focus: [item.focusAreas, item.specializations], language: item.languages };
  return FILTERS.every(key => {
    const selected = selectedValues(filters, key);
    if (!selected.length) return true;
    const actual = valuesOf(fields[key]);
    return selected.some(value => {
      const v = normalize(value);
      const code = key === 'language' ? LANGUAGE_CODES[v] : undefined;
      if (actual.includes(v) || (code && actual.includes(code))) return true;
      // Keep the old Arabic directory's partial category matching, while
      // requiring exact language codes to avoid EN matching French.
      return key !== 'language' && actual.some(a => a.length >= 3 && v.length >= 3 && (a.includes(v) || v.includes(a)));
    });
  });
}
function matchesSearch(item, query) {
  if (!query) return true;
  // The original Arabic search includes the visible card and data attributes,
  // so names alone are insufficient: specialisations, languages and service
  // type must remain searchable too, across the complete directory.
  const languages = valuesOf(item.languages);
  const languageNames = languages.flatMap(code => [LANGUAGE_NAMES[code], ...Object.keys(LANGUAGE_CODES).filter(name => LANGUAGE_CODES[name] === code)]).filter(Boolean);
  const values = valuesOf([item.name, item.name_ar, item.title, item.title_ar, item.type, item.specialistType, item.focusAreas, item.specializations, item.languages, languageNames]);
  return values.some(value => value.includes(query));
}
export function filterTherapists(items, query = {}) {
  const normalized = normalize(query.q || '').slice(0, 150);
  return items.filter(item => matchesFilters(item, query.filters || {}) && matchesSearch(item, normalized));
}
export async function loadTherapistCatalog(get, { budgetMs } = {}) {
  if (typeof get !== 'function') throw new TypeError('A serialised upstream reader is required');
  let timer;
  try {
    // A slow shared refresh may finish after server rendering. Prefer the last
    // complete in-memory roster (even an empty one) on a timeout or failure.
    const refresh = loadAll(get);
    const data = Number.isFinite(budgetMs) ? await Promise.race([
      refresh,
      new Promise((_, reject) => { timer = setTimeout(() => reject(Error('Directory request timed out')), budgetMs); }),
    ]) : await refresh;
    return { ok: true, stale: false, data };
  } catch {
    const cached = stateFor(get).full;
    return cached && cached.staleUntil > Date.now()
      ? { ok: true, stale: true, data: cached.items }
      : { ok: false, stale: false, data: [] };
  } finally {
    clearTimeout(timer);
  }
}
function valid(item) {
  return item && typeof item.id === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(item.id) &&
    typeof item.name === 'string' && item.name.trim();
}
// Each upstream reader has its own cache. Terms and filter selections are never
// cached. A shared in-flight load means abandoned SSR searches and their newer
// replacements do not independently fetch all pages.
function stateFor(get) {
  let state = caches.get(get);
  if (!state) { state = { full: null, pending: null, retryAt: 0 }; caches.set(get, state); }
  return state;
}
async function loadAll(get) {
  const state = stateFor(get);
  if (state.full && state.full.freshUntil > Date.now()) return state.full.items;
  if (state.pending) return state.pending;
  if (state.retryAt > Date.now()) throw Error('Directory is temporarily unavailable');
  async function read(number) {
    const url = new URL(THERAPIST_ENDPOINT);
    url.searchParams.set('page', String(number));
    url.searchParams.set('pageSize', String(UPSTREAM_PAGE_SIZE));
    const { data, meta } = JSON.parse(await get(url));
    if (!Array.isArray(data) || data.some(x => !valid(x)) || !meta || meta.page !== number ||
        !Number.isInteger(meta.totalPages) || meta.totalPages < 0 || meta.totalPages > MAX_PAGES ||
        !Number.isInteger(meta.total) || meta.total < 0 || !Number.isInteger(meta.pageSize) || meta.pageSize < 1) throw Error('Invalid response');
    return { data, meta };
  }
  state.pending = (async () => {
    const first = await read(1);
    const all = [...first.data];
    for (let i = 2; i <= first.meta.totalPages; i++) {
      const part = await read(i);
      if (part.meta.totalPages !== first.meta.totalPages || part.meta.total !== first.meta.total) throw Error('Directory changed during load');
      all.push(...part.data);
    }
    if (all.length !== first.meta.total || new Set(all.map(item => item.id)).size !== all.length) throw Error('Incomplete directory');
    state.full = { items: all, freshUntil: Date.now() + FRESH_MS, staleUntil: Date.now() + FALLBACK_MS };
    return all;
  })();
  try { return await state.pending; }
  catch (error) { state.retryAt = Date.now() + RETRY_MS; throw error; }
  finally { state.pending = null; }
}
export async function loadTherapistDirectory({ page = 1, q = '', filters = {}, size = 20, get } = {}) {
  if (typeof get !== 'function') throw new TypeError('A serialised upstream reader is required');
  page = directoryPage(String(page));
  size = size === 10 ? 10 : 20;
  q = normalize(q).slice(0, 150);
  let all, stale = false;
  try { all = await loadAll(get); }
  catch {
    const cached = stateFor(get).full;
    if (q || Object.keys(filters).length || !cached || cached.staleUntil <= Date.now()) return { ok: false };
    all = cached.items;
    stale = true;
  }
  const matches = all.filter(item => matchesFilters(item, filters) && matchesSearch(item, q));
  const totalPages = Math.ceil(matches.length / size);
  return { ok: true, stale, data: matches.slice((page - 1) * size, page * size), meta: { page, pageSize: size, total: matches.length, totalPages } };
}
