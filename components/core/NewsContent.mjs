import { createElement as h, Fragment } from 'react';
import ArticleBlocks from './ArticleBlocks.mjs';
import { validateNewsContent } from '../../lib/news-media-schema.mjs';

// The public-facing layout is shared; editors can change the title, image and body independently.
const ids = { en: ['7bd886e','c44c252','53691cf','14089da'], ar: ['4a132ba','c68e0f0','4909298','025028f'] };
function props(attrs) {
  const result = {};
  for (const [name,value] of Object.entries(attrs)) result[{class:'className',srcset:'srcSet'}[name] || name] = value;
  return result;
}
function widget(id, type, cls, child) {
  return h('div', {className:`elementor-element elementor-element-${id} elementor-widget ${cls}`, 'data-id':id, 'data-element_type':'widget', 'data-e-type':'widget', 'data-widget_type':type}, child);
}
export default function NewsContent({ content, locale }) {
  validateNewsContent(content);
  if (!Object.hasOwn(ids, locale)) throw Error('Invalid news locale');
  const [scriptId,imageId,titleId,bodyId] = ids[locale];
  return [
    widget(scriptId,'html.default','elementor-widget-html',null),
    widget(imageId,'image.default','elementor-widget-image', h('picture',null,
      ...content.sources.map((source,i)=>h('source',{...props(source.attrs),key:i})), h('img',props(content.image.attrs)))),
    widget(titleId,'theme-post-title.default','elementor-widget-theme-post-title elementor-page-title elementor-widget-heading', h('h1',{className:'elementor-heading-title elementor-size-default'},content.title)),
    content.bodyBlocks === null ? null : widget(bodyId,'theme-post-content.default','elementor-widget-theme-post-content',h(ArticleBlocks,{blocks:content.bodyBlocks})),
  ].map((child,i)=>child && h(Fragment,{key:i},child));
}
