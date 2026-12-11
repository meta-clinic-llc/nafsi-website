import { newsShareScript } from "./news-share-script.mjs";

// Keep deliberate fixes intact when WordPress markup is regenerated.
function replaceExactlyOnce(jsx, oldValue, newValue, label) {
  if (jsx.split(oldValue).length !== 2) throw new Error(`Unexpected article template: ${label}`);
  return jsx.replace(oldValue, newValue);
}

export function migrateArticleTemplate(name, jsx) {
  if (['SinglePost3164', 'SinglePost3172'].includes(name)) {
    const root = '<div id={"content"} className={"site-content"}>';
    const field = name === 'SinglePost3164' ? 'html_71b79ea' : 'html_1d588dc';
    const locale = name === 'SinglePost3164' ? 'en' : 'ar';
    jsx = replaceExactlyOnce(jsx, `dangerouslySetInnerHTML={{ __html: p.${field} }} />`, `><NewsContent content={p.newsContent} locale={${JSON.stringify(locale)}} /></div>`, `${name} news content`);
    return replaceExactlyOnce(jsx, root,
      `${root}\n      <script dangerouslySetInnerHTML={{ __html: ${JSON.stringify(newsShareScript)} }} />`,
      `${name} share script`);
  }
  if (!['SinglePost1802', 'SinglePost2384'].includes(name)) return jsx;
  jsx = replaceExactlyOnce(jsx, 'dangerouslySetInnerHTML={{ __html: p.body }} />',
    '><ArticleBlocks blocks={p.bodyBlocks} /></div>', `${name} body`);
  if (name === 'SinglePost1802') {
    jsx = replaceExactlyOnce(jsx,
      '<a className={"elementor-button elementor-button-link elementor-size-sm"} href={"/blogs/"}>',
      '<a className={"elementor-button elementor-button-link elementor-size-sm"} href={"/articles/"}>',
      `${name} back link`);
  }
  {
    const card = '<a className={"elementor-element elementor-element-04c8620 e-con-full buttons e-flex e-con e-child"} data-id={"04c8620"} data-element_type={"container"} data-e-type={"container"} data-settings={"{\\"background_background\\":\\"classic\\"}"} href={"#"}>';
    jsx = replaceExactlyOnce(jsx, card, card.replace('href={"#"}', name === 'SinglePost1802' ? 'href={"/articles/"}' : 'href={"/ar/%D8%A7%D9%84%D9%85%D8%AF%D9%88%D9%86%D8%A7%D8%AA/"}'), `${name} more link`);
  }
  return jsx;
}
