// Saved articles retain their import paths. Public media URLs are served by Next from the local media archive.
export function mediaSrc(src) {
  return typeof src === 'string' ? src.replace(/^\/wp-content\/uploads\/(?=\d{4}\/\d{2}\/)/, '/media/uploads/') : src;
}

// Preserve the original width descriptors so the browser can select the
// existing AVIF or WebP rendition without a second lossy resize.
export function articleImageSources(data) {
  const sources = data.newsContent
    ? (data.newsContent.sources || []).map(source => source.attrs)
    : [
        { type: 'image/avif', srcset: data.imageSrcset, sizes: data.imageSizes },
        { type: 'image/webp', srcset: data.imageSrcset2, sizes: data.imageSizes2 },
      ];
  return sources.flatMap(({ type, srcset, sizes }) => {
    if (!srcset || !['image/avif', 'image/webp'].includes(type)) return [];
    const candidates = srcset.split(',').map(item => mediaSrc(item.trim()));
    if (!candidates.every(item => /^\/media\/uploads\/\d{4}\/\d{2}\/[^/\s]+\.(avif|webp) \d+w$/.test(item))) return [];
    return [{ type, srcSet: candidates.join(', '), sizes }];
  });
}
