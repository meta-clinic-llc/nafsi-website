import {parseFragment} from 'parse5';
import {toJSX} from './jsx.mjs';
import {migrateArticleListingIntro} from './article-listing-intro.mjs';

export function snapshotComponent(record) {
  if (!/^Content[A-Za-z0-9]+$/.test(record.component)) throw Error('Invalid snapshot component');
  const bodies = {};
  for (const device of ['desktop', 'mobile']) {
    const fragment = parseFragment(record[device]);
    const nodes = fragment.childNodes.filter(node => node.tagName);
    if (nodes.length !== 1 || !nodes[0].attrs.some(attribute => attribute.name === 'id' && attribute.value === 'content')) throw Error('Invalid snapshot content');
    const unsafe = node => node.tagName === 'script' || node.attrs?.some(attribute => /^on/i.test(attribute.name)) || node.childNodes?.some(unsafe);
    if (unsafe(nodes[0])) throw Error('Executable snapshot content');
    bodies[device] = toJSX(nodes[0], {indent: 2});
  }
  const source = bodies.desktop === bodies.mobile
    ? `export default function ${record.component}() {\n  return (\n${bodies.desktop}\n  );\n}\n`
    : `export default function ${record.component}({ mobile }) {\n  if (mobile) return (\n${bodies.mobile}\n  );\n  return (\n${bodies.desktop}\n  );\n}\n`;
  return migrateArticleListingIntro(source, record.component);
}
