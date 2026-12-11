import { homeHeadlines } from '../../content/home-headline.mjs';
const indent = '                    ';
function markup(data) {
  return `<h2 className={${JSON.stringify(data.className)}} id={${JSON.stringify(data.id)}}>\n${indent}  {${JSON.stringify(data.text)}}\n${indent}</h2>`;
}

export function convertHomeHeadline(source, locale) {
  const copy = homeHeadlines[locale];
  if (!copy) throw new Error(`Unsupported home headline locale: ${locale}`);
  const importLine='import HomeHeroHeadline from "../core/HomeHeroHeadline.mjs";\n';
  if (source.includes(importLine)) throw new Error('Homepage headline already transformed');
  if(locale === 'en') {
    const needle=markup(copy.desktop);
    if(source.split(needle).length !== 3 || JSON.stringify(copy.desktop)!==JSON.stringify(copy.mobile)) throw new Error('Changed English hero headline');
    let first=true;
    source=source.replaceAll(needle,()=>{if(first){first=false;return '<HomeHeroHeadline locale={"en"} />'}return '<HomeHeroHeadline locale={"en"} mobile />'});
  } else {
    for(const [mobile,data] of [[false,copy.desktop],[true,copy.mobile]]) {
      const needle=markup(data);
      if(source.split(needle).length!==2) throw new Error(`Changed Arabic hero headline ${mobile ? 'mobile' : 'desktop'}`);
      source=source.replace(needle,`<HomeHeroHeadline locale={"ar"}${mobile?' mobile':''} />`);
    }
  }
  const existing='import HomeHeroIntro from "../core/HomeHeroIntro.mjs";\n';
  if(source.split(existing).length===2) return source.replace(existing,existing+importLine);
  const comment=source.match(/^\/\/ [^\n]*\n/);
  if (!comment) throw new Error('Homepage source header missing');
  return source.replace(comment[0],comment[0]+importLine);
}

// Verification helper; restores the original source exactly.
export function restoreHomeHeadline(source, locale) {
  const copy = homeHeadlines[locale];
  if (!copy) throw new Error(`Unsupported home headline locale: ${locale}`);
  for(const [mobile,data] of [[false,copy.desktop],[true,copy.mobile]]) {
    const needle=`<HomeHeroHeadline locale={"${locale}"}${mobile?' mobile':''} />`;
    if(source.split(needle).length!==2) throw new Error('Unexpected converted headline');
    source=source.replace(needle,markup(data));
  }
  const importLine='import HomeHeroHeadline from "../core/HomeHeroHeadline.mjs";\n';
  if(source.split(importLine).length!==2) throw new Error('Headline import missing');
  return source.replace(importLine,'');
}
