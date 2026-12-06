// This is a dated snapshot, not an automatic WordPress feed.
import { attr } from './page-model.mjs';

function find(node, predicate) {
  if (predicate(node)) return node;
  for (const child of node.childNodes ?? []) { const match = find(child, predicate); if (match) return match; }
}

export function replaceAuthorArchive(node, cards) {
  const main = find(node, n => attr(n, 'id') === 'main');
  const row = main && find(main, n => (attr(n, 'class') ?? '').split(/\s+/).includes('ast-row'));
  if (!row) throw Error('Author archive row missing');
  const slots = row.childNodes.filter(n => n.tagName === 'article');
  if (slots.length !== 10 || cards.length !== 10 || row.childNodes.some(n => n.tagName && n.tagName !== 'article')) throw Error('Unexpected author archive contents');
  const ids = cards.map(card => attr(card, 'id'));
  if (cards.some(card => card.tagName !== 'article') || ids.some(id => !/^post-\d+$/.test(id ?? '')) || new Set(ids).size !== 10) throw Error('Invalid author card list');
  let index = 0;
  row.childNodes = row.childNodes.map(n => n.tagName === 'article' ? structuredClone(cards[index++]) : n);
}
