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
