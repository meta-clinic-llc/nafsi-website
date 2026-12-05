// Make share metadata specific without parsing HTML at request time.
// The data is taken from the visible heading and job title during generation.
export function applyProfileMetadata(page) {
  const name = page.profileMetadata?.name;
  const role = page.profileMetadata?.role;
  if (!['WpPage1437', 'WpPage2449'].includes(page.template) ||
      typeof name !== 'string' || !name.trim() || typeof role !== 'string' || !role.trim() || !Array.isArray(page.head)) return page;
  const titleText = `${name.trim()} | Nafsi Health`;
  const description = `${name.trim()} — ${role.trim()} | Nafsi Health`;
  const title = page.head.find(item => item.tag === 'title');
  if (title) title.html = titleText;
  const upsert = (attr, key, value) => {
    const matches = page.head.filter(item => item.tag === 'meta' && item.attrs?.[attr] === key);
    if (matches.length) for (const item of matches) item.attrs.content = value;
    else page.head.push({ tag: 'meta', attrs: { [attr]: key, content: value } });
  };
  upsert('name', 'description', description);
  upsert('property', 'og:title', titleText);
  upsert('property', 'og:description', description);
  upsert('name', 'twitter:title', titleText);
  upsert('name', 'twitter:description', description);
  return page;
}
