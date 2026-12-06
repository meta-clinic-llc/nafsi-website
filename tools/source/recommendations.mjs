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
  // Observed in the current WordPress desktop response on 2026-12-05.
  // This is a snapshot, not a claim about Elementor's tie-breaking rule.
  const ascs = normalized['P3190.json'];
  if (ascs) {
    const ids = ['3190', '876', '877', '878', '879', '881'].map(id => `Card1027:${id}`);
    for (const id of ids) {
      if (!catalogue[id]) throw new Error(`Missing observed recommendation ${id}`);
    }
    ascs.data.recommendationIds = ids;
    // Separately observed WordPress mobile response on 2026-12-06. This is
    // a fixed snapshot; the source may return a different order later.
    const mobileIds = ['3190', '881', '883', '885', '873', '874'].map(id => `Card1027:${id}`);
    for (const id of mobileIds) {
      if (!catalogue[id]) throw new Error(`Missing observed mobile recommendation ${id}`);
    }
    ascs.data.mobileRecommendationIds = mobileIds;
  }
  // Orders reconstructed from the LCS positions in the WordPress responses
  // observed 2026-12-06; fixed snapshots, not an ordering algorithm or CMS feed.
  const habits = normalized['P879.json'];
  if (habits) {
    const desktop = ['3190', '874', '875', '876', '877', '878'].map(id => `Card1027:${id}`);
    const mobile = ['3190', '876', '877', '878', '879', '881'].map(id => `Card1027:${id}`);
    for (const id of [...desktop, ...mobile]) {
      if (!catalogue[id]) throw new Error(`Missing observed habits recommendation ${id}`);
    }
    habits.data.recommendationIds = desktop;
    habits.data.mobileRecommendationIds = mobile;
  }
  // Arabic ASCS HTML responses observed on 2026-12-06; the mobile response
  // was an uncached MISS. These fixed snapshots do not establish the source's
  // ordering algorithm or guarantee that later requests return the same cards.
  const ascsArabic = normalized['P3195.json'];
  if (ascsArabic) {
    const desktop = ['3195', '2347', '2349', '2351', '2353', '2355'].map(id => `Card2362:${id}`);
    const mobile = ['3195', '2349', '2351', '2353', '2355', '2357'].map(id => `Card2362:${id}`);
    for (const id of [...desktop, ...mobile]) {
      if (!catalogue[id]) throw new Error(`Missing observed Arabic recommendation ${id}`);
    }
    ascsArabic.data.recommendationIds = desktop;
    ascsArabic.data.mobileRecommendationIds = mobile;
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
