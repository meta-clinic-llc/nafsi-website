// The captured Arabic homepage links its therapist cards to /المعالج/, but
// profiles in this site are served under /ar/المعالج/. Limit the repair to
// therapist cards on that page so other links retain the reference behaviour.
export function fixArabicHomeProfileLinks(source, name) {
  if (name !== 'ContentP1910') return source;
  const cardLink = /(<a href=\{"\/)المعالج\/\?id=([0-9a-f]{24})("\} className=\{"therapist-card-link"\}>)/g;
  const originalLinks = [...source.matchAll(cardLink)];
  const anyOriginal = [...source.matchAll(/<a href=\{"\/المعالج\/[^"}]*"\} className=\{"therapist-card-link"\}>/g)];
  const fixedLinks = [...source.matchAll(/<a href=\{"\/ar\/المعالج\/\?id=[0-9a-f]{24}"\} className=\{"therapist-card-link"\}>/g)];
  if (anyOriginal.length !== originalLinks.length || originalLinks.length + fixedLinks.length === 0) {
    throw new Error('Unexpected Arabic homepage therapist links');
  }
  return source.replace(cardLink, '$1ar/المعالج/?id=$2$3');
}
