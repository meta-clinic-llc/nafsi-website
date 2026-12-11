// Three WordPress files are byte-identical. Reuse one URL on each homepage
// so a browser can fetch the original animated GIF only once.
import { readFileSync } from 'node:fs';

const prefix = '/wp-content/uploads/2026/08/09e70c0ddc0b45ef344c0c6a799a894e1a4ca1d3';
const canonical = `${prefix}-1.gif`;
const alternate = { 541: `${prefix}-1-1.gif`, 542: `${prefix}-1-2.gif` };
const element = /(<img\b[^>\n]*?src=\{new String\(")([^"\n]+)("\)\}[^>\n]*?className=\{"[^"\n]*\bwp-image-(541|542)\b[^"\n]*"\})/g;
const isHomepage = name => name === 'ContentP11' || name === 'ContentP1910';

export function verifyMoodGifAssets() {
  const get = path => readFileSync(new URL(`../../public${path}`, import.meta.url));
  const original = get(canonical);
  for (const path of Object.values(alternate)) {
    if (!original.equals(get(path))) throw new Error(`Homepage mood GIF is no longer identical: ${path}`);
  }
}

function transform(source, name, restore) {
  if (!isHomepage(name)) return source;
  const counts = { 541: 0, 542: 0 };
  const result = source.replace(element, (all, start, src, end, id) => {
    const expected = restore ? canonical : alternate[id];
    if (src !== expected) throw new Error(`Unexpected homepage mood GIF for wp-image-${id}`);
    counts[id]++;
    return start + (restore ? alternate[id] : canonical) + end;
  });
  for (const id of Object.keys(counts)) {
    if (counts[id] !== 2) throw new Error(`Unexpected homepage mood GIF count for wp-image-${id}: ${counts[id]}`);
  }
  return result;
}

export function deduplicateHomeMoodGifs(source, name) {
  if (isHomepage(name)) verifyMoodGifAssets();
  return transform(source, name, false);
}
export function restoreHomeMoodGifs(source, name) {
  return transform(source, name, true);
}
