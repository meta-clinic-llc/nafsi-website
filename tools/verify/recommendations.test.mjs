import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { normalizeRecommendations, recommendationTemplate } from '../source/recommendations.mjs';

test('all 22 pages preserve each original card and its order', async () => {
  const path = new URL('../../content/site/pages/', import.meta.url);
  const hashes = JSON.parse(await readFile(new URL('./recommendations-digests.json', import.meta.url)));
  const catalogue = JSON.parse(await readFile(new URL('../../content/site/recommendations.json', import.meta.url)));
  assert.equal(Object.keys(hashes).length, 22);
  assert.equal(Object.keys(catalogue).length, 22);
  const found = [];
  const referenced = new Set();
  for (const file of await readdir(path)) {
    const page = JSON.parse(await readFile(new URL(file,path)));
    if (!['SinglePost1802','SinglePost2384'].includes(page.template)) continue;
    found.push(file);
    assert.equal(page.data.cards, undefined);
    const records = page.data.recommendationIds.map(id => {
      assert.ok(catalogue[id], `Missing ${id}`);
      referenced.add(id);
      return catalogue[id];
    });
    assert.equal(createHash('sha256').update(JSON.stringify(records)).digest('hex'),hashes[file],file);
  }
  assert.deepEqual(found.sort(), Object.keys(hashes).sort());
  assert.deepEqual([...referenced].sort(), Object.keys(catalogue).sort());
});

test('rejects conflicting and malformed card snapshots', () => {
  const card = {card:'Card1027',postClass:'elementor e-loop-item-2 post-2',buttonHref:'/x',postTitleText:'A'};
  const page = c => ({template:'SinglePost1802',data:{cards:[c]}});
  assert.throws(() => normalizeRecommendations({a:page(card),b:page({...card,postTitleText:'B'})}),/Conflicting recommendation/);
  assert.throws(() => normalizeRecommendations({a:page({...card,postClass:'bad'})}),/Unexpected recommendation/);
  assert.throws(() => normalizeRecommendations({a:page({...card,card:'Card2362'})}),/Unexpected recommendation/);
});

test('template transform is precise and fails closed', () => {
  const input='import { Fragment } from "react";\nimport * as Cards from "./cards/index.js";\n{p.cards.map(({ card, ...c }, i) => { const Card = Cards[card]; return <Fragment key={i}><Card p={c} />{" "}</Fragment>; })}\nother';
  const output = recommendationTemplate(input);
  assert.equal(output,'import RecommendedCards from "../core/RecommendedCards.jsx";\n<RecommendedCards ids={p.recommendationIds} />\nother');
  assert.throws(() => recommendationTemplate(input.replace('import { Fragment } from "react";\n','')), /imports/);
  assert.throws(() => recommendationTemplate(input+'\n'+input), /template/);
});
