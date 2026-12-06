// Store shared legal labels as editable data without changing footer markup.
// Keep shared emergency content editable while preserving the generated markup.
import { readFileSync } from 'node:fs';
import copy from '../../content/shared/footer-copy.json' with { type: 'json' };
import emergencyBaseline from './emergency-baseline.json' with { type: 'json' };
import introBaseline from './footer-intro-baseline.json' with { type: 'json' };
import contactBaseline from './footer-contact-baseline.json' with { type: 'json' };

const component = readFileSync(new URL('../../components/core/EmergencyResources.jsx', import.meta.url), 'utf8');
const markup = component.match(/\/\* BEGIN EMERGENCY MARKUP \*\/\n([\s\S]*?)\n\/\* END EMERGENCY MARKUP \*\//)?.[1];
if (!markup) throw new Error('Missing emergency markup');
const introImport = 'import FooterIntro from "../core/FooterIntro.jsx";\n';
const emergencyImport = 'import EmergencyResources from "../core/EmergencyResources.jsx";\n';
const contactImport = 'import FooterContact from "../core/FooterContact.jsx";\n';

function emergencyMarkup(locale) {
  let result = markup;
  for (const [field, value] of Object.entries(emergencyBaseline[locale])) {
    const pattern = `{copy.${field}}`;
    if (result.split(pattern).length !== 2) throw new Error(`Unexpected emergency ${field}`);
    result = result.replace(pattern, `{${JSON.stringify(value)}}`);
  }
  if (/\{copy\./.test(result)) throw new Error('Unexpected emergency field');
  return result;
}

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
  const intro = introBaseline[locale];
  if (source.split(intro).length !== 2) throw new Error(`Unexpected ${name} footer intro`);
  source = source.replace(intro, `              <FooterIntro locale={"${locale}"} />\n`);
  const emergency = emergencyMarkup(locale);
  if (source.split(emergency).length !== 2) throw new Error(`Unexpected ${name} emergency markup`);
  source = source.replace(emergency, `            <EmergencyResources locale={"${locale}"} />`);
  if (source.split(contactBaseline[locale]).length !== 2) throw new Error(`Unexpected ${name} contact markup`);
  source = source.replace(contactBaseline[locale], `            <FooterContact locale={"${locale}"} />`);
  return introImport + emergencyImport + contactImport + 'import footerCopy from "../../content/shared/footer-copy.json";\n\n' + source;
}

export function restoreFooterCopy(name, source) {
  const locale = footerLocale(name);
  if (!source.startsWith(introImport)) throw new Error(`Missing intro import: ${name}`);
  source = source.slice(introImport.length);
  const introPattern = `              <FooterIntro locale={"${locale}"} />\n`;
  if (source.split(introPattern).length !== 2) throw new Error(`Unexpected normalized ${name} footer intro`);
  source = source.replace(introPattern, introBaseline[locale]);
  if (!source.startsWith(emergencyImport)) throw new Error(`Missing emergency import: ${name}`);
  source = source.slice(emergencyImport.length);
  const pattern = `            <EmergencyResources locale={"${locale}"} />`;
  if (source.split(pattern).length !== 2) throw new Error(`Unexpected normalized ${name} emergency markup`);
  source = source.replace(pattern, emergencyMarkup(locale));
  if (!source.startsWith(contactImport)) throw new Error(`Missing contact import: ${name}`);
  source = source.slice(contactImport.length);
  const contactPattern = `            <FooterContact locale={"${locale}"} />`;
  if (source.split(contactPattern).length !== 2) throw new Error(`Unexpected normalized ${name} footer contact`);
  source = source.replace(contactPattern, contactBaseline[locale]);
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
