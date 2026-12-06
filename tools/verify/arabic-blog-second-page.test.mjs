import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pageModel, attr } from '../source/page-model.mjs';
import { toJSX } from '../source/jsx.mjs';
import { arabicBlogSecondPage } from '../source/arabic-blog-second-page.mjs';

function find(node, predicate) {
  if (predicate(node)) return node;
  for (const child of node.childNodes ?? []) { const match = find(child, predicate); if (match) return match; }
}

test('Arabic blog second page uses the observed mobile and desktop cards', async () => {
  const index = JSON.parse(await readFile('source/wordpress/index.json', 'utf8'));
  const html = await readFile(`source/wordpress/${index['/ar/category/المدونات/page/2/'].desktop.file}`, 'utf8');
  const content = find(pageModel(html).body, node => attr(node, 'id') === 'content');
  const source = `// /ar/category/المدونات/page/2/\nexport default function ContentR0ad78c94() {\n  return (\n${toJSX(content, {indent: 2})}\n  );\n}\n`;
  const first = await readFile('components/content/ContentR26c1187f.jsx', 'utf8');
  const output = arabicBlogSecondPage(source, first);
  assert.equal(output, await readFile('components/content/ContentR0ad78c94.jsx', 'utf8'));
  assert.match(output, /\{mobile \? \(\s*<article className=\{"post-2367\b/);
  assert.match(output, /\) : \(\s*<article className=\{"post-2347\b/);
  assert.match(output, /Are-Online-Therapy-Sessions-Effective\.png/);
  assert.match(output, /What-to-do-when-Fomo-gets-real-UAE-experts-explain-how-feeling-left\.png/);
  assert.ok(output.includes('وفقًا لدراسة حديثة في الإمارات، […]'));
  assert.ok(output.includes('مع تطور […]'));
  assert.throws(() => arabicBlogSecondPage(source, first.replaceAll('post-2347', 'post-9999')), /Unexpected/);
});
