import { DatabaseSync } from 'node:sqlite';
import { statSync } from 'node:fs';
import { isAbsolute } from 'node:path';

// Keep storage and schema errors distinct from absent content. Never reveal paths or SQLite internals.
export class PublishedStoreUnavailableError extends Error {
  constructor() { super('Published content is temporarily unavailable'); this.name='PublishedStoreUnavailableError'; }
}

/** Read-only access to the local preview DB. Never creates or mutates any store. */
export function readPublished(locale, slug) {
  if (!['en','ar'].includes(locale) || typeof slug !== 'string' || slug.length > 150 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
  const filename = process.env.CMS_PREVIEW_DB;
  if (!filename || !isAbsolute(filename)) throw new PublishedStoreUnavailableError();
  let db;
  try {
    if (!statSync(filename).isFile()) throw new Error('Not a file');
    db = new DatabaseSync(filename, { readOnly:true });
    const row=db.prepare(`SELECT d.slug,d.type,d.medical,r.revision,r.content,p.published_at
      FROM publications p JOIN documents d ON d.id=p.document_id
      JOIN revisions r ON r.id=p.revision_id AND r.document_id=p.document_id AND r.locale=p.locale
      WHERE d.slug=? AND p.locale=? AND d.type='article'`).get(slug,locale);
    if (!row) return null;
    return {slug:row.slug,locale,type:row.type,medical:Boolean(row.medical),revision:row.revision,content:JSON.parse(row.content),publishedAt:row.published_at};
  } catch { throw new PublishedStoreUnavailableError(); }
  finally { if (db) db.close(); }
}
