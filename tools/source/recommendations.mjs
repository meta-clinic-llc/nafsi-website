import { readFileSync } from "node:fs";
const observedRecommendations = JSON.parse(readFileSync(new URL("../../content/article-recommendation-observations.json", import.meta.url), "utf8")).pages;

// Convert generated per-page recommended cards to a shared, ordered catalogue.
// Conflicting snapshots are rejected instead of silently choosing one.
export function normalizeRecommendations(pages) {
  const catalogue = {};
  const normalized = {};
  for (const [key, page] of Object.entries(pages).sort(([a], [b]) => a.localeCompare(b))) {
    const expectedCard = page.template === 'SinglePost1802' ? 'Card1027'
      : page.template === 'SinglePost2384' ? 'Card2362' : null;
    if (!expectedCard) continue;
    if (!Array.isArray(page.data?.cards)) throw new Error(`Missing recommended cards for ${key}`);
    const ids = page.data.cards.map(card => {
      const postId = typeof card.postClass === 'string' && card.postClass.match(/(?:^|\s)e-loop-item-(\d+)(?:\s|$)/)?.[1];
      if (card.card !== expectedCard || !postId || typeof card.buttonHref !== 'string') throw new Error(`Unexpected recommendation in ${key}`);
      const id = `${card.card}:${postId}`;
      if (catalogue[id] && JSON.stringify(catalogue[id]) !== JSON.stringify(card)) throw new Error(`Conflicting recommendation ${id}`);
      catalogue[id] = card;
      return id;
    });
    const copy = structuredClone(page);
    delete copy.data.cards;
    copy.data.recommendationIds = ids;
    normalized[key] = copy;
  }
  // Time-stamped observations, not a live source or a stable ordering rule.
  for (const [name, observation] of Object.entries(observedRecommendations)) {
    const page = normalized[`${name}.json`];
    if (!page) continue;
    const prefix = page.template === 'SinglePost1802' ? 'Card1027:' : 'Card2362:';
    for (const [device, ids] of [['desktop',observation.desktop],['mobile',observation.mobile]]) {
      if (!Array.isArray(ids) || ids.length !== 6 || new Set(ids).size !== 6) throw new Error(`Invalid observed ${device} recommendations for ${name}`);
      for (const id of ids) {
        if (!id.startsWith(prefix) || !catalogue[id]) throw new Error(`Missing observed recommendation ${id}`);
      }
    }
    page.data.recommendationIds = [...observation.desktop];
    page.data.mobileRecommendationIds = [...observation.mobile];
  }
  return { catalogue, pages: normalized };
}

export function recommendationTemplate(jsx) {
  const source = '{p.cards.map(({ card, ...c }, i) => { const Card = Cards[card]; return <Fragment key={i}><Card p={c} />{" "}</Fragment>; })}';
  if (jsx.split(source).length !== 2) throw new Error('Unexpected recommended card template');
  const fragmentImport = 'import { Fragment } from "react";\n';
  const cardsImport = 'import * as Cards from "./cards/index.js";';
  if (jsx.split(fragmentImport).length !== 2 || jsx.split(cardsImport).length !== 2) throw new Error('Unexpected recommended card imports');
  return jsx.replace(source, '<RecommendedCards ids={p.recommendationIds} />')
    .replace(fragmentImport, '')
    .replace(cardsImport, 'import RecommendedCards from "../core/RecommendedCards.jsx";');
}

// Article cards are subordinate to the current article's main title.
export function recommendationCardHeading(name, jsx) {
  if (!['Card1027', 'Card2362'].includes(name)) return jsx;
  const open = '<h1 className={"elementor-heading-title elementor-size-default"}>';
  if (jsx.split(open).length !== 2 || jsx.split('</h1>').length !== 2) throw new Error(`Unexpected recommendation heading in ${name}`);
  return jsx.replace(open, open.replace('<h1', '<h2')).replace('</h1>', '</h2>');
}
