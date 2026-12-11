import { notFound } from 'next/navigation';
import { getNativePage } from '../../lib/native-content.mjs';
import Home from './Home.jsx';
import Article from './Article.jsx';
import Listing from './Listing.jsx';
import Legal from './Legal.jsx';
import listings from '../../content/native/listings.json';
import CmsPage from './CmsPage.jsx';

export default async function ContentPage({ path }) {
  const page = await getNativePage(path);
  if (!page) notFound();
  if (['/', '/ar/'].includes(page.route)) return <Home page={page} />;
  if (page.data?.bodyBlocks || page.data?.newsContent) return <Article page={page} />;
  if (listings[decodeURIComponent(page.route)]) return <Listing page={page} />;
  if (['/privacy-policy/', '/terms-conditions/'].includes(page.route)) return <Legal page={page} />;
  if (page.cms) return <CmsPage page={page} />;
  notFound();
}
