// The saved Arabic profile template uses the English abbreviation "yrs" in
// both responsive variants. Translate only the known standalone value; leave
// all other content and the captured years untouched.
function arabicYears(value) {
  if (typeof value !== 'string') return value;
  const match = value.match(/^\s*(?:(\d+)\s+)?yrs\s*$/i);
  if (!match) return value;
  if (match[1] === undefined) return ''; // Generic profile has no year count.
  const count = Number(match[1]);
  if (!Number.isSafeInteger(count)) return value;
  if (count === 1) return 'سنة واحدة';
  if (count === 2) return 'سنتان';
  const lastTwo = count % 100;
  return `${match[1]} ${lastTwo >= 3 && lastTwo <= 10 ? 'سنوات' : 'سنة'}`;
}

export function localizeArabicProfileYears(page) {
  if (page.template !== 'WpPage2449' || page.locale !== 'ar' || !page.data) return page;
  const data = { ...page.data };
  for (const key of ['iconBoxText2', 'iconBoxText5']) data[key] = arabicYears(data[key]);
  return { ...page, data };
}
