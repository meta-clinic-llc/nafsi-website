import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import Shell from './Shell.jsx';
import Hero, { HeroCounters } from './Hero.jsx';
import HowItWorks from './HowItWorks.jsx';
import Faq from './Faq.jsx';
import { nativePageSchema } from '../../lib/native-content.mjs';
import { getNativeDirectory } from '../../lib/native-therapist-data.mjs';
import { therapistHref, therapistDirectories } from '../../lib/therapist-urls.mjs';
import care from '../../content/site/home-care-copy.json';
import therapists from '../../content/site/home-therapists.json';
import business from '../../content/site/home-business.json';
import sections from '../../content/site/home-section-copy.json';
import articles from '../../content/native/home-articles.json';
import { text } from './home/HomeShared.jsx';
import HomeCare from './home/HomeCare.jsx';
import HomeTherapists from './home/HomeTherapists.jsx';
import HomeDownload from './home/HomeDownload.jsx';
import HomeBusiness from './home/HomeBusiness.jsx';
import HomeNews from './home/HomeNews.jsx';
import HomeArticles from './home/HomeArticles.jsx';

// Inline the two small PNGs once on the server. These decorative icons no
// longer need a separate request or a trip through the image optimizer.
const bookingIcons = {
  controls: 'data:image/png;base64,' + readFileSync(join(process.cwd(), 'public/wp-content/uploads/2026/08/Frame-1410106085.png'), 'base64'),
  streak: 'data:image/png;base64,' + readFileSync(join(process.cwd(), 'public/native/works-streak.png'), 'base64'),
};

function featuredTherapists(catalog, locale) {
  const rows = new Map(catalog.data.map(row => [row.id, row]));
  return therapists[locale].flatMap(saved => {
    const profileHref = therapistHref(saved.id, locale);
    if (!profileHref) return [];
    const row = rows.get(saved.id);
    const name = text(saved.name);
    const portrait = saved.portrait?.attrs?.src || saved.portrait?.src;
    if (row) return [{ ...row, profileHref, homeDisplayName: name, nativeImage: row.nativeImage || portrait }];
    // A missing API response should retain the original card, without a made-up rating.
    const title = text(saved.title);
    return [{
      id: saved.id, name, name_ar: name, title, title_ar: title, profileHref,
      yearsOfExperience: parseInt(text(saved.experience), 10),
      languages: text(saved.languages).split(/[,،]\s*/).filter(Boolean),
      nativeImage: portrait,
    }];
  });
}

export default async function Home({ page }) {
  const locale = page.locale;
  const ar = locale === 'ar';
  const { catalog } = await getNativeDirectory(locale);
  const section = sections[locale];
  const schema = { '@context': 'https://schema.org', '@graph': nativePageSchema(page) };
  return (
    <div className="nf-home">
      <Shell locale={locale} alternate={ar ? '/' : '/ar/'} hero>
        <main id="main">
          <Hero locale={locale} />
          <div className="nf-home-flow">
            <div className="nf-mobile-counters"><HeroCounters locale={locale} animate /></div>
            <HomeCare locale={locale} ar={ar} copy={care[locale]} />
            <HomeTherapists locale={locale} ar={ar} featured={featuredTherapists(catalog, locale)} directoryHref={therapistDirectories[locale]} />
            <HowItWorks locale={locale} icons={bookingIcons} />
            <HomeDownload ar={ar} />
            <HomeBusiness locale={locale} ar={ar} businessCopy={business[locale].widgets} />
            <HomeNews locale={locale} section={section} />
            <HomeArticles locale={locale} ar={ar} section={section} articles={articles[locale]} articleHref={ar ? '/ar/المدونات/' : '/articles/'} />
            <div id="faq"><Faq locale={locale} /></div>
          </div>
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replaceAll('<', '\\u003c') }} />
        </main>
      </Shell>
    </div>
  );
}
