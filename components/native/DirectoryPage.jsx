import Directory from './Directory.jsx';
import Shell from './Shell.jsx';
import Faq from './Faq.jsx';
import approved from '../../content/shared/page-seo.json';
import { getNativeDirectory } from '../../lib/native-therapist-data.mjs';
import { directoryQuery } from '../../lib/therapist-directory.mjs';
import { therapistDirectories } from '../../lib/therapist-urls.mjs';

export default async function DirectoryPage({ locale, searchParams }) {
  const { catalog } = await getNativeDirectory(locale);
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams || {})) for (const item of Array.isArray(value) ? value : [value]) params.append(key, item);
  const ar = locale === 'ar';
  const description = ar ? 'فريق متخصص في الصحة النفسية، يضم نخبة من المعالجين والأخصائيين والأطباء، لمساعدتك على تجاوز التحديات النفسية وتطوير آليات فعّالة للتعامل معها، بما يدعم صحتك النفسية ويساعدك على عيش حياة أكثر توازناً وسعادة.' : 'A hand-picked team of mental health therapists, professionals and doctors who are dedicated to helping you overcome your mental health challenges and develop effective coping mechanisms, ultimately leading to a healthier and happier life.';
  return <Shell locale={locale} alternate={therapistDirectories[ar ? 'en' : 'ar']}><main id="main"><Directory catalog={catalog} locale={locale} initialQuery={directoryQuery(params)} heading={approved[therapistDirectories[locale]].h1} description={description} /><Faq locale={locale} directory /></main></Shell>;
}
