import { siteSitemap } from '../../lib/site-sitemap.mjs';

export const dynamic = 'force-dynamic';
export async function GET() {
  return new Response(await siteSitemap(), { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'private, no-store' } });
}
