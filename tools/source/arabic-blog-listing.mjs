export function arabicBlogListing(source, name) {
  if (name !== 'ContentP2391') return source;
  const first='                            <div data-elementor-type={"loop-item"}';
  const gridEnd='                          </div>\n';
  const start=source.indexOf(first);
  const endMarker=source.indexOf('\n'+gridEnd, start);
  const end=endMarker+1;
  if(start<0 || endMarker<0) throw new Error('Arabic blog listing markers not found');
  const cards=source.slice(start,end);
  if((cards.match(/<div data-elementor-type=\{"loop-item"\}/g)||[]).length!==9) throw new Error('Unexpected Arabic blog cards');
  const result=source.slice(0,start)+'                            <ArabicBlogCards />\n'+source.slice(end);
  return 'import ArabicBlogCards from "../core/ArabicBlogCards.jsx";\n'+result;
}
