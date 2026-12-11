// The imported WordPress search script gives unrated therapists a fictitious
// 4.9. Fix its exact generated form while leaving all other chunks untouched.
const encode = text => JSON.stringify(text).slice(1, -1);
const oldRating = 'let rating = t.averageRating ? Number(t.averageRating).toFixed(1) : "4.9";';
const newRating = 'const rating = t.averageRating;\n                    const hasRating = Number.isInteger(t.reviewCount) && t.reviewCount > 0 && typeof rating === "number" && Number.isFinite(rating) && rating > 0 && rating <= 5;';
const oldBadge = `<div class="therapist-rating-badge">
                                <img src="/wp-content/uploads/2026/08/Vector-18.svg" alt="star" class="rating-icon">
                                <span>\${rating}/5</span>
                            </div>`;
const newBadge = `\${hasRating ? \`<div class="therapist-rating-badge">
                                <img src="/wp-content/uploads/2026/08/Vector-18.svg" alt="star" class="rating-icon">
                                <span>\${rating.toFixed(1)}/5</span>
                            </div>\` : ''}`;
export const SEARCH_RATING_REPLACEMENTS = [[encode(oldRating), encode(newRating)], [encode(oldBadge), encode(newBadge)]];

export function fixGeneratedSearchRatings(body) {
  const counts = SEARCH_RATING_REPLACEMENTS.map(([old]) => body.split(old).length - 1);
  if (counts.every(count => count === 0)) return body;
  // Fail closed if a later WordPress change makes the exact patch ambiguous.
  if (!counts.every(count => count === 1)) throw new Error("Unable to safely repair the generated therapist search rating");
  return SEARCH_RATING_REPLACEMENTS.reduce((text, [old, replacement]) => text.replace(old, replacement), body);
}
