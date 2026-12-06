import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pageModel, attr } from '../source/page-model.mjs';
import { toJSX } from '../source/jsx.mjs';
import { arabicAuthorSecondPage } from '../source/arabic-author-second-page.mjs';

function find(node, predicate) {
  if (predicate(node)) return node;
  for (const child of node.childNodes ?? []) { const match = find(child, predicate); if (match) return match; }
}

test('Arabic author page two preserves desktop and uses the latest observed mobile card', async () => {
  const index = JSON.parse(await readFile('source/wordpress/index.json', 'utf8'));
  const html = await readFile(`source/wordpress/${index['/ar/author/nareman/page/2/'].desktop.file}`, 'utf8');
  const content = find(pageModel(html).body, node => attr(node, 'id') === 'content');
  const source = `// /ar/author/nareman/page/2/\nexport default function ContentRe64d65c8() {\n  return (\n${toJSX(content, {indent: 2})}\n  );\n}\n`;
  const blog = await readFile('components/content/ContentR0ad78c94.jsx', 'utf8');
  const output = arabicAuthorSecondPage(source, blog);
  assert.equal(output, await readFile('components/content/ContentRe64d65c8.jsx', 'utf8'));
  assert.match(output, /\{mobile \? \(\s*<article className=\{"post-2367\b/);
  assert.match(output, /\) : \(\s*<article className=\{"post-2347\b/);
  assert.match(output, /Are-Online-Therapy-Sessions-Effective\.png/);
  assert.match(output, /What-to-do-when-Fomo-gets-real-UAE-experts-explain-how-feeling-left\.png/);
  // Normalized complete article node from the mobile WordPress author page,
  // captured 2026-12-06; this snapshot can change when WordPress is updated.
  const mobileCard = output.match(/^              <article className=\{"post-2367\b[\s\S]*?^              <\/article>/m)?.[0];
  assert.ok(mobileCard);
  assert.equal(createHash('sha256').update(mobileCard).digest('hex'), '2652d1986a9f9f9b5e51b723e7326f94958115f5c5c11031c778bd7151e99fc9');
  assert.throws(() => arabicAuthorSecondPage(source, blog.replaceAll('post-2367', 'post-9999')), /Unexpected/);
});
