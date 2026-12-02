import { DatabaseSync } from 'node:sqlite';

const LANGUAGES = new Set(['en', 'ar']);
const TYPES = new Set(['article', 'service', 'page']);
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ACTOR = /^[A-Za-z0-9][A-Za-z0-9._:@-]{0,127}$/;

export class CmsError extends Error {
  constructor(code, message) { super(message); this.name = 'CmsError'; this.code = code; }
}
const fail = (code, message) => { throw new CmsError(code, message); };
function actor(value) {
  if (typeof value !== 'string' || !ACTOR.test(value)) fail('INVALID', 'Invalid actor identifier');
  return value;
}
function slugValue(value) {
  if (typeof value !== 'string' || value.length > 150 || !SLUG.test(value)) fail('INVALID', 'Invalid slug');
  return value;
}
function localeValue(value) {
  if (!LANGUAGES.has(value)) fail('INVALID', 'Invalid locale');
  return value;
}
function exactKeys(obj, required, optional = []) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj) || Object.getPrototypeOf(obj) !== Object.prototype ||
      required.some(k => !Object.hasOwn(obj, k)) || Object.keys(obj).some(k => !required.includes(k) && !optional.includes(k))) {
    fail('INVALID', 'Unexpected or missing field');
  }
}
function text(value, max, name, empty = false) {
  if (typeof value !== 'string' || value.length > max || (!empty && !value.trim()) || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(value)) fail('INVALID', `Invalid ${name}`);
  return value;
}
function safeLocalPath(value, name) {
  text(value, 2048, name);
  if (!value.startsWith('/') || value.startsWith('//') || /[\\\u0000-\u0020\u007f]/u.test(value) || /%(?:2f|5c|2e|0[0-9a-f]|1[0-9a-f]|20|7f)/i.test(value) || /%(?![0-9a-f]{2})/i.test(value) || /(?:^|\/)\.{1,2}(?:\/|$|[?#])/u.test(value)) fail('INVALID', `Invalid ${name}`);
  let parsed;
  try { parsed = new URL(value, 'https://local.invalid'); } catch { fail('INVALID', `Invalid ${name}`); }
  if (parsed.origin !== 'https://local.invalid') fail('INVALID', `Invalid ${name}`);
  return value;
}
function safeLink(value) {
  text(value, 2048, 'link');
  if (/[\\\u0000-\u0020\u007f]/u.test(value)) fail('INVALID', 'Invalid link');
  if (value.startsWith('/')) return safeLocalPath(value, 'link');
  let parsed;
  try { parsed = new URL(value); } catch { fail('INVALID', 'Invalid link'); }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || !parsed.hostname) fail('INVALID', 'Invalid link');
  return parsed.href;
}
function contentValue(content) {
  exactKeys(content, ['title', 'summary', 'blocks'], ['metadata', 'hero']);
  text(content.title, 200, 'title');
  text(content.summary, 320, 'summary', true);
  let metadata;
  if (Object.hasOwn(content, 'metadata')) {
    exactKeys(content.metadata, [], ['author', 'reviewer', 'seoDescription']);
    metadata = {};
    for (const key of ['author', 'reviewer', 'seoDescription']) {
      if (Object.hasOwn(content.metadata, key)) metadata[key] = text(content.metadata[key], key === 'seoDescription' ? 320 : 200, key);
    }
  }
  if (!Array.isArray(content.blocks) || content.blocks.length > 100) fail('INVALID', 'Invalid blocks');
  const blocks = content.blocks.map(block => {
    if (!block || typeof block !== 'object') fail('INVALID', 'Invalid block');
    if (block.type === 'paragraph') {
      if (Object.hasOwn(block, 'text')) {
        exactKeys(block, ['type', 'text']);
        return { type: 'paragraph', text: text(block.text, 12000, 'paragraph') };
      }
      exactKeys(block, ['type', 'parts']);
      if (!Array.isArray(block.parts) || block.parts.length < 1 || block.parts.length > 200) fail('INVALID', 'Invalid paragraph parts');
      const parts = block.parts.map(part => {
        if (typeof part === 'string') return text(part, 12000, 'inline text', true);
        if (!part || typeof part !== 'object') fail('INVALID', 'Invalid inline part');
        if (part.type === 'link') {
          exactKeys(part, ['type', 'text', 'href']);
          return { type: 'link', text: text(part.text, 1000, 'link text'), href: safeLink(part.href) };
        }
        if (part.type === 'strong') {
          exactKeys(part, ['type', 'text']);
          return { type: 'strong', text: text(part.text, 1000, 'emphasis') };
        }
        fail('INVALID', 'Unknown inline type');
      });
      return { type: 'paragraph', parts };
    }
    if (block.type === 'heading') {
      exactKeys(block, ['type', 'level', 'text']);
      if (![2, 3].includes(block.level)) fail('INVALID', 'Invalid heading level');
      return { type: 'heading', level: block.level, text: text(block.text, 300, 'heading') };
    }
    if (block.type === 'list') {
      exactKeys(block, ['type', 'items']);
      if (!Array.isArray(block.items) || block.items.length < 1 || block.items.length > 30) fail('INVALID', 'Invalid list');
      return { type: 'list', items: block.items.map(item => text(item, 2000, 'list item')) };
    }
    if (block.type === 'image') {
      exactKeys(block, ['type', 'src', 'alt', 'width', 'height'], ['caption']);
      const image = { type:'image', src:safeLocalPath(block.src, 'image source'), alt:text(block.alt, 500, 'image alt'), width:block.width, height:block.height };
      if (![image.width, image.height].every(value => Number.isInteger(value) && value >= 1 && value <= 10000)) fail('INVALID', 'Invalid image dimensions');
      if (Object.hasOwn(block, 'caption')) image.caption = text(block.caption, 500, 'image caption');
      return image;
    }
    fail('INVALID', 'Unknown block type');
  });
  const canonical = { title: content.title, summary: content.summary, blocks };
  if (metadata) canonical.metadata = metadata;
  if (Object.hasOwn(content, 'hero')) {
    exactKeys(content.hero, ['src', 'alt', 'width', 'height']);
    const hero = { src:safeLocalPath(content.hero.src, 'hero source'), alt:text(content.hero.alt, 500, 'hero alt'), width:content.hero.width, height:content.hero.height };
    if (![hero.width, hero.height].every(value => Number.isInteger(value) && value >= 1 && value <= 10000)) fail('INVALID', 'Invalid hero dimensions');
    canonical.hero = hero;
  }
  const json = JSON.stringify(canonical);
  if (Buffer.byteLength(json, 'utf8') > 256 * 1024) fail('INVALID', 'Content is too large');
  return json;
}

export class ContentStore {
  constructor(filename) {
    this.db = new DatabaseSync(filename);
    this.db.exec(`PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS documents (
        id INTEGER PRIMARY KEY, slug TEXT NOT NULL UNIQUE, type TEXT NOT NULL,
        medical INTEGER NOT NULL CHECK(medical IN (0,1)), created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS revisions (
        id INTEGER PRIMARY KEY, document_id INTEGER NOT NULL REFERENCES documents(id),
        locale TEXT NOT NULL CHECK(locale IN ('en','ar')), revision INTEGER NOT NULL CHECK(revision > 0),
        editor TEXT NOT NULL, content TEXT NOT NULL, created_at TEXT NOT NULL,
        UNIQUE(document_id, locale, revision), UNIQUE(id, document_id, locale)
      );
      CREATE TABLE IF NOT EXISTS approvals (
        revision_id INTEGER PRIMARY KEY REFERENCES revisions(id), reviewer TEXT NOT NULL, created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS publication_events (
        id INTEGER PRIMARY KEY, document_id INTEGER NOT NULL REFERENCES documents(id), locale TEXT NOT NULL,
        revision_id INTEGER NOT NULL, publisher TEXT NOT NULL, published_at TEXT NOT NULL,
        FOREIGN KEY(revision_id, document_id, locale) REFERENCES revisions(id, document_id, locale)
      );
      CREATE TABLE IF NOT EXISTS unpublication_events (
        id INTEGER PRIMARY KEY, document_id INTEGER NOT NULL REFERENCES documents(id), locale TEXT NOT NULL,
        revision_id INTEGER NOT NULL, publisher TEXT NOT NULL, unpublished_at TEXT NOT NULL,
        FOREIGN KEY(revision_id, document_id, locale) REFERENCES revisions(id, document_id, locale)
      );
      CREATE TABLE IF NOT EXISTS publications (
        document_id INTEGER NOT NULL REFERENCES documents(id), locale TEXT NOT NULL,
        revision_id INTEGER NOT NULL, publisher TEXT NOT NULL, published_at TEXT NOT NULL,
        PRIMARY KEY(document_id,locale), FOREIGN KEY(revision_id, document_id, locale)
          REFERENCES revisions(id, document_id, locale)
      );`);
  }
  close() { this.db.close(); }
  transaction(fn) {
    this.db.exec('BEGIN IMMEDIATE');
    try { const result = fn(); this.db.exec('COMMIT'); return result; }
    catch (error) { this.db.exec('ROLLBACK'); throw error; }
  }
  document(slug) {
    const doc = this.db.prepare('SELECT id, slug, type, medical FROM documents WHERE slug=?').get(slugValue(slug));
    if (!doc) fail('NOT_FOUND', 'Document not found');
    return doc;
  }
  latest(docId, locale) {
    return this.db.prepare('SELECT * FROM revisions WHERE document_id=? AND locale=? ORDER BY revision DESC LIMIT 1').get(docId, locale);
  }
  createDocument({ slug, type, medical }) {
    slugValue(slug);
    if (!TYPES.has(type) || typeof medical !== 'boolean') fail('INVALID', 'Invalid document');
    return this.transaction(() => {
      if (this.db.prepare('SELECT 1 FROM documents WHERE slug=?').get(slug)) fail('CONFLICT', 'Slug already exists');
      this.db.prepare('INSERT INTO documents (slug,type,medical,created_at) VALUES (?,?,?,?)').run(slug, type, medical ? 1 : 0, new Date().toISOString());
      return { slug, type, medical };
    });
  }
  saveDraft({ slug, locale, editor, content, expectedRevision }) {
    slugValue(slug); localeValue(locale); actor(editor);
    const json = contentValue(content);
    if (expectedRevision !== null && (!Number.isSafeInteger(expectedRevision) || expectedRevision < 1)) fail('INVALID', 'Expected revision is required');
    return this.transaction(() => {
      const doc = this.document(slug), previous = this.latest(doc.id, locale);
      if ((previous?.revision ?? null) !== expectedRevision) fail('CONFLICT', 'Draft changed; reload before saving');
      const revision = (previous?.revision ?? 0) + 1;
      this.db.prepare('INSERT INTO revisions (document_id,locale,revision,editor,content,created_at) VALUES (?,?,?,?,?,?)').run(doc.id, locale, revision, editor, json, new Date().toISOString());
      return { slug, locale, revision };
    });
  }
  approve({ slug, locale, revision, reviewer }) {
    localeValue(locale); actor(reviewer);
    if (!Number.isSafeInteger(revision) || revision < 1) fail('INVALID', 'Invalid revision');
    return this.transaction(() => {
      const doc = this.document(slug), latest = this.latest(doc.id, locale);
      if (!latest || latest.revision !== revision) fail('CONFLICT', 'Only the latest draft may be reviewed');
      if (latest.editor === reviewer) fail('FORBIDDEN', 'Editor cannot review their own revision');
      if (this.db.prepare('SELECT 1 FROM approvals WHERE revision_id=?').get(latest.id)) fail('CONFLICT', 'Revision already approved');
      this.db.prepare('INSERT INTO approvals (revision_id,reviewer,created_at) VALUES (?,?,?)').run(latest.id, reviewer, new Date().toISOString());
      return { slug, locale, revision, reviewer };
    });
  }
  publish({ slug, locale, revision, publisher }) {
    localeValue(locale); actor(publisher);
    if (!Number.isSafeInteger(revision) || revision < 1) fail('INVALID', 'Invalid revision');
    return this.transaction(() => {
      const doc = this.document(slug), latest = this.latest(doc.id, locale);
      if (!latest || latest.revision !== revision) fail('CONFLICT', 'Only the latest draft may be published');
      const approval = this.db.prepare('SELECT reviewer FROM approvals WHERE revision_id=?').get(latest.id);
      if (doc.medical && (!approval || approval.reviewer === latest.editor)) fail('FORBIDDEN', 'Medical content requires independent approval');
      const timestamp = new Date().toISOString();
      this.db.prepare('INSERT INTO publication_events (document_id,locale,revision_id,publisher,published_at) VALUES (?,?,?,?,?)').run(doc.id, locale, latest.id, publisher, timestamp);
      this.db.prepare(`INSERT INTO publications (document_id,locale,revision_id,publisher,published_at) VALUES (?,?,?,?,?)
        ON CONFLICT(document_id,locale) DO UPDATE SET revision_id=excluded.revision_id,publisher=excluded.publisher,published_at=excluded.published_at`).run(doc.id, locale, latest.id, publisher, timestamp);
      return { slug, locale, revision, publishedAt: timestamp };
    });
  }
  listDocuments({ limit, offset }) {
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100 || !Number.isSafeInteger(offset) || offset < 0 || offset > 1000000) fail('INVALID', 'Invalid pagination');
    return this.db.prepare('SELECT slug,type,medical,created_at FROM documents ORDER BY slug LIMIT ? OFFSET ?').all(limit, offset)
      .map(row => ({ slug: row.slug, type: row.type, medical: Boolean(row.medical), createdAt: row.created_at }));
  }
  listRevisions({ slug, locale, limit, offset }) {
    localeValue(locale);
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100 || !Number.isSafeInteger(offset) || offset < 0 || offset > 1000000) fail('INVALID', 'Invalid pagination');
    const doc = this.document(slug);
    return this.db.prepare(`SELECT r.revision,r.editor,r.created_at,a.reviewer,a.created_at AS approved_at,
      CASE WHEN p.revision_id=r.id THEN 1 ELSE 0 END AS is_published
      FROM revisions r LEFT JOIN approvals a ON a.revision_id=r.id
      LEFT JOIN publications p ON p.revision_id=r.id AND p.document_id=r.document_id AND p.locale=r.locale
      WHERE r.document_id=? AND r.locale=? ORDER BY r.revision DESC LIMIT ? OFFSET ?`).all(doc.id, locale, limit, offset)
      .map(row => ({ revision: row.revision, editor: row.editor, createdAt: row.created_at,
        approval: row.reviewer ? { reviewer: row.reviewer, approvedAt: row.approved_at } : null,
        published: Boolean(row.is_published) }));
  }
  getRevision({ slug, locale, revision }) {
    localeValue(locale);
    if (!Number.isSafeInteger(revision) || revision < 1) fail('INVALID', 'Invalid revision');
    const doc = this.document(slug);
    const row = this.db.prepare(`SELECT r.id,r.revision,r.editor,r.content,r.created_at,a.reviewer,a.created_at AS approved_at,
      CASE WHEN p.revision_id=r.id THEN 1 ELSE 0 END AS is_published
      FROM revisions r LEFT JOIN approvals a ON a.revision_id=r.id
      LEFT JOIN publications p ON p.revision_id=r.id AND p.document_id=r.document_id AND p.locale=r.locale
      WHERE r.document_id=? AND r.locale=? AND r.revision=?`).get(doc.id, locale, revision);
    if (!row) return null;
    return { slug, locale, revision: row.revision, editor: row.editor, content: JSON.parse(row.content), createdAt: row.created_at,
      approval: row.reviewer ? { reviewer: row.reviewer, approvedAt: row.approved_at } : null,
      published: Boolean(row.is_published) };
  }
  unpublish({ slug, locale, publisher }) {
    localeValue(locale); actor(publisher);
    return this.transaction(() => {
      const doc = this.document(slug);
      const current = this.db.prepare('SELECT revision_id FROM publications WHERE document_id=? AND locale=?').get(doc.id, locale);
      if (!current) fail('NOT_FOUND', 'Published content not found');
      const timestamp = new Date().toISOString();
      this.db.prepare('INSERT INTO unpublication_events (document_id,locale,revision_id,publisher,unpublished_at) VALUES (?,?,?,?,?)')
        .run(doc.id, locale, current.revision_id, publisher, timestamp);
      this.db.prepare('DELETE FROM publications WHERE document_id=? AND locale=?').run(doc.id, locale);
      return { slug, locale, unpublishedAt: timestamp };
    });
  }
  getDraft({ slug, locale }) {
    localeValue(locale);
    const doc = this.document(slug), revision = this.latest(doc.id, locale);
    if (!revision) return null;
    const approval = this.db.prepare('SELECT reviewer,created_at FROM approvals WHERE revision_id=?').get(revision.id);
    return { slug, locale, revision: revision.revision, editor: revision.editor, content: JSON.parse(revision.content), approval: approval ? { reviewer: approval.reviewer, approvedAt: approval.created_at } : null };
  }
  getPublished({ slug, locale }) {
    localeValue(locale);
    const doc = this.db.prepare('SELECT id,slug,type,medical FROM documents WHERE slug=?').get(slugValue(slug));
    if (!doc) return null;
    const row = this.db.prepare(`SELECT r.revision,r.content,p.published_at FROM publications p
      JOIN revisions r ON r.id=p.revision_id WHERE p.document_id=? AND p.locale=?`).get(doc.id, locale);
    return row ? { slug, locale, type: doc.type, medical: Boolean(doc.medical), revision: row.revision, content: JSON.parse(row.content), publishedAt: row.published_at } : null;
  }
}
