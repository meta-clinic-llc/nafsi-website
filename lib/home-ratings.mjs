// UI sends only the IDs it displays. Directory reader performs the existing
// cached, process-local, serial upstream refresh. No stale ratings on failure.
const ID = /^[0-9a-f]{24}$/;
export function parseIds(value) {
  if (typeof value !== 'string' || !value) return null;
  const ids = value.split(',');
  if (ids.length > 32 || ids.some(id => !ID.test(id)) || new Set(ids).size !== ids.length) return null;
  return ids;
}
export async function lookupHomeRatings(ids, readPage) {
  if (!Array.isArray(ids) || !ids.length || ids.length > 32 || ids.some(id => !ID.test(id)) || new Set(ids).size !== ids.length) throw new TypeError('Invalid ids');
  const wanted = new Set(ids), found = new Map();
  let expectedPages, expectedTotal;
  for (let page = 1; page <= 25; page++) {
    const part = await readPage(page);
    if (!part?.ok || part.stale || !Array.isArray(part.data) || part.meta?.page !== page ||
        !Number.isInteger(part.meta?.totalPages) || part.meta.totalPages < 0 || part.meta.totalPages > 25 ||
        !Number.isInteger(part.meta?.total) || part.meta.total < 0) throw Error('Directory unavailable');
    if (page === 1) { expectedPages = part.meta.totalPages; expectedTotal = part.meta.total; }
    else if (expectedPages !== part.meta.totalPages || expectedTotal !== part.meta.total) throw Error('Directory changed');
    for (const row of part.data) {
      if (!wanted.has(row?.id)) continue;
      if (found.has(row.id)) throw Error('Duplicate therapist id');
      found.set(row.id, row);
    }
    if (page >= expectedPages) break;
  }
  return ids.flatMap(id => {
    const row = found.get(id);
    if (!Number.isInteger(row?.reviewCount) || row.reviewCount <= 0 ||
        typeof row.averageRating !== 'number' || !Number.isFinite(row.averageRating) || row.averageRating <= 0 || row.averageRating > 5) return [];
    return [{ id, reviewCount: row.reviewCount, averageRating: row.averageRating }];
  });
}
