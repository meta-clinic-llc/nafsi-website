import approvedPageSeo from '../../content/shared/page-seo.json' with { type: 'json' };

export function seoHeadings(source, name) {
  if (['ContentP11', 'ContentP1910'].includes(name)) {
    source = source.replace(/<HomeHeroHeadline locale=\{"(en|ar)"\}( mobile)? \/>/g, (_, locale, mobile) => `<HomeHeroHeadline locale={"${locale}"}${mobile || ''} primary={${mobile ? 'mobile' : '!mobile'}} />`);
  }
  if (['ContentP1353', 'ContentP2144'].includes(name) && !source.includes('<h1 ')) {
    source = source.replace(/<h2( className=\{"elementor-heading-title elementor-size-default"\}>[\s\S]*?)<\/h2>/, '<h1$1</h1>');
  }
  if (['ContentP1353', 'ContentP2144'].includes(name)) {
    const heading = approvedPageSeo[name === 'ContentP2144' ? '/ar/المعالجون/' : '/therapists/'].h1;
    if ([...source.matchAll(/<h1 /g)].length !== 1) throw new Error(`Unexpected directory heading: ${name}`);
    source = source.replace(/(<h1 [^>]*>)([\s\S]*?)(<\/h1>)/, (_, opening, body, closing) => opening + body.replace(/\S[\s\S]*\S|\S/, `{${JSON.stringify(heading)}}`) + closing);
  }
  if (['Card961', 'Card2371'].includes(name)) source = source.replaceAll('<h1 ', '<h2 ').replaceAll('</h1>', '</h2>');
  if (['ContentP1813', 'ContentP2391'].includes(name)) {
    const heading = approvedPageSeo[name === 'ContentP2391' ? '/ar/المدونات/' : '/articles/'].cardHeading;
    source = source.replaceAll('<h1 ', `<${heading} `).replaceAll('</h1>', `</${heading}>`).replaceAll('<h2 ', `<${heading} `).replaceAll('</h2>', `</${heading}>`);
    source = source.replace(/<HomeArticleCard ([^\n]+) \/>/g, (match, props) => props.includes('headingTag=') ? match : `<HomeArticleCard ${props} headingTag={"${heading}"} />`);
  }
  if (['ContentP1863', 'ContentP1873'].includes(name)) {
    const heading = approvedPageSeo[name === 'ContentP1863' ? '/privacy-policy/' : '/terms-conditions/'].h1;
    const pattern = new RegExp(`<LegalWidget widget=\\{legal\\["${name}"\\]\\[0\\]\\}(?: primary)?(?: heading=\\{"[^"]*"\\})? />`);
    source = source.replace(pattern, `<LegalWidget widget={legal["${name}"][0]} primary heading={${JSON.stringify(heading)}} />`);
  }
  return source;
}
