// Isolated proposal: label the existing visual-only header links without CSS changes.
export function labelHeaderLinks(name, source) {
  if (!/^Header(?:51|1790(?:V\d+)?|2202|2397(?:V\d+)?)$/.test(name)) return source;
  const ar = /^Header(?:2202|2397)/.test(name);
  return source.replace(/<a className=\{"elementor-icon"\} href=\{([^}]+)\}>/g, (tag, expression) => {
    if (expression.includes('elementor-action%3Aaction%3Dpopup'))
      return tag.replace(' href=', ` aria-label={${JSON.stringify(ar ? 'فتح القائمة' : 'Open menu')}} href=`);
    if (expression === '"/"' || expression.startsWith('"/ar/') || (name === 'Header2202' && expression === 'String(p.path)'))
      return tag.replace(' href=', ` aria-label={${JSON.stringify(ar ? 'نفسي هيلث، الصفحة الرئيسية' : 'Nafsi Health, home')}} href=`);
    return tag;
  });
}
