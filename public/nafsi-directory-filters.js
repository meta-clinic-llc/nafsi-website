(() => {
  const groups = { type: 'filter-type', specialistType: 'filter-specialist', language: 'filter-language', focus: 'filter-focus' };
  const params = new URLSearchParams(location.search);
  // Keep the current directory on screen while the server searches all pages.
  // Only replace it once a complete, successful result is available.
  let searchTimer, controller, searchVersion = 0;
  async function search(input) {
    const version = ++searchVersion;
    controller?.abort();
    controller = new AbortController();
    const next = new URL(location.href);
    if (input.value.trim()) next.searchParams.set('q', input.value.trim()); else next.searchParams.delete('q');
    next.searchParams.set('view_size', window.innerWidth <= 767 ? '10' : '20');
    next.searchParams.delete('therapists_page');
    next.searchParams.delete('therapist_page');
    const results = document.querySelector('#therapists-results, #therapists-results-ar');
    if (!results) return;
    let status = document.querySelector('#nafsi-directory-search-status');
    if (!status) { status = document.createElement('p'); status.id = 'nafsi-directory-search-status'; status.setAttribute('role', 'status'); results.before(status); }
    const ar = results.id.endsWith('-ar');
    status.textContent = ar ? 'جارٍ البحث…' : 'Searching…';
    try {
      const response = await fetch(next.href, { signal: controller.signal, headers: { Accept: 'text/html' } });
      if (!response.ok) throw Error('Search failed');
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      const replacement = doc.getElementById(results.id);
      if (!replacement || replacement.dataset.directoryStatus !== 'ok') throw Error('Directory unavailable');
      if (version !== searchVersion) return;
      results.innerHTML = replacement.innerHTML;
      results.dataset.directoryStatus = 'ok';
      status.textContent = '';
      history.replaceState(null, '', next.href);
    } catch (error) {
      if (error.name !== 'AbortError' && version === searchVersion)
        status.textContent = ar ? 'تعذّر البحث الآن. يرجى المحاولة مجدداً.' : 'Unable to search right now. Please try again.';
    }
  }
  document.addEventListener('input', event => {
    if (!event.target.matches?.('.search-container input[name="q"]')) return;
    clearTimeout(searchTimer);
    ++searchVersion;
    controller?.abort();
    searchTimer = setTimeout(() => search(event.target), 350);
  });
  document.addEventListener('submit', event => {
    const form = event.target;
    if (!form.matches?.('form.search-container')) return;
    let size = form.querySelector('input[name="view_size"]');
    if (!size) { size = document.createElement('input'); size.type = 'hidden'; size.name = 'view_size'; form.append(size); }
    size.value = window.innerWidth <= 767 ? '10' : '20';
  });
  document.addEventListener('change', event => {
    if (event.target.matches?.('.options-group input[type=checkbox]'))
      document.querySelector('#apply-filters')?.classList.toggle('active', Boolean(document.querySelector('.options-group input:checked')));
  });
  document.addEventListener('click', event => {
    const remove = event.target.closest('.remove-chip[data-filter-key][data-filter-value]');
    if (remove) {
      event.preventDefault();
      const next = new URL(location.href);
      const key = remove.dataset.filterKey, value = remove.dataset.filterValue;
      if (!Object.hasOwn(groups, key)) return;
      const kept = next.searchParams.getAll(key).filter(item => item !== value);
      next.searchParams.delete(key);
      kept.forEach(item => next.searchParams.append(key, item));
      next.searchParams.set('view_size', window.innerWidth <= 767 ? '10' : '20');
      next.searchParams.delete('therapists_page'); next.searchParams.delete('therapist_page');
      location.assign(next.href);
      return;
    }
    if (event.target.closest('#apply-filters')) {
      event.preventDefault();
      const next = new URL(location.href);
      next.searchParams.set('view_size', window.innerWidth <= 767 ? '10' : '20');
    next.searchParams.delete('therapists_page');
      next.searchParams.delete('therapist_page');
      for (const [key, className] of Object.entries(groups)) {
        const selected = document.querySelectorAll(`input.${className}:checked`);
        next.searchParams.delete(key);
        selected.forEach(input => next.searchParams.append(key, input.value));
      }
      location.assign(next.href);
    }
    if (event.target.closest('#clear-all-chips, #reset-filters')) {
      event.preventDefault();
      const next = new URL(location.href);
      for (const key of Object.keys(groups)) next.searchParams.delete(key);
      next.searchParams.set('view_size', window.innerWidth <= 767 ? '10' : '20');
    next.searchParams.delete('therapists_page');
      next.searchParams.delete('therapist_page');
      location.assign(next.href);
    }
  });
  function restore() {
    for (const [key, className] of Object.entries(groups)) {
      document.querySelectorAll(`input.${className}`).forEach(input => { input.checked = params.getAll(key).includes(input.value); });
    }
  }
  document.addEventListener('DOMContentLoaded', () => {
    restore();
    const seen = new WeakSet();
    const observer = new MutationObserver(() => {
      document.querySelectorAll('.elementor-popup-modal').forEach(popup => {
        if (!seen.has(popup)) { seen.add(popup); restore(); }
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });
})();
