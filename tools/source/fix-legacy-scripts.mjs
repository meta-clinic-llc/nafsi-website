// Repair execution ordering and an invalid multiline selector in captured scripts.
export function fixLegacyScripts(source, name) {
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
