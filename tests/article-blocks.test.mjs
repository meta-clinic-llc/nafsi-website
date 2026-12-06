import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ArticleBlocks from '../components/core/ArticleBlocks.mjs';
import { validateArticleBlocks } from '../lib/article-block-schema.mjs';
import { articleBlocks } from '../tools/source/article-blocks.mjs';

const render = blocks => renderToStaticMarkup(createElement(ArticleBlocks, { blocks }));
const node = (tag, attrs = {}, children = []) => ({ tag, attrs, children });
const text = value => ({ text: value });

test('current imported article and news body blocks remain valid and render unchanged', () => {
  let count = 0;
  for (const file of readdirSync('content/site/pages')) {
    const page = JSON.parse(readFileSync(`content/site/pages/${file}`, 'utf8'));
    for (const blocks of [page.data?.bodyBlocks, page.data?.newsContent?.bodyBlocks]) {
      if (!blocks) continue;
      validateArticleBlocks(blocks);
      // Round-trip the rendered markup through the existing importer: this
      // catches dropped content or attributes in every existing body.
      const output = render(blocks).replaceAll('style="box-sizing:border-box;margin:0px;padding:0px"', 'style="box-sizing: border-box; margin: 0px; padding: 0px;"');
      assert.deepEqual(articleBlocks(output), blocks, file);
      count++;
    }
  }
  assert.ok(count > 0);
});

test('supports headings, safe links and local images without losing markup', () => {
  const html = '<h2 class="heading">A heading</h2><p>Read <a href="https://example.org/source" title="Source">the source</a>.</p><img src="/wp-content/uploads/photo.webp" alt="Description" width="640" height="480" loading="lazy" decoding="async">';
  const blocks = articleBlocks(html);
  assert.equal(render(blocks), html.replace('decoding="async">', 'decoding="async"/>'));
  assert.deepEqual(articleBlocks(render(blocks)), blocks);
  for (const href of ['/articles/', '#section', 'relative/path', 'mailto:support@example.org', 'tel:+97112345']) {
    assert.doesNotThrow(() => validateArticleBlocks([node('a', { href }, [text('link')])]));
  }
});

test('rejects unsafe URLs, executable attributes and malformed image content', () => {
  for (const href of ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'java\nscript:alert(1)', 'data:text/html,x', '//evil.example/x', '/\\evil.example/x', 'https://user:pass@example.org/']) {
    assert.throws(() => validateArticleBlocks([node('a', { href }, [text('link')])]), /Invalid article link/, href);
  }
  for (const src of ['https://evil.example/x.png', '//evil.example/x.png', 'data:image/png,x', '/wp-content/uploads/../private', '/wp-content/uploads/%2e%2e/private']) {
    assert.throws(() => validateArticleBlocks([node('img', { src, alt: '' })]), /Invalid article image/, src);
  }
  assert.throws(() => validateArticleBlocks([node('img', { src: '/vendor/p.png', alt: '', onerror: 'alert(1)' })]), /Invalid article attribute/);
  assert.throws(() => validateArticleBlocks([node('img', { src: '/vendor/p.png', alt: '' }, [text('x')])]), /Invalid article void element/);
  assert.throws(() => validateArticleBlocks([node('a', { href: '/ok', onclick: 'alert(1)' })]), /Invalid article attribute/);
  assert.throws(() => validateArticleBlocks([node('img', { src: '/vendor/p.png' })]), /Invalid article image/);
});
