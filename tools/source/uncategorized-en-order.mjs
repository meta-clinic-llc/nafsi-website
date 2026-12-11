const article=/^              <article className=\{"post-(\d+)\b[\s\S]*?^              <\/article>/gm;
function once(source,from,to){if(source.split(from).length!==2)throw Error('Changed uncategorized excerpt');return source.replace(from,to)}

export function uncategorizedOrder(source,order){
  const matches=[...source.matchAll(article)];
  const ids=matches.map(m=>m[1]);
  if(matches.length!==10||new Set(ids).size!==10)throw Error('Unexpected uncategorized card count');
  for(const sequence of [order.desktop,order.mobile]) if(sequence.length!==10||new Set(sequence).size!==10||sequence.some(id=>!ids.includes(id)))throw Error('Invalid uncategorized order');
  const map=new Map(matches.map(m=>[m[1],m[0]]));
  const variant873=once(map.get('873'),'A recent […]','A recent');
  const variant874=once(map.get('874'),'platform. Why"}','platform. Why […]"}');
  const cards=ids.map(id=>`                "${id}": (\n${map.get(id)}\n                )`).join(',\n');
  const variants=`                "873": (\n${variant873}\n                ),\n                "874": (\n${variant874}\n                )`;
  const replacement=`<UncategorizedResponsive mobile={mobile} cards={{\n${cards}\n              }} mobileVariants={{\n${variants}\n              }} />`;
  source=source.slice(0,matches[0].index)+replacement+source.slice(matches.at(-1).index+matches.at(-1)[0].length);
  source=once(source,'export default function ContentRc0db3a13()','export default function ContentRc0db3a13({ mobile })');
  return 'import UncategorizedResponsive from "../core/UncategorizedResponsive.jsx";\n'+source;
}
