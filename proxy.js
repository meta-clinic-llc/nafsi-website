import { NextResponse } from 'next/server';
import { resolve } from './lib/pages.mjs';
import { previewAccess } from './lib/preview-access.mjs';
import { publishedCmsPage } from './lib/cms-content.mjs';

export async function proxy(request) {
  const denied = previewAccess(request);
  if (denied) return denied;
  const url = new URL(request.url);
  let path;
  try { path = decodeURIComponent(url.pathname); } catch { return new NextResponse('Invalid URL', { status: 400 }); }
  if (path === '/ar/therapists' || path.startsWith('/ar/therapists/')) {
    url.pathname = path.replace('/ar/therapists', '/ar/المعالجون');
    return NextResponse.redirect(url, 301);
  }
  const found = resolve(url.pathname, url.searchParams);
  if (found.status === 410) return new NextResponse('This page has been removed.', { status: 410 });
  if (found.redirect) {
    url.pathname = found.redirect;
    if (found.dropId) url.searchParams.delete('id');
    return NextResponse.redirect(url, 301);
  }
  if (found.status === 200 && !path.endsWith('/')) {
    url.pathname = path + '/';
    return NextResponse.redirect(url, 301);
  }
  if (found.status === 404 && !path.endsWith('/') && !path.includes('.') && !/^\/(?:_next|api|admin|wp-admin|wp-content|vendor|native|media)(?:\/|$)/.test(path) && await publishedCmsPage(path + '/')) {
    url.pathname = path + '/';
    return NextResponse.redirect(url, 301);
  }
  return NextResponse.next();
}

export const config = { matcher: ['/:path*'] };
