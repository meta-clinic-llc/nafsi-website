// Refresh the saved sitemap whenever profile routes or canonicals change.
import { sitemapEntries } from '../../lib/site-sitemap.mjs';

console.log({ generatedAtRequestTime: '/sitemap.xml', entries: (await sitemapEntries()).length });
