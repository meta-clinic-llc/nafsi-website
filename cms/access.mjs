import { lexicalToBlocks } from './rich-text.mjs';
import { profileForPath } from '../lib/therapist-urls.mjs';

export const hasRole = (user, roles) => user?.collection === 'users' && roles.some(role => user.roles?.includes(role));
export const administrator = ({ req }) => hasRole(req.user, ['admin']);
export const editor = ({ req }) => hasRole(req.user, ['admin', 'editor', 'clinical-reviewer']);
export const publishedOrEditor = ({ req }) => editor({ req }) || { _status: { equals: 'published' } };

export function validateRoute(value) {
  return typeof value === 'string' && /^\/(?:[^?#\\\s]+\/)?$/.test(value) && !value.includes('//') && !/(?:^|\/)\.{1,2}(?:\/|$)/.test(value) && !/^\/(?:api|admin|_next|wp-admin|wp-content|vendor|native|media|sample-page|meta-pixel-test|therapist-profile)(?:\/|$)/.test(value) && !/\.[a-z0-9]+\/$/i.test(value) && !value.includes('%') || 'Use a decoded public path with a trailing slash, without query parameters.';
}

export function reviewPublication({ data, originalDoc, req }) {
  if (originalDoc?.route && ['route', 'locale', 'kind'].some(field => data[field] !== undefined && data[field] !== originalDoc[field])) throw new Error('Page identity is stable. Create a new page and an approved redirect instead.');
  const status = data._status ?? originalDoc?._status;
  const content = { ...originalDoc, ...data };
  if (content.route && content.locale && content.route.startsWith('/ar/') !== (content.locale === 'ar')) throw new Error('The page language must match its URL.');
  if (content.route && ['/', '/ar/', '/therapists/', '/ar/المعالجون/'].includes(content.route)) throw new Error('This structured homepage or directory is not editable in the article editor.');
  if (content.route && /^\/(?:therapists|ar\/المعالجون)\//.test(content.route) && (content.kind !== 'profile' || !profileForPath(content.route))) throw new Error('This route is reserved for registered therapist profiles.');
  if (status !== 'published') return { ...data, reviewerName: null, reviewedAt: null };
  const clinical = ['article', 'profile', 'service'].includes(content.kind);
  if (!hasRole(req.user, clinical ? ['clinical-reviewer'] : ['admin', 'clinical-reviewer'])) throw new Error(clinical ? 'A clinical reviewer must approve this publication.' : 'A reviewer or administrator must approve this publication.');
  if (!req.user.name?.trim()) throw new Error('The approving reviewer needs their real display name.');
  if (!content.title?.trim() || !content.description?.trim() || !content.heading?.trim()) throw new Error('Title, description and H1 are required before publication.');
  if (content.kind === 'profile' ? !content.biography?.trim() : !content.body?.root?.children?.length) throw new Error('Page content is required before publication.');
  if (content.kind === 'article' && (!content.authorName?.trim() || !content.sources?.length)) throw new Error('Articles require a real author and supporting sources before publication.');
  if (content.kind !== 'profile') lexicalToBlocks(content.body);
  return { ...data, reviewerName: req.user.name.trim(), reviewedAt: new Date().toISOString() };
}
