// Saved articles retain their import paths. Public media URLs are served by Next from the local media archive.
export function mediaSrc(src) {
  return typeof src === 'string' ? src.replace(/^\/wp-content\/uploads\/(?=\d{4}\/\d{2}\/)/, '/media/uploads/') : src;
}
