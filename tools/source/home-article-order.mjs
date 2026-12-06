// Device-specific static orders observed on 6 December 2026; no runtime feed.
const savedImport = 'import homeArticleCardsContent from "../../content/site/home-article-cards.json";\n';
const liveImport = locale => `import liveHomeArticles from "../../content/home-article-live-${locale}.json";\n`;
const component = locale => locale === 'en' ? 'ContentP11' : locale === 'ar' ? 'ContentP1910' : (()=>{throw Error('Unsupported locale')})();
const signature = locale => `export default function ${component(locale)}()`;
const deviceSignature = locale => `export default function ${component(locale)}({ mobile })`;
const saved = (i,locale) => `<HomeArticleCard article={homeArticleCardsContent["${locale}"][${i}]} />`;
const live = i => `<HomeArticleCard article={liveHomeArticles[mobile ? "mobile" : "desktop"][${i}]} />`;
function once(text, from, to) {
  if (text.split(from).length !== 2) throw Error(`Changed homepage article marker: ${from}`);
  return text.replace(from,to);
}
export function convertHomeArticleOrder(source, locale) {
  source = once(source,savedImport,liveImport(locale));
  source = once(source,signature(locale),deviceSignature(locale));
  for(let i=0;i<6;i++) source=once(source,saved(i,locale),live(i));
  return source;
}
export function restoreHomeArticleOrder(source, locale) {
  source = once(source,liveImport(locale),savedImport);
  source = once(source,deviceSignature(locale),signature(locale));
  for(let i=0;i<6;i++) source=once(source,live(i),saved(i,locale));
  return source;
}
