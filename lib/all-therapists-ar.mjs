import { paginateArabicTherapists } from './arabic-pagination.mjs';

export function allArabicTherapists(document, profiles) {
  document = paginateArabicTherapists(document, profiles);
  const scriptPattern = /<script>\s*\(function \(\) \{\s*const profiles = [\s\S]*?<\/script>/;
  const match = document.match(scriptPattern);
  if (!match) throw new Error('Arabic pagination script not found');
  let script = match[0];
  script = script.replace(/  const initial = grid\.innerHTML;[\s\S]*?(?=  const escape =)/, '');
  script = script.replace(/  const href = page => \{[\s\S]*?(?=  function card\(t\) \{)/, '');
  script = script.replace(/  function show\(page\) \{[\s\S]*?\}\)\(\);\s*<\/script>/, `  nav.style.display = 'none';
  let loading = false;
  const warning = document.createElement('p');
  warning.setAttribute('role', 'status');
  warning.style.display = 'none';
  wrapper.insertBefore(warning, grid);
  async function loadAll() {
    if (loading) return;
    loading = true;
    warning.style.display = 'none';
    grid.style.opacity = '0.5';
    try {
      let data = [], page = 1, totalPages = 1;
      do {
        const result = await window.nafsiDirectoryRequest('/api/public/therapists?page=' + page + '&pageSize=20');
        if (!Array.isArray(result.data) || !Number.isInteger(result.meta?.totalPages) || result.meta.totalPages < 0 || (result.meta.totalPages === 0 && result.data.length !== 0) || result.meta.totalPages > 100) throw new Error('Invalid directory response');
        data.push(...result.data);
        totalPages = result.meta.totalPages;
        page++;
      } while (page <= totalPages);
      grid.innerHTML = data.map(card).join('');
      nav.style.display = 'none';
      if (typeof window.nafsiApplyDirectoryRatings === 'function') window.nafsiApplyDirectoryRatings();
      const input = document.getElementById('searchInputAR');
      if (typeof window.searchTherapistsAR === 'function') window.searchTherapistsAR(input?.value || '');
    } catch (_) {
      warning.textContent = 'تعذر تحميل جميع المعالجين. يرجى المحاولة مرة أخرى.';
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.textContent = 'إعادة المحاولة';
      retry.addEventListener('click', loadAll);
      warning.appendChild(retry);
      warning.style.display = '';
      nav.style.display = 'none';
    } finally { loading = false; grid.style.opacity = '1'; }
  }
  loadAll();
})();
</script>`);
  if (!script.includes('async function loadAll()')) throw new Error('Arabic directory script changed');
  return document.replace(scriptPattern, () => script);
}
