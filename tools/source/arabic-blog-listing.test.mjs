import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { arabicBlogListing } from './arabic-blog-listing.mjs';

test('all article cards have valid local destinations in each captured arrangement', async () => {
  const data = JSON.parse(await readFile('content/arabic-blog-listing.json'));
  const catalogue = JSON.parse(await readFile('content/site/recommendations.json'));
  const routes = JSON.parse(await readFile('content/site/routes.json'));
  const expected={desktop:['3195','2355','2357','2359','2361','2365','2367','2347','2349'],mobile:['3195','2353','2355','2357','2359','2361','2365','2367','2347']};
  for (const size of ['desktop','mobile']) {
    const visible=data.cards.filter(x=>!x.visibility || x.visibility===size);
    assert.deepEqual(visible.map(x=>x.id),expected[size]);
    for(const {id} of visible) {
      const card=catalogue[`Card2362:${id}`];
      assert.ok(card?.postTitleText && card?.buttonHref?.startsWith('/'));
      assert.ok(Object.keys(routes).some(route=>decodeURI(route)===decodeURI(card.buttonHref)),`missing local destination for ${id}`);
    }
  }
});

test('listing migration refuses an unexpected source rather than deleting unrelated markup', () => {
  assert.throws(()=>arabicBlogListing('<div/>','ContentP2391'));
  assert.throws(()=>arabicBlogListing('                            <div data-elementor-type={"loop-item"}', 'ContentP2391'), /markers not found/);
  assert.equal(arabicBlogListing('<div/>','ContentP11'),'<div/>');
});
