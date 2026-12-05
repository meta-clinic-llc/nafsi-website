// Keep deliberate fixes intact when WordPress markup is regenerated.
function replaceExactlyOnce(jsx, oldValue, newValue, label) {
  if (jsx.split(oldValue).length !== 2) throw new Error(`Unexpected article template: ${label}`);
  return jsx.replace(oldValue, newValue);
}

export function migrateArticleTemplate(name, jsx) {
  if (!['SinglePost1802', 'SinglePost2384'].includes(name)) return jsx;
  jsx = replaceExactlyOnce(jsx, 'dangerouslySetInnerHTML={{ __html: p.body }} />',
    '><ArticleBlocks blocks={p.bodyBlocks} /></div>', `${name} body`);
  if (name === 'SinglePost1802') {
    jsx = replaceExactlyOnce(jsx,
      '<a className={"elementor-button elementor-button-link elementor-size-sm"} href={"/blogs/"}>',
      '<a className={"elementor-button elementor-button-link elementor-size-sm"} href={"/articles/"}>',
      `${name} back link`);
    const card = '<a className={"elementor-element elementor-element-04c8620 e-con-full buttons e-flex e-con e-child"} data-id={"04c8620"} data-element_type={"container"} data-e-type={"container"} data-settings={"{\\"background_background\\":\\"classic\\"}"} href={"#"}>';
    jsx = replaceExactlyOnce(jsx, card, card.replace('href={"#"}', 'href={"/articles/"}'), `${name} more link`);
  }
  return jsx;
}
