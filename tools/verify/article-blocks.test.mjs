import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { parseFragment } from 'parse5';
import { articleBlocks } from '../source/article-blocks.mjs';
import ArticleBlocks from '../../components/core/ArticleBlocks.mjs';
import { styleObject } from '../../lib/html-attrs.mjs';

// The snapshot hashes are of the parsed original WordPress body, not React output.
function canonical(node) {
  if (node.nodeName === '#text') return { text: node.value };
  if (node.nodeName === '#comment') return null;
  const attrs = Object.fromEntries((node.attrs ?? []).map(a => [a.name, a.name === 'style' ? styleObject(a.value) : a.value]).sort(([a],[b]) => a.localeCompare(b)));
  const children = [];
  for (const n of node.childNodes ?? []) {
    const child = canonical(n);
    if (!child) continue;
    if (Object.hasOwn(child, 'text') && children.length && Object.hasOwn(children.at(-1), 'text')) children.at(-1).text += child.text;
    else children.push(child);
  }
  return node.tagName ? { tag: node.tagName, attrs, children } : children;
}

test('all 22 article bodies retain their saved DOM and text', async () => {
  const digests = JSON.parse(await readFile(new URL('./article-dom-digests.json', import.meta.url)));
  assert.equal(Object.keys(digests).length, 22);
  const files = await readdir(new URL('../../content/site/pages/', import.meta.url));
  const actual = [];
  for (const file of files) {
    const page = JSON.parse(await readFile(new URL(`../../content/site/pages/${file}`, import.meta.url)));
    if (!['SinglePost1802', 'SinglePost2384'].includes(page.template)) continue;
    actual.push(file);
    assert.equal(page.data.body, undefined);
    const html = renderToStaticMarkup(createElement(ArticleBlocks, { blocks: page.data.bodyBlocks }));
    const digest = createHash('sha256').update(JSON.stringify(canonical(parseFragment(html)))).digest('hex');
    assert.equal(digest, digests[file], `Article DOM changed: ${file}`);
  }
  assert.deepEqual(actual.sort(), Object.keys(digests).sort());
});

test('import refuses unsupported tags and attributes', () => {
  assert.throws(() => articleBlocks('<script>alert(1)</script>'), /Unsupported article node/);
  assert.throws(() => articleBlocks('<p onclick="alert(1)">x</p>'), /Unsupported article attribute/);
  assert.throws(() => articleBlocks('<span style="color:red">x</span>'), /Unsupported article span style/);
});

test('import retains formatted text, whitespace, list start and entities', () => {
  const markup = '<p class="wp-block-paragraph">a &amp; <strong>b</strong></p><ol start="2"><li>x<br>y</li></ol>';
  const actual = renderToStaticMarkup(createElement(ArticleBlocks, { blocks: articleBlocks(markup) }));
  assert.deepEqual(canonical(parseFragment(actual)), canonical(parseFragment(markup)));
});


test('render refuses unsafe or malformed stored data', () => {
  const render = blocks => renderToStaticMarkup(createElement(ArticleBlocks, { blocks }));
  assert.throws(() => render([{ tag: 'script', attrs: {}, children: [{ text: 'alert(1)' }] }]), /Invalid article element/);
  assert.throws(() => render([{ tag: 'p', attrs: { onclick: 'alert(1)' }, children: [] }]), /Invalid article attribute/);
  assert.throws(() => render([{ tag: 'span', attrs: { style: 'background:url(javascript:x)' }, children: [] }]), /Invalid article style/);
  assert.throws(() => render([{ text: 'x', tag: 'script' }]), /Invalid article text/);
  assert.throws(() => render([{ tag: 'br', attrs: {}, children: [{ text: 'x' }] }]), /Invalid article void element/);
});
