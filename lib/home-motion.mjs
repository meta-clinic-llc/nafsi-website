export function careScrollScale(top, height, viewportHeight, locale = 'en') {
  if (viewportHeight <= 0 || height <= 0) return 1;
  const progress = Number((Math.max(0, Math.min(1, (viewportHeight - top) / (viewportHeight + height))) * 100).toFixed(2));
  const end = locale === 'ar' ? 50 : 100;
  const amount = Number((Math.min(1, progress / end) * 100).toFixed(2));
  return 1 + amount / 1000;
}

export function heroIsCovered(scrollY, viewportHeight) {
  return scrollY > viewportHeight * 1.5;
}

// Elementor's counters run on jQuery's default "swing" easing.
export function counterProgress(elapsed, duration = 2000) {
  if (duration <= 0) return 1;
  const time = Math.max(0, Math.min(1, elapsed / duration));
  return 0.5 - Math.cos(time * Math.PI) / 2;
}

// Wordmark beside the header logo: slides in on hover, slides back out on leave, and stays untouched before the first hover.
export function logoWordState(current, entering) {
  if (entering) return 'in';
  return current === 'in' ? 'out' : current;
}

// FLIP keyframes for an element that moved from one box to another (hover swaps in the hero button and the Arabic logo).
export function flipTransforms(first, last) {
  if (!first || !last) return null;
  const x = first.left - last.left;
  const y = first.top - last.top;
  if (!x && !y) return null;
  return [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'translate(0, 0)' }];
}
