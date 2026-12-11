const sourceAttrs = new Set(['type','srcset','sizes']);
const imageAttrs = new Set(['decoding','loading','width','height','src','class','alt','srcset','sizes']);
function mediaAttrs(item,allowed) {
  if (!item || typeof item !== 'object' || Array.isArray(item) || Object.keys(item).join() !== 'attrs' || !item.attrs || typeof item.attrs !== 'object' || Array.isArray(item.attrs)) throw Error('Invalid news media');
  for (const [name,value] of Object.entries(item.attrs)) {
    if (!allowed.has(name) || typeof value !== 'string') throw Error('Invalid news media attribute');
    if (['src','srcset'].includes(name)) for(const entry of value.split(',')) if(!/^\/wp-content\/uploads\/[^\s,]+(?:\s+\d+w)?$/.test(entry.trim())) throw Error('Invalid news media path');
  }
}
export function validateNewsContent(content) {
  if (!content || typeof content !== 'object' || Array.isArray(content) || Object.keys(content).some(k=>!['title','sources','image','bodyBlocks'].includes(k)) || typeof content.title !== 'string' || !Array.isArray(content.sources) || content.sources.length !== 2 || !Object.hasOwn(content,'bodyBlocks')) throw Error('Invalid news content');
  for (const source of content.sources) { mediaAttrs(source,sourceAttrs); if(!['image/avif','image/webp'].includes(source.attrs.type)) throw Error('Invalid news source type'); }
  mediaAttrs(content.image,imageAttrs);
}
