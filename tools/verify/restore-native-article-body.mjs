import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { migrateNativeArticleBody } from '../source/native-article-body.mjs';

export function restoreNativeArticleBody(source, name) {
  if (name !== 'SinglePost1802') return source;
  const baseline = readFileSync(new URL('../source/native-article-body-baseline.txt', import.meta.url), 'utf8');
  const marker = '          <NativeArticleBody article={p} />\n          {" "}\n';
  const imported = 'import NativeArticleBody from "../core/NativeArticleBody.jsx";\n';
  const headingImport = 'import ArticleSectionHeading from "../core/ArticleSectionHeading.jsx";\n';
  for (const token of [marker, imported, headingImport]) assert.equal(source.split(token).length, 2);
  const restored = source.replace(marker, baseline);
  assert.equal(migrateNativeArticleBody(restored, name), source);
  return restored.replace(imported, 'import ArticleBlocks from "../core/ArticleBlocks.mjs";\n')
    .replace(headingImport, headingImport + 'import ArticleBackLink from "../core/ArticleBackLink.jsx";\n');
}
