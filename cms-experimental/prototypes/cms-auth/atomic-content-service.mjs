// Experimental local-only write boundary. All identity and content state MUST share one SQLite database.
import { createHash, timingSafeEqual } from 'node:crypto';
import { lstatSync } from 'node:fs';
import { isAbsolute } from 'node:path';
import { ContentStore } from '../cms-foundation/store.mjs';
const TOKEN = /^[A-Za-z0-9_-]{43}$/;
const digest = value => createHash('sha256').update(value,'utf8').digest();
const exact=(x,keys)=>x && typeof x==='object' && !Array.isArray(x) && Object.getPrototypeOf(x)===Object.prototype && keys.every(k=>Object.hasOwn(x,k)) && Object.keys(x).length===keys.length;
function validate(x,keys) { if(!exact(x,keys)) throw new Error('Invalid request'); }
function forbidden() { throw new Error('Forbidden'); }

// The outer BEGIN IMMEDIATE serializes writes with SQLite account revocation transactions.
// Inner store methods call transaction too; they join the outer transaction and exceptions propagate.
class SharedTransactionContentStore extends ContentStore {
  #inside=false;
  transaction(fn) {
    if(this.#inside) return fn();
    return super.transaction(()=>{ this.#inside=true; try { return fn(); } finally { this.#inside=false; } });
  }
}

export function createAtomicContentService({ databasePath, origin, now = () => Date.now() }) {
  if(!isAbsolute(databasePath || '') || typeof origin!=='string' || typeof now!=='function') throw new Error('Explicit database and HTTPS origin required');
  const file=lstatSync(databasePath);
  if(!file.isFile() || file.isSymbolicLink()) throw new Error('Database must be a regular local file');
  let parsed; try { parsed=new URL(origin); } catch { throw new Error('Invalid origin'); }
  if(parsed.protocol!=='https:' || parsed.origin!==origin || parsed.username || parsed.password) throw new Error('Invalid origin');
  const store=new SharedTransactionContentStore(databasePath);
  try {
    const cols = store.db.prepare('PRAGMA table_info(auth_users)').all().map(x=>x.name);
    const sessions = store.db.prepare('PRAGMA table_info(auth_sessions)').all().map(x=>x.name);
    if(!['username','roles','enabled','version'].every(x=>cols.includes(x)) || !['token_hash','username','csrf_hash','expires','user_version'].every(x=>sessions.includes(x))) throw new Error('Shared SQLite auth tables required');
    store.db.exec(`CREATE TABLE IF NOT EXISTS cms_action_events (
      id INTEGER PRIMARY KEY, actor TEXT NOT NULL, action TEXT NOT NULL, slug TEXT NOT NULL,
      locale TEXT, revision INTEGER, created_at TEXT NOT NULL
    );`);
  } catch(error) { store.close(); throw error; }

  let closed=false;
  function requireOpen() { if(closed) throw new Error('Service closed'); }
  function identity(context,roles,write) {
    // Caller invokes only while holding this connection's transaction lock.
    validate(context,write ? ['token','csrf','requestOrigin'] : ['token']);
    if(typeof context.token!=='string' || !TOKEN.test(context.token)) forbidden();
    if(write && (typeof context.csrf!=='string' || !TOKEN.test(context.csrf) || typeof context.requestOrigin!=='string' || context.requestOrigin.length>2048)) forbidden();
    const session=store.db.prepare(`SELECT s.username,s.csrf_hash,s.expires,s.user_version,u.enabled,u.version,u.roles
      FROM auth_sessions s JOIN auth_users u ON u.username=s.username WHERE s.token_hash=?`).get(digest(context.token).toString('hex'));
    const timestamp=now();
    if(!Number.isSafeInteger(timestamp) || !session || session.enabled!==1 || session.version!==session.user_version || session.expires<=timestamp) forbidden();
    let assigned; try { assigned=JSON.parse(session.roles); } catch { forbidden(); }
    if(!Array.isArray(assigned) || !roles.some(role=>assigned.includes(role))) forbidden();
    if(write) {
      const expected=Buffer.from(session.csrf_hash);
      if(expected.length!==32 || !timingSafeEqual(expected,digest(context.csrf)) || !timingSafeEqual(digest(context.requestOrigin),digest(origin))) forbidden();
    }
    return session.username;
  }
  function write(context,role,kind,input,action) {
    requireOpen();
    return store.transaction(()=>{
      const actor=identity(context,[role],true);
      const priorRevision=kind==='unpublish' ? store.getPublished({slug:input.slug,locale:input.locale})?.revision : null;
      const result=action(actor);
      // Record action and identity in the same transaction; failures roll back both.
      store.db.prepare('INSERT INTO cms_action_events (actor,action,slug,locale,revision,created_at) VALUES (?,?,?,?,?,?)')
        .run(actor,kind,input.slug,input.locale ?? null,result.revision ?? input.revision ?? priorRevision ?? null,new Date().toISOString());
      return result;
    });
  }
  function read(context,action) {
    requireOpen();
    return store.transaction(()=>{ identity(context,['editor','reviewer','publisher'],false); return action(); });
  }
  return Object.freeze({
    createDocument(context,input) { validate(input,['slug','type']); return write(context,'editor','create',input,()=>store.createDocument({slug:input.slug,type:input.type,medical:true})); },
    saveDraft(context,input) { validate(input,['slug','locale','content','expectedRevision']); return write(context,'editor','save',input,editor=>store.saveDraft({...input,editor})); },
    approve(context,input) { validate(input,['slug','locale','revision']); return write(context,'reviewer','approve',input,reviewer=>store.approve({...input,reviewer})); },
    publish(context,input) { validate(input,['slug','locale','revision']); return write(context,'publisher','publish',input,publisher=>store.publish({...input,publisher})); },
    unpublish(context,input) { validate(input,['slug','locale']); return write(context,'publisher','unpublish',input,publisher=>store.unpublish({...input,publisher})); },
    listDocuments(context,input) { validate(input,['limit','offset']); return read(context,()=>store.listDocuments(input)); },
    listRevisions(context,input) { validate(input,['slug','locale','limit','offset']); return read(context,()=>store.listRevisions(input)); },
    getRevision(context,input) { validate(input,['slug','locale','revision']); return read(context,()=>store.getRevision(input)); },
    getDraft(context,input) { validate(input,['slug','locale']); return read(context,()=>store.getDraft(input)); },
    // Published data is intentionally public, never a fallback to a draft.
    getPublished(input) { requireOpen(); validate(input,['slug','locale']); return store.getPublished(input); },
    close() { if(!closed) { closed=true; store.close(); } },
  });
}
