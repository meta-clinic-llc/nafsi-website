// Repair execution ordering and an invalid multiline selector in captured scripts.
export function fixLegacyScripts(source, name) {
  if (name === 'Popup2188') {
    const handler = ' onclick=\\"setTimeout(function(){ if(typeof elementorProFrontend !== \'undefined\'){ elementorProFrontend.modules.popup.closePopup(); } }, 500);\\"';
    return source.replace(handler, '');
  }
  if (name === 'ProElementsHandlers') {
    const asset = /elements-handlers\.min\.js\?ver=[^"]+/g;
    if ([...source.matchAll(asset)].length !== 1) throw new Error('Expected one popup handler asset');
    return source.replace(asset, 'elements-handlers.min.js?ver=popup-focus-20261210');
  }
  if (name === 'WpHooks' || name === 'WpI18n') {
    const old = ' defer />';
    if (!source.includes(old)) throw new Error(`Expected deferred ${name} script`);
    return source.replace(old, ' />');
  }
  if (name !== 'BodyScriptV17') return source;
  const before = "'.wpml-ls,\\n                         .wpml-ls-item,\\n                         .elementor-widget-wpml-language-switcher,\\n                         .language-switcher,\\n                         .lang-switcher,\\n                         .trp-language-switcher,\\n                         .translatepress-language-switcher'";
  const after = "'.wpml-ls, .wpml-ls-item, .elementor-widget-wpml-language-switcher, .language-switcher, .lang-switcher, .trp-language-switcher, .translatepress-language-switcher'";
  if (!source.includes(before)) throw new Error('Expected captured language selector');
  return source.replace(before, after);
}
