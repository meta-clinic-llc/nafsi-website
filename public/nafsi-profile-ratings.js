(function () {
  'use strict';
  const locale = document.documentElement.lang.toLowerCase().startsWith('ar') ? 'ar' : 'en';
  const id = document.body?.getAttribute('data-nafsi-profile-id') || new URLSearchParams(window.location.search).get('id');

  function display(row) {
    const area = document.querySelector('[data-id="0e7f002"]');
    if (!area) return;
    const number = area.querySelector('[data-id="6724cd2"]');
    const description = area.querySelector('.elementor-image-box-description');
    const stars = area.querySelector('.elementor-image-box-img');
    if (!description || !stars) return;
    if (number) number.textContent = '';
    stars.replaceChildren();
    const count = row && row.reviewCount;
    const validCount = Number.isInteger(count) && count >= 0;
    const average = row && row.averageRating;
    const validAverage = typeof average === 'number' && Number.isFinite(average) && average > 0 && average <= 5;
    if (!validCount) {
      description.textContent = locale === 'ar' ? 'التقييمات غير متاحة مؤقتاً' : 'Reviews are temporarily unavailable';
    } else if (count === 0) {
      description.textContent = locale === 'ar' ? 'لا توجد تقييمات بعد' : 'No reviews yet';
    } else {
      if (number) number.textContent = String(count);
      description.textContent = locale === 'ar' ? 'بناءً على ' + count + ' تقييم' : 'Based on ' + count + (count === 1 ? ' review' : ' reviews');
      if (validAverage) {
        const rating = average.toFixed(1);
        document.querySelectorAll('[data-id="64c7b47"], [data-id="5a32b51"]').forEach(badge => {
          const value = badge.querySelector('.elementor-icon-box-description');
          if (value) { value.textContent = rating; badge.setAttribute('data-nafsi-rating', ''); }
        });
        const image = document.createElement('img');
        image.src = '/wp-content/uploads/2026/08/Frame-1410105927-1.svg';
        image.width = 152;
        image.height = 24;
        image.alt = locale === 'ar' ? 'التقييم ' + rating + ' من 5' : 'Rating ' + rating + ' out of 5';
        image.style.clipPath = 'inset(0 ' + ((5 - average) * 20) + '% 0 0)';
        stars.appendChild(image);
      }
    }
    area.setAttribute('data-nafsi-rating', '');
    const heading = document.querySelector('[data-id="6e63b01"]');
    if (heading) heading.setAttribute('data-nafsi-rating', '');
  }

  async function lookup() {
    if (!/^[0-9a-f]{24}$/.test(id || '')) return display(null);
    try {
      // Wait for each page before making the next request.
      for (let page = 1; page <= 25; page++) {
        // The server may queue for 15 s and then wait up to 8 s for upstream.
        const response = await fetch('/api/public/therapists?page=' + page + '&pageSize=20', { signal: AbortSignal.timeout(25000) });
        if (!response.ok) throw new Error('Directory unavailable');
        const payload = await response.json();
        if (!Array.isArray(payload.data)) throw new Error('Invalid directory data');
        const row = payload.data.find(item => item && item.id === id);
        if (row) return display(row);
        const total = payload.meta && payload.meta.totalPages;
        if (!Number.isInteger(total) || total < 1) throw new Error('Invalid directory pagination');
        if (page >= total) break;
      }
    } catch (_) { /* Keep unknown ratings hidden. */ }
    display(null);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', lookup, { once: true });
  else lookup();
})();
