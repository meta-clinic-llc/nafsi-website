/* Apply to archived profile documents only; API data is never inferred from snapshots. */
export function liveProfileRatings(document, profile, locale) {
  if (!/^[0-9a-f]{24}$/.test(profile?.id || '') || !['en', 'ar'].includes(locale)) {
    throw new Error('A validated profile id and locale are required');
  }
  // Archived metadata contains the same fabricated review count as the page.
  document = document.replace(/<meta\b(?=[^>]*\b(?:property|name)=["'](?:og:description|twitter:description|description)["'])(?=[^>]*291)[^>]*>/gi, '');
  document = document.replaceAll('Based on 291 reviews', '').replaceAll('بناءً على 291 تقييمًا', '');
  // Remove the archived numerical data from the HTML itself, not only from view.
  document = document
    .replace(/(<div\b[^>]*data-id=["'](?:64c7b47|5a32b51)["'][^>]*>[\s\S]*?<p\b[^>]*class=["'][^"']*elementor-icon-box-description[^"']*["'][^>]*>)[\s\S]*?(<\/p>)/gi, '$1$2')
    .replace(/(<div\b[^>]*data-id=["']6724cd2["'][^>]*>)[\s\S]*?(<\/div>)/gi, '$1$2')
    .replace(/(<div\b[^>]*data-id=["']abfb163["'][^>]*>[\s\S]*?<figure\b[^>]*>)[\s\S]*?(<\/figure>)/gi, '$1$2');
  const code = `
<style id="nafsi-live-reviews-style">
[data-id="6e63b01"]:not([data-nafsi-live-rating]),
[data-id="0e7f002"]:not([data-nafsi-live-rating]),
[data-id="64c7b47"]:not([data-nafsi-live-rating]),
[data-id="5a32b51"]:not([data-nafsi-live-rating]) { display: none !important; }
</style>
<script>
(function () {
  var id = ${JSON.stringify(profile.id)}, locale = ${JSON.stringify(locale)};
  async function findProfile() {
    // Limit requests and follow the API's own pagination, without assuming a fixed total.
    for (var page = 1; page <= 10; page++) {
      var data = await window.nafsiDirectoryRequest('/api/public/therapists?page=' + page + '&pageSize=20');
      if (!Array.isArray(data.data)) return null;
      var match = data.data.find(function (row) { return row && row.id === id; });
      if (match) return match;
      var total = Number(data.meta && data.meta.totalPages);
      if (!Number.isInteger(total) || page >= total) return null;
    }
    return null;
  }
  function showStatus(message) {
    var area = document.querySelector('[data-id="0e7f002"]');
    if (!area) return;
    var number = area.querySelector('[data-id="6724cd2"]');
    var description = area.querySelector('.elementor-image-box-description');
    var stars = area.querySelector('.elementor-image-box-img');
    if (!description || !stars) return;
    if (number) number.textContent = '';
    stars.textContent = '';
    description.textContent = message;
    area.setAttribute('data-nafsi-live-rating', '');
    var heading = document.querySelector('[data-id="6e63b01"]');
    if (heading) heading.setAttribute('data-nafsi-live-rating', '');
  }
  function unavailable() {
    showStatus(locale === 'ar' ? 'التقييمات غير متاحة مؤقتاً' : 'Reviews are temporarily unavailable');
  }
  async function update() {
    try {
      var row = await findProfile();
      if (!row || typeof row.reviewCount !== 'number' || !Number.isInteger(row.reviewCount) || row.reviewCount < 0) return unavailable();
      if (row.reviewCount === 0) {
        showStatus(locale === 'ar' ? 'لا توجد تقييمات بعد' : 'No reviews yet');
        return;
      }
      if (typeof row.averageRating !== 'number' || !Number.isFinite(row.averageRating) || row.averageRating <= 0 || row.averageRating > 5) return unavailable();
      var rating = row.averageRating.toFixed(1), count = row.reviewCount;
      document.querySelectorAll('[data-id="64c7b47"], [data-id="5a32b51"]').forEach(function (el) {
        var value = el.querySelector('.elementor-icon-box-description');
        if (value) { value.textContent = rating; el.setAttribute('data-nafsi-live-rating', ''); }
      });
      var area = document.querySelector('[data-id="0e7f002"]');
      if (!area) return;
      var number = area.querySelector('[data-id="6724cd2"]');
      if (number) number.textContent = String(count);
      var description = area.querySelector('.elementor-image-box-description');
      var stars = area.querySelector('.elementor-image-box-img');
      if (!description || !stars) return;
      description.textContent = locale === 'ar' ? 'بناءً على ' + count + ' تقييم' : 'Based on ' + count + (count === 1 ? ' review' : ' reviews');
      stars.textContent = '';
      var graphic = document.createElement('span');
      graphic.style.cssText = 'display:inline-block;position:relative;max-width:100%;line-height:0;vertical-align:middle;direction:ltr';
      var base = document.createElement('img');
      base.src = '/wp-content/uploads/2026/08/Frame-1410105927-1.svg';
      base.alt = '';
      base.width = 152;
      base.height = 24;
      base.style.cssText = 'display:block;max-width:100%;height:auto;filter:grayscale(1);opacity:.25';
      var filled = base.cloneNode();
      // The original SVG has five stars on a 32px pitch, each spanning
      // approximately x=2.58..21.42 within its 32px cell. Clip inside
      // the star rather than including the gaps in fractional ratings.
      var fullStars = Math.floor(row.averageRating);
      var fraction = row.averageRating - fullStars;
      var filledWidth = fraction > 0 ? fullStars * 32 + 2.58 + fraction * 18.84 : Math.min(fullStars * 32, 152);
      var unfilledPercent = Math.round((100 - filledWidth / 152 * 100) * 10000) / 10000;
      filled.style.cssText = 'position:absolute;inset:0;width:100%;height:auto;clip-path:inset(0 ' + unfilledPercent + '% 0 0)';
      graphic.append(base, filled);
      stars.appendChild(graphic);
      stars.setAttribute('role', 'img');
      stars.setAttribute('aria-label', locale === 'ar' ? 'التقييم ' + rating + ' من 5' : 'Rating ' + rating + ' out of 5');
      area.setAttribute('data-nafsi-live-rating', '');
      var heading = document.querySelector('[data-id="6e63b01"]');
      if (heading) heading.setAttribute('data-nafsi-live-rating', '');
    } catch (_) { unavailable(); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', update, {once:true});
  else update();
})();
</script>`;
  return document.replace('</head>', code + '\n</head>');
}

/* Update archived directory badges from the current API and remove their fallback rating. */
export function liveDirectoryRatings(document, slugs, locale = 'en') {
  const oldRating = 'let rating = t.averageRating ? Number(t.averageRating).toFixed(1) : "4.9";';
  const badge = /<div class="therapist-rating-badge">\s*<img ([^>]+)>\s*<span>\$\{rating\}\/5<\/span>\s*<\/div>/;
  let changed = false;
  document = document.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, script => {
    if (!script.includes(oldRating) || !badge.test(script)) return script;
    changed = true;
    return script.replace(oldRating, 'let rating = Number.isInteger(t.reviewCount) && t.reviewCount > 0 && typeof t.averageRating === "number" && Number.isFinite(t.averageRating) && t.averageRating > 0 && t.averageRating <= 5 ? t.averageRating.toFixed(1) : null;')
      .replace(badge, '${rating !== null ? `<div class="therapist-rating-badge nafsi-live-rating"><img $1><span>${rating}/5</span></div>` : ""}');
  });
  if (!changed && !/<div class="therapist-rating-badge">/.test(document)) return document;
  // The snapshot may contain outdated numbers even when hidden by CSS.
  document = document.replace(/(<div class="therapist-rating-badge">\s*<img [^>]+>\s*<span>)\s*\d(?:\.\d+)?\s*\/\s*5\s*(<\/span>)/gi, '$1$2');
  const slugById = JSON.stringify(slugs).replaceAll('<', '\\u003c');
  const code = `
<style>.therapist-rating-badge:not(.nafsi-live-rating) { display:none !important; }</style>
<script>
(function() {
  var slugs = ${slugById}, locale = ${JSON.stringify(locale)}, rows = new Map();
  function getId(link) {
    var path = new URL(link.href, location.href), id = path.searchParams.get('id');
    if (!id) {
      var parts=path.pathname.split('/').filter(Boolean), slug=parts[parts.length-1];
      id=Object.keys(slugs).find(function(key) { return slugs[key]===slug; });
    }
    return id;
  }
  function applyRatings() {
    Array.from(document.querySelectorAll('a.therapist-card-link')).forEach(function(link) {
      var id=getId(link);
      var row=rows.get(id), badge=link.querySelector('.therapist-rating-badge:not(.nafsi-live-rating)');
      if (!badge || !row || !Number.isInteger(row.reviewCount) || row.reviewCount<=0 || typeof row.averageRating!=='number' || !Number.isFinite(row.averageRating) || row.averageRating<=0 || row.averageRating>5) return;
      var value=badge.querySelector('span');
      if (value) { value.textContent=row.averageRating.toFixed(1)+'/5'; badge.classList.add('nafsi-live-rating'); }
    });
  }
  window.nafsiApplyDirectoryRatings = applyRatings;
  async function update() {
    try {
      var links = Array.from(document.querySelectorAll('a.therapist-card-link'));
      if (!links.length) return;
      var required=Array.from(new Set(links.map(getId).filter(Boolean)));
      if (!required.length) return;
      for (var page=1; page<=10; page++) {
        var payload=await window.nafsiDirectoryRequest('/api/public/therapists?page='+page+'&pageSize=20');
        if (!Array.isArray(payload.data)) throw new Error('Invalid directory response');
        payload.data.forEach(function(row) { if (row && typeof row.id === 'string') rows.set(row.id,row); });
        var total=Number(payload.meta && payload.meta.totalPages);
        if (!Number.isInteger(total) || total<1) throw new Error('Invalid directory pagination');
        if (page>=total || required.every(function(id) { return rows.has(id); })) break;
        if (page===10) throw new Error('Directory pagination limit reached');
      }
      applyRatings();
    } catch (_) {
      var results=document.getElementById('therapists-results') || document.querySelector('.nafsi-therapists-results-wrapper-ar');
      if (!results) return;
      var message=document.createElement('p');
      message.textContent=locale==='ar' ? 'التقييمات غير متاحة مؤقتاً' : 'Ratings are temporarily unavailable';
      message.setAttribute('role','status');
      results.insertAdjacentElement('beforebegin',message);
    }
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',update,{once:true}); else update();
})();
</script>`;
  return document.replace('</head>',code+'\n</head>');
}
