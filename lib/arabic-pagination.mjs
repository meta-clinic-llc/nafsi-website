export function paginateArabicTherapists(document, profiles) {
  if (!document.includes('class="nafsi-therapists-results-wrapper-ar"')) return document;
  const profilesById = Object.fromEntries(profiles.map(p => [p.id, {slug:p.slug, image:p.image}]));
  const data = JSON.stringify(profilesById).replaceAll('<', '\\u003c');
  // The archived English jQuery filter script is inert on this Arabic layout;
  // its handlers nevertheless send extra requests when the Arabic filters change.
  document = document.replace(/<script>\s*jQuery\(document\)\.ready\(function \(\$\) \{\s*let selectedState = \{[\s\S]*?<\/script>/, '');
  const script = `<script>
(function () {
  const profiles = ${data};
  const wrapper = document.querySelector('.nafsi-therapists-results-wrapper-ar');
  if (!wrapper) return;
  const grid = wrapper.querySelector('.therapists-grid');
  const nav = wrapper.querySelector('.therapists-pagination');
  if (!grid || !nav) return;
  const initial = grid.innerHTML;
  let data2 = null;
  let loading = false;
  let wanted = 1;
  let active = 1;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, x => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
  const attribute = value => escape(JSON.stringify(value ?? ''));
  const href = page => {
    const url = new URL(location.href);
    if (page === 1) url.searchParams.delete('therapist_page');
    else url.searchParams.set('therapist_page', String(page));
    return url.pathname + url.search + url.hash;
  };
  function drawNav() {
    nav.innerHTML = (active === 1 ? '<span class="current">1</span>' : '<a href="' + escape(href(1)) + '">1</a>') +
      (active === 2 ? '<span class="current">2</span>' : '<a href="' + escape(href(2)) + '">2</a>') +
      '<a class="prev-next" href="' + escape(href(active === 1 ? 2 : 1)) + '">' + (active === 1 ? 'التالي' : 'السابق') + '</a>';
  }
  function card(t) {
    const languageLabels = {AR: 'العربية', EN: 'الإنكليزية', FR: 'الفرنسية', IT: 'الإيطالية', UR: 'الأردية', HI: 'الهندية'};
    const languageNames = languages => (Array.isArray(languages) ? languages : []).map(value => {
      const original = String(value ?? '');
      return languageLabels[original.trim().toUpperCase()] || original;
    }).join('، ');
    const known = profiles[t.id];
    const name = t.name_ar || t.name || '';
    const title = t.title_ar || t.title || '';
    const link = known ? '/ar/المعالجون/' + known.slug + '/' : '/ar/المعالج/?id=' + encodeURIComponent(t.id);
    const photo = known?.image || t.photoUrl || t.imageUrl || '';
    const stars = Number.isInteger(t.reviewCount) && t.reviewCount > 0 && typeof t.averageRating === 'number' && Number.isFinite(t.averageRating) && t.averageRating > 0 && t.averageRating <= 5
      ? '<div class="therapist-rating-badge nafsi-live-rating"><img src="/wp-content/uploads/2026/08/Vector-18.svg" alt="" class="rating-icon"><span>' + escape(t.averageRating.toFixed(1)) + '/5</span></div>' : '';
    return '<a class="therapist-card-link" href="' + escape(link) + '" data-id="' + escape(t.id) + '" data-name="' + attribute(name) + '" data-name-en="' + attribute(t.name) + '" data-title="' + attribute(title) + '" data-type="' + attribute(t.type) + '" data-specialist="' + attribute(t.specialistType) + '" data-focus="' + attribute(t.focusAreas) + '" data-specializations="' + attribute(t.specializations) + '" data-languages="' + attribute(t.languages) + '">' +
      '<article class="therapist-card">' + stars + '<div class="therapist-content-wrapper"><div class="therapist-info"><h3 class="therapist-name">' + escape(name) + '</h3><p class="therapist-title">' + escape(title) + '</p><div class="therapist-meta"><div class="meta-item"><img src="/wp-content/uploads/2026/08/Icon-Stroke-12.svg" alt=""><span>' + escape(t.yearsOfExperience ?? 0) + ' سنة</span></div><div class="meta-item"><img src="/wp-content/uploads/2026/08/Icon-Stroke-13.svg" alt=""><span>' + escape(languageNames(t.languages)) + '</span></div></div></div><div class="therapist-image"><img src="' + escape(photo) + '" alt="' + escape(name) + '" loading="lazy"><div class="therapist-image-overlay"></div></div></div><span class="therapist-card-btn">قراءة المزيد</span></article></a>';
  }
  function show(page) {
    active = page;
    grid.innerHTML = page === 1 ? initial : data2.map(card).join('');
    if (typeof window.nafsiApplyDirectoryRatings === 'function') window.nafsiApplyDirectoryRatings();
    drawNav();
    const input = document.getElementById('searchInputAR');
    if (typeof window.searchTherapistsAR === 'function') window.searchTherapistsAR(input?.value || '');
  }
  async function change(page) {
    wanted = page;
    if (page === 1) { show(1); return; }
    if (data2) { show(2); return; }
    if (loading) return;
    loading = true;
    grid.style.opacity = '0.5';
    try {
      const data = await window.nafsiDirectoryRequest('/api/public/therapists?page=2&pageSize=20');
      if (!Array.isArray(data.data)) throw new Error('invalid directory');
      data2 = data.data;
      if (wanted === 2) show(2);
    } catch (_) {
      if (wanted === 2) {
        // Keep the original page visible and let the user retry the same link.
        active = 1;
        const message = document.createElement('p');
        message.textContent = 'تعذر تحميل الصفحة. يرجى المحاولة مرة أخرى.';
        grid.appendChild(message);
      }
    } finally { loading = false; grid.style.opacity = '1'; }
  }
  nav.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    const page = Number(new URL(link.href, location.href).searchParams.get('therapist_page') || 1);
    if (page !== 1 && page !== 2) return;
    event.preventDefault();
    history.pushState({}, '', href(page));
    change(page);
  });
  window.addEventListener('popstate', () => change(Number(new URL(location.href).searchParams.get('therapist_page')) === 2 ? 2 : 1));
  if (Number(new URL(location.href).searchParams.get('therapist_page')) === 2) change(2);
})();
</script>`;
  return document.replace('</body>', script + '</body>');
}
