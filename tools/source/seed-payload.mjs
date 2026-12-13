import { getCms } from '../../lib/cms-content.mjs';
import { sitemapEntries } from '../../lib/site-sitemap.mjs';
import { getNativePage, nativeArticle, nativeLegal } from '../../lib/native-content.mjs';
import { extractProfile, nativeMetadata } from '../../lib/native-profile.mjs';
import { blocksToLexical } from '../../cms/rich-text.mjs';
import { mkdir } from 'node:fs/promises';

if (!process.env.PAYLOAD_SECRET) throw new Error('Set PAYLOAD_SECRET before importing content.');
await mkdir('.cms', { recursive: true, mode: 0o700 });
process.env.NAFSI_CMS_ENABLED = 'false';
const cms = await getCms();
const result = { importedDrafts: 0, existingUntouched: 0, launchDrafts: 0, skippedStructuredPages: [] };

async function createDraft(data, launch = false) {
  const existing = await cms.find({ collection: 'pages', where: { route: { equals: data.route } }, limit: 1, overrideAccess: true, draft: true });
  if (existing.totalDocs) { result.existingUntouched++; return; }
  await cms.create({ collection: 'pages', overrideAccess: true, draft: true, data: { ...data, _status: 'draft' } });
  result[launch ? 'launchDrafts' : 'importedDrafts']++;
}

try {
  for (const entry of await sitemapEntries()) {
    const route = decodeURIComponent(new URL(entry.url).pathname);
    const page = await getNativePage(route);
    const metadata = nativeMetadata(page);
    const base = { route, locale: page.locale, title: metadata.title, description: metadata.description };
    if (page.profileId) {
      const profile = extractProfile(page);
      await createDraft({ ...base, kind: 'profile', heading: profile.name, biography: profile.about });
    } else if (page.data?.bodyBlocks || page.data?.newsContent) {
      const article = nativeArticle(page);
      await createDraft({ ...base, kind: article.isNews ? 'news' : 'article', heading: article.title, body: blocksToLexical(article.blocks) });
    } else if (['/privacy-policy/', '/terms-conditions/'].includes(route)) {
      const legal = nativeLegal(page);
      await createDraft({ ...base, kind: 'legal', heading: legal.heading, body: blocksToLexical(legal.blocks) });
    } else result.skippedStructuredPages.push(route);
  }
  for (const slug of ['online-therapy', 'online-psychiatrist', 'pricing', 'insurance', 'how-it-works', 'about', 'clinical-team', 'faq', 'contact', 'crisis-support', 'press', 'anxiety-therapy', 'depression-therapy', 'trauma-therapy', 'stress-burnout-therapy', 'adhd', 'therapy-cost-in-dubai']) {
    await createDraft({ route: '/' + slug + '/', locale: 'en', title: slug.replaceAll('-', ' '), kind: 'service' }, true);
  }
  console.log(JSON.stringify(result, null, 2));
} finally { await cms.destroy(); cms.db.client?.close(); }
await new Promise(resolve => process.stdout.write('', resolve));
process.exit(0);
