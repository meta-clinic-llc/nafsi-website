import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {parseFragment} from 'parse5';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import ArabicProfileHeading from '../../components/therapists/ArabicProfileHeading.mjs';
import {arabicName, arabicRole, migrateArabicProfileHeadingTemplate} from '../source/profile-arabic-heading.mjs';

const normalize = n => n.nodeName === '#text' ? {text:n.value} : {tag:n.tagName, attrs:Object.fromEntries((n.attrs||[]).sort((a,b)=>a.name.localeCompare(b.name)).map(a=>[a.name,a.value])), children:(n.childNodes||[]).map(normalize)};
test('all Arabic profile names and roles preserve the source DOM', async () => {
  const expected = JSON.parse(await readFile('tools/verify/profile-arabic-heading-digests.json','utf8'));
  const routes = JSON.parse(await readFile('content/site/routes.json','utf8'));
  const found = {};
  for (const key of new Set(Object.values(routes))) {
    const page = JSON.parse(await readFile(`content/site/pages/${key}.json`,'utf8'));
    if (page.template !== 'WpPage2449') continue;
    for (const [field,type] of [['nameDesktop','h1'],['nameMobile','h2'],['roleDesktop','role'],['roleMobile','role']]) {
      const html = renderToStaticMarkup(createElement(ArabicProfileHeading, {value:page.data[field],type}));
      found[`${key}:${field}`] = createHash('sha256').update(JSON.stringify(normalize(parseFragment(html)))).digest('hex');
    }
  }
  assert.equal(Object.keys(found).length,104);
  assert.deepEqual(found,expected);
});
test('unexpected title markup fails closed', () => {
  assert.throws(()=>arabicName('<h1 class="elementor-heading-title elementor-size-default"><script>x</script></h1>','h1'));
  assert.throws(()=>arabicRole('<p><code onclick="x">x</code></p>'));
  assert.throws(()=>migrateArabicProfileHeadingTemplate('WpPage2449','<div/>'));
});
