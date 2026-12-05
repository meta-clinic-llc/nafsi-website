// Convert the two news templates into editable image, title, and body fields.
// Unknown widgets or attributes fail generation instead of dropping content.
import { createHash } from 'node:crypto';
import { parseFragment, serialize } from 'parse5';
import { articleBlocks } from './article-blocks.mjs';

const expectedScript = 'b31991fca7f5867ee77f9193723ae26fe4b50cd4fc0b5a70ba0ab5393ae65f72';
const elements = node => node.childNodes.filter(n => n.nodeName !== '#text' || n.value.trim());
function attributes(node, allowed) {
  const result = {};
  for (const {name, value} of node.attrs) {
    if (!allowed.includes(name)) throw Error(`Unsupported news attribute ${node.tagName}.${name}`);
    result[name] = value;
  }
  return result;
}
const mediaAttributes = { source: ['type', 'srcset', 'sizes'], img: ['decoding', 'loading', 'width', 'height', 'src', 'class', 'alt', 'srcset', 'sizes'] };
function media(node) {
  if (!Object.hasOwn(mediaAttributes,node.tagName)) throw Error(`Unsupported news media ${node.tagName}`);
  const attrs = attributes(node, mediaAttributes[node.tagName]);
  if (node.tagName === 'source' && !['image/avif','image/webp'].includes(attrs.type)) throw Error('Unexpected source type');
  for (const name of ['src','srcset']) if (attrs[name]) {
    for (const item of attrs[name].split(',')) {
      if (!/^\/wp-content\/uploads\/[^\s,]+(?:\s+\d+w)?$/.test(item.trim())) throw Error('Unsupported news image path');
    }
  }
  if (elements(node).length) throw Error('Unexpected media content');
  return { attrs };
}
export function newsContent(html, locale) {
  const ids = locale === 'ar' ? ['4a132ba','c68e0f0','4909298','025028f'] : ['7bd886e','c44c252','53691cf','14089da'];
  const widgets = elements(parseFragment(html));
  const types = ['html.default','image.default','theme-post-title.default','theme-post-content.default'];
  const classes = ['elementor-widget-html','elementor-widget-image','elementor-widget-theme-post-title elementor-page-title elementor-widget-heading','elementor-widget-theme-post-content'];
  if (![3,4].includes(widgets.length)) throw Error('Unexpected news widget count');
  for (const [i,w] of widgets.entries()) {
    const a = attributes(w,['class','data-id','data-element_type','data-e-type','data-widget_type']);
    if(w.tagName !== 'div' || a['data-id'] !== ids[i] || a['data-widget_type'] !== types[i] || a['data-element_type'] !== 'widget' || a['data-e-type'] !== 'widget' || a.class !== `elementor-element elementor-element-${ids[i]} elementor-widget ${classes[i]}`) throw Error('Unexpected news widget');
  }
  const script = elements(widgets[0]);
  if(script.length !== 1 || script[0].tagName !== 'script' || createHash('sha256').update(script[0].childNodes[0]?.value || '').digest('hex') !== expectedScript) throw Error('Unexpected news share script');
  const picture = elements(widgets[1]);
  if(picture.length !== 1 || picture[0].tagName !== 'picture' || picture[0].attrs.length) throw Error('Unexpected news picture');
  const images = elements(picture[0]);
  if(images.length !== 3 || images[0].tagName !== 'source' || images[1].tagName !== 'source' || images[2].tagName !== 'img') throw Error('Unexpected news image sources');
  const heading = elements(widgets[2]);
  if(heading.length !== 1 || heading[0].tagName !== 'h1' || heading[0].attrs.length !== 1 || heading[0].attrs[0].name !== 'class' || heading[0].attrs[0].value !== 'elementor-heading-title elementor-size-default' || heading[0].childNodes.length !== 1 || heading[0].childNodes[0].nodeName !== '#text') throw Error('Unexpected news heading');
  return { title: heading[0].childNodes[0].value, sources: images.slice(0,2).map(media), image: media(images[2]), bodyBlocks: widgets[3] ? articleBlocks(serialize(widgets[3])) : null };
}
