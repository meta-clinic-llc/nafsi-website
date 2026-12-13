(() => {
  const groups = { type: 'filter-type', specialistType: 'filter-specialist', language: 'filter-language', focus: 'filter-focus' };
  let searchTimer, controller, pendingUrl, requestVersion = 0;
  let committedUrl = new URL(location.href);

  function sameDirectory(next) {
    try { return next.origin === location.origin && decodeURI(next.pathname) === decodeURI(location.pathname); }
    catch { return false; }
  }

  function firstPage() {
    const next = new URL(pendingUrl || location.href);
    const input = document.querySelector('.search-container input[name="q"]');
    const query = input?.value.trim();
    if (query) next.searchParams.set('q', query); else next.searchParams.delete('q');
    next.searchParams.set('view_size', window.innerWidth <= 767 ? '10' : '20');
    next.searchParams.delete('therapists_page');
    next.searchParams.delete('therapist_page');
    next.hash = '';
    return next;
  }

  function restore(params = new URLSearchParams(location.search)) {
    for (const [key, className] of Object.entries(groups)) {
      document.querySelectorAll(`input.${className}`).forEach(input => { input.checked = params.getAll(key).includes(input.value); });
    }
    document.querySelector('#apply-filters')?.classList.toggle('active', Boolean(document.querySelector('.options-group input:checked')));
  }

  function syncForm(params) {
    const form = document.querySelector('form.search-container');
    if (!form) return;
    form.querySelector('input[name="q"]').value = params.get('q') || '';
    form.querySelectorAll('input[type="hidden"]').forEach(input => {
      if (Object.hasOwn(groups, input.name) || input.name === 'view_size') input.remove();
    });
    for (const key of [...Object.keys(groups), 'view_size']) {
      for (const value of params.getAll(key)) {
        const input = document.createElement('input');
        input.type = 'hidden'; input.name = key; input.value = value;
        form.append(input);
      }
    }
  }

  function closePopup(button) {
    button.closest('.elementor-popup-modal')?.querySelector('.dialog-close-button, .dialog-lightbox-close-button')?.click();
  }

  async function updateDirectory(next, { historyMode = 'push', scroll = false } = {}) {
    const results = document.querySelector('#therapists-results, #therapists-results-ar');
    const chips = document.querySelector('#selected-filters-container');
    if (!results || !chips || !sameDirectory(next)) return;
    clearTimeout(searchTimer);
    const version = ++requestVersion;
    controller?.abort();
    controller = new AbortController();
    const requestController = controller;
    const timeout = setTimeout(() => requestController.abort(), 20000);
    next.hash = '';
    pendingUrl = next.href;
    let status = document.querySelector('#nafsi-directory-search-status');
    if (!status) { status = document.createElement('p'); status.id = 'nafsi-directory-search-status'; status.setAttribute('role', 'status'); results.before(status); }
    const ar = results.id.endsWith('-ar');
    status.textContent = ar ? 'جارٍ تحديث النتائج…' : 'Updating results…';
    results.setAttribute('aria-busy', 'true');
    results.setAttribute('aria-live', 'polite');
    try {
      const response = await fetch(next.href, { signal: requestController.signal, headers: { Accept: 'text/html' } });
      if (!response.ok || response.redirected) throw Error('Directory request failed');
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      const replacement = doc.getElementById(results.id);
      const replacementChips = doc.getElementById(chips.id);
      if (!replacement || replacement.dataset.directoryStatus !== 'ok' || !replacementChips) throw Error('Directory unavailable');
      if (version !== requestVersion) return;
      results.replaceChildren(...replacement.childNodes);
      chips.replaceChildren(...replacementChips.childNodes);
      chips.style.display = replacementChips.style.display;
      results.dataset.directoryStatus = 'ok';
      status.textContent = '';
      syncForm(next.searchParams);
      restore(next.searchParams);
      if (historyMode === 'replace') history.replaceState(null, '', next.href);
      else if (historyMode === 'push' && next.href !== location.href) history.pushState(null, '', next.href);
      committedUrl = new URL(next.href);
      if (scroll) results.scrollIntoView({ block: 'start' });
    } catch (error) {
      if (version === requestVersion) {
        status.textContent = ar ? 'تعذّر تحديث النتائج. النتائج السابقة ما زالت ظاهرة؛ يرجى المحاولة مجدداً.' : 'Unable to update results. Previous results are still shown; please try again.';
        if (historyMode === 'none') history.replaceState(null, '', committedUrl.href);
        restore(committedUrl.searchParams);
      }
    } finally {
      clearTimeout(timeout);
      if (version === requestVersion) {
        pendingUrl = null;
        results.setAttribute('aria-busy', 'false');
      }
    }
  }
  document.addEventListener('input', event => {
    if (!event.target.matches?.('.search-container input[name="q"]')) return;
    clearTimeout(searchTimer);
    ++requestVersion;
    controller?.abort();
    searchTimer = setTimeout(() => updateDirectory(firstPage(), { historyMode: 'replace' }), 350);
  });
  document.addEventListener('submit', event => {
    if (!event.target.matches?.('form.search-container')) return;
    event.preventDefault();
    updateDirectory(firstPage());
  });
  document.addEventListener('change', event => {
    if (event.target.matches?.('.options-group input[type=checkbox]'))
      document.querySelector('#apply-filters')?.classList.toggle('active', Boolean(document.querySelector('.options-group input:checked')));
  });
  document.addEventListener('click', event => {
    const page = event.target.closest('.therapists-pagination a[href]');
    if (page && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) {
      const next = new URL(page.href);
      if (!sameDirectory(next)) return;
      event.preventDefault();
      updateDirectory(next, { scroll: true });
      return;
    }
    const remove = event.target.closest('.remove-chip[data-filter-key][data-filter-value]');
    if (remove) {
      event.preventDefault();
      const next = firstPage();
      const key = remove.dataset.filterKey, value = remove.dataset.filterValue;
      if (!Object.hasOwn(groups, key)) return;
      const kept = next.searchParams.getAll(key).filter(item => item !== value);
      next.searchParams.delete(key);
      kept.forEach(item => next.searchParams.append(key, item));
      updateDirectory(next);
      return;
    }
    const apply = event.target.closest('#apply-filters');
    if (apply) {
      event.preventDefault();
      const next = firstPage();
      for (const [key, className] of Object.entries(groups)) {
        const selected = document.querySelectorAll(`input.${className}:checked`);
        next.searchParams.delete(key);
        selected.forEach(input => next.searchParams.append(key, input.value));
      }
      closePopup(apply);
      updateDirectory(next);
      return;
    }
    if (event.target.closest('#clear-all-chips, #reset-filters')) {
      event.preventDefault();
      const next = firstPage();
      for (const key of Object.keys(groups)) next.searchParams.delete(key);
      restore(next.searchParams);
      updateDirectory(next);
    }
  });
  window.addEventListener('popstate', () => updateDirectory(new URL(location.href), { historyMode: 'none' }));
  function initialize() {
    restore();
    window.jQuery?.(document).on('elementor/popup/show', () => restore());
    const seen = new WeakSet();
    const observer = new MutationObserver(() => {
      document.querySelectorAll('.elementor-popup-modal').forEach(popup => {
        if (!seen.has(popup)) { seen.add(popup); restore(); }
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize);
  else initialize();
})();
