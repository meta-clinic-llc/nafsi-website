import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { normalizeRecommendations, recommendationTemplate, recommendationCardHeading } from '../source/recommendations.mjs';
const observations = JSON.parse(await readFile(new URL('../../content/article-recommendation-observations.json', import.meta.url))).pages;

test('all 22 pages preserve their captured card content and expected order', async () => {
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
    for (const [device, ids] of [['desktop', page.data.recommendationIds], ['mobile', page.data.mobileRecommendationIds]]) {
      assert.equal(ids.length, 6, file);
      const records = ids.map(id => {
        assert.ok(catalogue[id], `Missing ${id}`);
        referenced.add(id);
        return catalogue[id];
      });
      assert.equal(createHash('sha256').update(JSON.stringify(records)).digest('hex'), hashes[file][device], file + ' ' + device);
    }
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

test('recommendation titles are subordinate headings and regeneration preserves the change', async () => {
  const source = '<h1 className={"elementor-heading-title elementor-size-default"}>{String(p.postTitleText)}</h1>';
  const target = '<h2 className={"elementor-heading-title elementor-size-default"}>{String(p.postTitleText)}</h2>';
  for (const name of ['Card1027', 'Card2362']) {
    assert.equal(recommendationCardHeading(name, source), target);
    assert.throws(() => recommendationCardHeading(name, source + source), /Unexpected/);
    assert.throws(() => recommendationCardHeading(name, '<h1>bad</h1>'), /Unexpected/);
    const component = await readFile(new URL(`../../components/templates/cards/${name}.jsx`, import.meta.url), 'utf8');
    assert.equal((component.match(/<h2 className=\{"elementor-heading-title elementor-size-default"\}>/g) ?? []).length, 1);
    assert.equal((component.match(/<h1\b/g) ?? []).length, 0);
  }
  assert.equal(recommendationCardHeading('Other', source), source);
});


test('ASCS recommendations match the observed desktop order and local links', async () => {
  const page = JSON.parse(await readFile(new URL('../../content/site/pages/P3190.json', import.meta.url)));
  const catalogue = JSON.parse(await readFile(new URL('../../content/site/recommendations.json', import.meta.url)));
  const routes = JSON.parse(await readFile(new URL('../../content/site/routes.json', import.meta.url)));
  assert.deepEqual(page.data.recommendationIds, observations.P3190.desktop);
  for (const id of page.data.recommendationIds) {
    const card = catalogue[id];
    assert.ok(card.postTitleText && card.imageSrcset, `Missing card content for ${id}`);
    assert.ok(card.buttonHref.startsWith('/') && routes[card.buttonHref], `Missing local target for ${id}`);
  }
});

test('ASCS override requires every observed card to exist', () => {
  const card = {card:'Card1027',postClass:'elementor e-loop-item-3190 post-3190',buttonHref:'/x'};
  assert.throws(() => normalizeRecommendations({'P3190.json': {template:'SinglePost1802',data:{cards:[card]}}}), /Missing observed recommendation/);
});


test('ASCS mobile recommendations match the observed snapshot and resolve locally', async () => {
  const pagesDir = new URL('../../content/site/pages/', import.meta.url);
  const page = JSON.parse(await readFile(new URL('P3190.json', pagesDir)));
  const catalogue = JSON.parse(await readFile(new URL('../../content/site/recommendations.json', import.meta.url)));
  const routes = JSON.parse(await readFile(new URL('../../content/site/routes.json', import.meta.url)));
  assert.deepEqual(page.data.mobileRecommendationIds, observations.P3190.mobile);
  for (const id of page.data.mobileRecommendationIds) {
    const card = catalogue[id];
    assert.ok(card && card.postTitleText && card.imageSrcset, `Missing card ${id}`);
    assert.ok(routes[decodeURIComponent(card.buttonHref)], `Missing local route ${id}`);
  }
  for (const file of await readdir(pagesDir)) {
    if (observations[file.replace(/\.json$/, '')] || !file.endsWith('.json')) continue;
    const other = JSON.parse(await readFile(new URL(file,pagesDir)));
    assert.equal(other.data?.mobileRecommendationIds,undefined,`Unexpected mobile override in ${file}`);
  }
});


test('Arabic ASCS uses the observed desktop and uncached mobile recommendations with local links', async () => {
  const page = JSON.parse(await readFile(new URL('../../content/site/pages/P3195.json', import.meta.url)));
  const catalogue = JSON.parse(await readFile(new URL('../../content/site/recommendations.json', import.meta.url)));
  const routes = JSON.parse(await readFile(new URL('../../content/site/routes.json', import.meta.url)));
  assert.deepEqual(page.data.recommendationIds, observations.P3195.desktop);
  assert.deepEqual(page.data.mobileRecommendationIds, observations.P3195.mobile);
  for (const id of [...page.data.recommendationIds,...page.data.mobileRecommendationIds]) {
    const card = catalogue[id];
    assert.ok(card && card.postTitleText && card.imageSrcset, `Missing card ${id}`);
    assert.ok(routes[decodeURIComponent(card.buttonHref)], `Missing local route ${id}`);
  }
});

test('Arabic ASCS override requires its observed cards', () => {
  const card={card:'Card2362',postClass:'elementor e-loop-item-3195 post-3195',buttonHref:'/x'};
  assert.throws(() => normalizeRecommendations({'P3195.json':{template:'SinglePost2384',data:{cards:[card]}}}), /Missing observed recommendation/);
});


test('Daily habits article uses the separately observed desktop and mobile recommendation order', async () => {
  const page = JSON.parse(await readFile(new URL('../../content/site/pages/P879.json', import.meta.url)));
  const catalogue = JSON.parse(await readFile(new URL('../../content/site/recommendations.json', import.meta.url)));
  const routes = JSON.parse(await readFile(new URL('../../content/site/routes.json', import.meta.url)));
  const desktop = observations.P879.desktop;
  const mobile = observations.P879.mobile;
  assert.deepEqual(page.data.recommendationIds, desktop);
  assert.deepEqual(page.data.mobileRecommendationIds, mobile);
  for (const id of [...desktop, ...mobile]) {
    const card = catalogue[id];
    assert.ok(card && card.postTitleText && card.imageSrcset, `Missing card ${id}`);
    assert.ok(routes[decodeURIComponent(card.buttonHref)], `Missing local route ${id}`);
  }
  // Visible card fields from the two 2026-12-06 HTML responses. Image URLs
  // were not included in that observation and are not verified by this test.
  const observed = {
    '877': ['The Art of Saying “No” – Protect Your Mental Health', 'The Art of Saying "No" - Protect Your Mental Health', '/the-art-of-saying-no-protect-your-mental-health/'],
    '878': ['Nafsi & Desert Barbell Announce Wellness Partnership', 'Nafsi & Desert Barbell Announce Wellness Partnership', '/nafsi-desert-barbell-announce-wellness-partnership/'],
    '879': ['10 Daily Habits to Improve Your Mental Health', '10 Daily Habits to Improve Your Mental Health', '/10-daily-habits-to-improve-your-mental-health/'],
    '881': ['How to Choose the Right Therapist in Dubai / UAE?', 'How to Choose the Right Therapist in Dubai / UAE?', '/how-to-choose-the-right-therapist-in-dubai-uae/'],
  };
  for (const [id, [title, alt, href]] of Object.entries(observed)) {
    const card = catalogue[`Card1027:${id}`];
    assert.deepEqual([card.postTitleText,card.imageAlt,card.buttonHref], [title,alt,href]);
  }
  const all = [...new Set([...desktop, ...mobile])].map(id => catalogue[id]);
  const normalized = normalizeRecommendations({'P879.json': {template:'SinglePost1802',data:{cards:all}}});
  assert.deepEqual(normalized.pages['P879.json'].data.recommendationIds, desktop);
  assert.deepEqual(normalized.pages['P879.json'].data.mobileRecommendationIds, mobile);
});

test('Daily habits override fails if a captured recommendation is absent', () => {
  const card={card:'Card1027',postClass:'elementor e-loop-item-3190 post-3190',buttonHref:'/x'};
  assert.throws(() => normalizeRecommendations({'P879.json':{template:'SinglePost1802',data:{cards:[card]}}}), /Missing observed recommendation/);
});


test('all saved observations regenerate with catalogue and local targets', async () => {
  const catalogue = JSON.parse(await readFile(new URL('../../content/site/recommendations.json', import.meta.url)));
  const routes = JSON.parse(await readFile(new URL('../../content/site/routes.json', import.meta.url)));
  for (const [name, observation] of Object.entries(observations)) {
    const page = JSON.parse(await readFile(new URL(`../../content/site/pages/${name}.json`, import.meta.url)));
    assert.deepEqual(page.data.recommendationIds, observation.desktop);
    assert.deepEqual(page.data.mobileRecommendationIds, observation.mobile);
    const cards = [...new Set([...observation.desktop,...observation.mobile])].map(id => {
      const card = catalogue[id];
      assert.ok(card && card.postTitleText && card.imageSrcset, `Missing ${id}`);
      assert.ok(routes[decodeURIComponent(card.buttonHref)], `Missing local route ${id}`);
      return card;
    });
    const output = normalizeRecommendations({[`${name}.json`]:{template:page.template,data:{cards}}}).pages[`${name}.json`];
    assert.deepEqual(output.data.recommendationIds,observation.desktop);
    assert.deepEqual(output.data.mobileRecommendationIds,observation.mobile);
  }
});
