// Store shared legal labels as editable data without changing footer markup.
// This transform deliberately leaves contact and emergency copy untouched.
import copy from '../../content/shared/footer-copy.json' with { type: 'json' };

export function footerLocale(name) {
  if (/^Footer317(?:V\d+)?$/.test(name)) return 'en';
  if (/^Footer2310(?:V\d+)?$/.test(name)) return 'ar';
  throw new Error(`Unknown footer ${name}`);
}

export function applyFooterCopy(name, source) {
  const locale = footerLocale(name);
  for (const [field, count] of [['copyright', 2], ['privacy', 1], ['terms', 1]]) {
    const pattern = `{${JSON.stringify(copy[locale][field])}}`;
    if (source.split(pattern).length - 1 !== count) throw new Error(`Unexpected ${name} ${field}`);
    source = source.split(pattern).join(`{footerCopy.${locale}.${field}}`);
  }
  return 'import footerCopy from "../../content/shared/footer-copy.json";\n\n' + source;
}

export function restoreFooterCopy(name, source) {
  const locale = footerLocale(name);
  const prefix = 'import footerCopy from "../../content/shared/footer-copy.json";\n\n';
  if (!source.startsWith(prefix)) throw new Error(`Missing footer import: ${name}`);
  source = source.slice(prefix.length);
  for (const [field, count] of [['copyright', 2], ['privacy', 1], ['terms', 1]]) {
    const pattern = `{footerCopy.${locale}.${field}}`;
    if (source.split(pattern).length - 1 !== count) throw new Error(`Unexpected normalized ${name} ${field}`);
    source = source.split(pattern).join(`{${JSON.stringify(copy[locale][field])}}`);
  }
  return source;
}
