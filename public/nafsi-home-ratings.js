(function () {
  'use strict';
  const root = document.querySelector('.nafsi-therapists-carousel-wrapper, .nafsi-therapists-carousel-wrapper-ar');
  if (!root) return;
  const selector = 'a.therapist-card-link';
  const idPattern = /^[0-9a-f]{24}$/;
  const ids = new Set();
  for (const card of root.querySelectorAll(selector)) {
    const id = card.getAttribute('data-nafsi-profile-id') || new URL(card.href, document.baseURI).searchParams.get('id');
    if (idPattern.test(id || '')) ids.add(id);
  }
  if (!ids.size || ids.size > 32) return;
  let scores = new Map();
  function update(card) {
    const id = card.getAttribute('data-nafsi-profile-id') || new URL(card.href, document.baseURI).searchParams.get('id');
    const badge = card.querySelector('.therapist-rating-badge');
    const label = badge?.querySelector('span');
    if (!badge || !label) return;
    const score = scores.get(id);
    if (!score) { badge.removeAttribute('data-nafsi-live-rating'); return; }
    const value = score.toFixed(1) + '/5';
    if (label.textContent !== value) label.textContent = value;
    badge.setAttribute('data-nafsi-live-rating', '');
  }
  // Swiper may clone cards after the response, so apply the same vetted score
  // to added card elements. Attribute/text mutations are not observed.
  new MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) {
      if (node.nodeType !== 1) continue;
      if (node.matches(selector)) update(node);
      node.querySelectorAll(selector).forEach(update);
    }
  }).observe(root, { childList: true, subtree: true });
  fetch('/api/public/home-ratings?ids=' + encodeURIComponent([...ids].join(',')), { signal: AbortSignal.timeout(25000) })
    .then(response => { if (!response.ok) throw Error('Unavailable'); return response.json(); })
    .then(payload => {
      if (!Array.isArray(payload.ratings)) return;
      scores = new Map(payload.ratings.filter(row => ids.has(row?.id) && Number.isInteger(row.reviewCount) && row.reviewCount > 0 && typeof row.averageRating === 'number' && Number.isFinite(row.averageRating) && row.averageRating > 0 && row.averageRating <= 5).map(row => [row.id, row.averageRating]));
      root.querySelectorAll(selector).forEach(update);
    }).catch(() => {});
})();
