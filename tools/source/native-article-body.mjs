import { readFileSync } from 'node:fs';

// Match the complete legacy fragment, not just boundary selectors: if the
// source changes, stop and review it instead of silently dropping content.
const baseline = readFileSync(new URL('./native-article-body-baseline.txt', import.meta.url), 'utf8');
const start = '          <div className={"elementor-element elementor-element-e4ee62f';
const end = '          <div className={"elementor-element elementor-element-5663224';

export function migrateNativeArticleBody(source, name) {
  if (name !== 'SinglePost1802') return source;
  const first = source.indexOf(start);
  const last = source.indexOf(end, first + 1);
  if (first < 0 || last < 0 || source.indexOf(start, first + 1) !== -1 || source.slice(first, last) !== baseline) {
    throw Error('Unexpected English article body; review the native component before generating');
  }
  return source.slice(0, first) + '          <NativeArticleBody article={p} />\n          {" "}\n' + source.slice(last);
}
