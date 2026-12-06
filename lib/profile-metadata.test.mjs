import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { extractProfileMetadata } from '../tools/source/profile-metadata-data.mjs';
import { applyProfileMetadata } from './profile-metadata.mjs';

test('each known profile has unique, locally extracted title and description', async () => {
  const routes = JSON.parse(await readFile(new URL('../content/site/routes.json', import.meta.url)));
  const profiles = Object.entries(routes).filter(([route]) => route.includes('?id='));
  assert.equal(profiles.length, 50);
  const titles = new Set();
  for (const [route, key] of profiles) {
    const page = JSON.parse(await readFile(new URL(`../content/site/pages/${key}.json`, import.meta.url)));
    const expected = extractProfileMetadata(page);
    assert.ok(expected, route);
    assert.deepEqual(page.profileMetadata, expected, route);
    const facts = structuredClone(page.facts);
    const body = structuredClone(page.data);
    const canonical = page.head.find(item => item.attrs?.rel === 'canonical')?.attrs.href;
    const portrait = page.data.portraitDesktop.children.find(item => item.type === 'image');
    const original = Object.entries(JSON.parse(await readFile(new URL('../content/vendor.json', import.meta.url)))).filter(([, local]) => local === portrait.src).map(([url]) => url);
    assert.equal(original.length, 1, route);
    applyProfileMetadata(page);
    const title = `${expected.name} | Nafsi Health`;
    assert.ok(!titles.has(title), route);
    titles.add(title);
    assert.equal(page.head.find(item => item.tag === 'title').html, title, route);
    assert.equal(page.head.find(item => item.attrs?.name === 'description').attrs.content, `${expected.name} — ${expected.role} | Nafsi Health`, route);
    assert.equal(page.head.find(item => item.attrs?.property === 'og:title').attrs.content, title, route);
    assert.equal(page.head.find(item => item.attrs?.property === 'og:description').attrs.content, `${expected.name} — ${expected.role} | Nafsi Health`, route);
    assert.equal(page.head.find(item => item.attrs?.rel === 'canonical')?.attrs.href, canonical, route);
    const english = page.head.find(item => item.tag === 'link' && item.attrs?.rel === 'alternate' && item.attrs?.hreflang === 'en');
    const defaults = page.head.filter(item => item.tag === 'link' && item.attrs?.rel === 'alternate' && item.attrs?.hreflang === 'x-default');
    assert.equal(defaults.length, 1, route);
    assert.equal(defaults[0].attrs.href, english.attrs.href, route);
    assert.equal(new URL(defaults[0].attrs.href).origin, 'https://nafsihealth.com', route);
    assert.equal(new URL(defaults[0].attrs.href).searchParams.get('id'), new URL(route, 'https://nafsihealth.com').searchParams.get('id'), route);
    applyProfileMetadata(page);
    assert.equal(page.head.filter(item => item.attrs?.hreflang === 'x-default').length, 1, route);
    assert.equal(page.head.find(item => item.attrs?.property === 'og:image')?.attrs.content, original[0], route);
    assert.equal(page.head.find(item => item.attrs?.name === 'twitter:image')?.attrs.content, original[0], route);
    assert.equal(page.head.find(item => item.attrs?.property === 'og:image:alt')?.attrs.content, expected.name, route);
    assert.ok(!page.head.some(item => ['og:image:width', 'og:image:height', 'og:image:type', 'og:image:secure_url'].includes(item.attrs?.property)), route);
    assert.deepEqual(page.facts, facts, route);
    assert.deepEqual(page.data, body, route);
  }
});
test('default alternate is not manufactured from inconsistent profile URLs', async () => {
  const routes = JSON.parse(await readFile(new URL('../content/site/routes.json', import.meta.url)));
  const key = Object.entries(routes).find(([route]) => route.startsWith('/therapist-profile/?id='))[1];
  const page = JSON.parse(await readFile(new URL(`../content/site/pages/${key}.json`, import.meta.url)));
  const alternate = (p, lang) => p.head.find(item => item.tag === 'link' && item.attrs?.rel === 'alternate' && item.attrs?.hreflang === lang);
  for (const mutate of [
    p => { alternate(p, 'en').attrs.href = 'https://audit.nafsihealth.com/therapist-profile/?id=wrong'; },
    p => { alternate(p, 'ar').attrs.href = 'https://nafsihealth.com/ar/المعالج/?id=wrong'; },
    p => { p.head.find(item => item.attrs?.rel === 'canonical').attrs.href = alternate(p, 'ar').attrs.href; },
    p => { p.head.push(structuredClone(alternate(p, 'en'))); },
    p => { p.head = p.head.filter(item => item.attrs?.rel !== 'canonical'); },
  ]) {
    const candidate = structuredClone(page);
    mutate(candidate);
    applyProfileMetadata(candidate);
    assert.equal(candidate.head.some(item => item.attrs?.hreflang === 'x-default'), false);
  }
});
test('missing metadata, generic route, invalid route or unsupported template changes nothing', () => {
  const page = {template:'WpPage2449', locale:'ar', route:'/ar/المعالج/?id=1', data:{nameDesktop:{text:'اسم'}}, head:[]};
  assert.equal(extractProfileMetadata(page), null);
  assert.deepEqual(applyProfileMetadata(page).head, []);
  page.data.roleDesktop={text:'اختصاص'};
  page.route = '/ar/المعالج/';
  assert.equal(extractProfileMetadata(page), null);
  page.route = 'http://[bad';
  assert.equal(extractProfileMetadata(page), null);
  page.route = '/ar/المعالج/?id=1';
  page.template = 'Other';
  assert.equal(extractProfileMetadata(page), null);
});
test('English profile metadata is extracted from structured hero and legacy HTML consistently', () => {
  const common={template:'WpPage1437',locale:'en',route:'/therapist-profile/?id=1'};
  const name={tag:'h1',attributes:{},children:[{text:' Dr. Test '}]};
  const title={tag:'div',attributes:{},children:[{text:' Clinical Psychologist '}]};
  const structured={...common,data:{heroDesktop:[{name:'name',node:name},{name:'title',node:title}]}};
  const legacy={...common,data:{html_8ce21c8:'<h1> Dr. Test </h1><div data-id="6538bde"> Clinical Psychologist </div>'}};
  assert.deepEqual(extractProfileMetadata(structured),{name:'Dr. Test',role:'Clinical Psychologist'});
  assert.deepEqual(extractProfileMetadata(structured),extractProfileMetadata(legacy));
  structured.data.heroDesktop.pop(); assert.equal(extractProfileMetadata(structured),null);
});
