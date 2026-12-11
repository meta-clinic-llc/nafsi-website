// Keep the independently maintained React hero intro when regenerating the
// surrounding WordPress-derived homepage. Refuse to hide changed source copy.
export function convertHomeHero(source, locale) {
  const copy = locale === 'en'
    ? ['Available anywhere.', 'Your trusted mental health platform.']
    : locale === 'ar'
      ? ['متاح في أي مكان.', 'منصتك الموثوقة لدعم الصحة النفسية.']
      : null;
  if (!copy) throw new Error(`Unsupported homepage locale: ${locale}`);
  for (const [iconId, textId, nextId, mobile] of [
    ['e87462a', 'b0c3a7a', 'a32c1a8', false],
    ['0d6833b', '3b8e82d', 'ca7172d', true],
  ]) {
    const marker = `                  <div className={"elementor-element elementor-element-${iconId} `;
    const endMarker = `                  <div className={"elementor-element elementor-element-${nextId} `;
    const start = source.indexOf(marker);
    const end = source.indexOf(endMarker, start);
    if (start < 0 || end < 0 || source.indexOf(marker, start + marker.length) !== -1) throw new Error(`Unexpected homepage intro ${iconId}`);
    const section = source.slice(start, end);
    if (!section.includes(`elementor-element-${textId} `) || !copy.every(text => section.includes(text))) throw new Error(`Changed homepage intro ${iconId}`);
    source = source.slice(0, start) + `                  <HomeHeroIntro locale={"${locale}"}${mobile ? ' mobile' : ''} />\n                  {" "}\n` + source.slice(end);
  }
  return source.replace(/^(\/\/ [^\n]*\n)/, '$1import HomeHeroIntro from "../core/HomeHeroIntro.mjs";\n');
}
