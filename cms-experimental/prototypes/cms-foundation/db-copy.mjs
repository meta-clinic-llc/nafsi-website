#!/usr/bin/env node
import * as sqlite from 'node:sqlite';
import { closeSync, lstatSync, openSync, unlinkSync } from 'node:fs';
import { isAbsolute } from 'node:path';

const usage = `Usage: node db-copy.mjs backup|restore /absolute/source.sqlite /absolute/new-destination.sqlite [--shared]
Creates a consistent SQLite snapshot at a new path; never overwrites an existing destination.
OFFLINE PROTOTYPE ONLY: use private trusted directories and tested backup procedures.`;
function validatePath(path) {
  if (typeof path !== 'string' || !isAbsolute(path) || path.includes('\0')) throw new Error('Both paths must be explicit absolute local paths');
}
function validateDatabase(db, requireShared) {
  const check = db.prepare('PRAGMA quick_check').all();
  if (check.length !== 1 || check[0].quick_check !== 'ok') throw new Error('SQLite integrity check failed');
  const names = new Set(db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(x=>x.name));
  if (!['documents','revisions','approvals','publications','publication_events','unpublication_events'].every(x=>names.has(x))) throw new Error('Source is not a supported CMS foundation database');
  const fk = db.prepare('PRAGMA foreign_key_check').all();
  if (fk.length) throw new Error('SQLite foreign key check failed');
  const bad = db.prepare(`SELECT count(*) AS n FROM publications p JOIN documents d ON d.id=p.document_id
    JOIN revisions r ON r.id=p.revision_id LEFT JOIN approvals a ON a.revision_id=r.id
    WHERE d.medical=1 AND (a.revision_id IS NULL OR a.reviewer=r.editor)`).get().n;
  if (bad) throw new Error('Medical publication lacks independent approval');
  const shared = ['auth_users','auth_sessions','auth_events','cms_action_events'].some(x=>names.has(x));
  if (requireShared || shared) {
    if (!['auth_users','auth_sessions','auth_events','cms_action_events'].every(x=>names.has(x))) throw new Error('Incomplete shared identity/content schema');
    for (const user of db.prepare('SELECT username,salt,password_hash,roles,enabled,version FROM auth_users').iterate()) {
      let roles;try { roles=JSON.parse(user.roles); } catch { throw new Error('Invalid identity data'); }
      if (!/^[a-z0-9][a-z0-9._-]{2,63}$/.test(user.username) || user.salt?.length!==16 || user.password_hash?.length!==64 ||
          ![0,1].includes(user.enabled) || !Number.isSafeInteger(user.version) || user.version<1 || !Array.isArray(roles) || !roles.length ||
          new Set(roles).size!==roles.length || roles.some(r=>!['admin','editor','reviewer','publisher'].includes(r))) throw new Error('Invalid identity data');
    }
    for (const session of db.prepare('SELECT token_hash,csrf_hash,expires,user_version FROM auth_sessions').iterate()) {
      if (!/^[0-9a-f]{64}$/.test(session.token_hash) || session.csrf_hash?.length!==32 ||
          !Number.isSafeInteger(session.expires) || session.expires<1 || !Number.isSafeInteger(session.user_version) || session.user_version<1) throw new Error('Invalid session data');
    }
  }
  return requireShared || shared ? 'shared' : 'content-only';
}

async function main() {
  const args=process.argv.slice(2);
  if (args.length === 1 && args[0] === '--help') { process.stdout.write(usage+'\n'); return; }
  if (![3,4].includes(args.length) || !['backup','restore'].includes(args[0]) || (args.length===4 && args[3]!=='--shared')) throw new Error(usage);
  const [action,source,destination]=args;
  const requireShared=args[3]==='--shared';
  validatePath(source); validatePath(destination);
  if (typeof sqlite.backup !== 'function') throw new Error('SQLite backup API unavailable; use Node 22.16+ or 24+');
  const st=lstatSync(source);
  if (!st.isFile() || st.isSymbolicLink()) throw new Error('Source must be an existing regular file, not a symlink');
  process.stderr.write('OFFLINE PROTOTYPE: use private trusted directories; not production-ready.\n');
  process.umask(0o077);
  const src = new sqlite.DatabaseSync(source,{readOnly:true});
  let reserved=false, completed=false;
  try {
    const mode=validateDatabase(src,requireShared);
    // Refuse leftover SQLite sidecars too; they must never be reused by a restore.
    // Directory must be trusted: an attacker with write access could race these checks.
    for (const suffix of ['-journal','-wal','-shm']) {
      try { lstatSync(destination + suffix); throw new Error('Destination SQLite sidecar already exists'); }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
    }
    // Exclusive creation prevents overwriting existing files, including symlinks.
    const fd=openSync(destination,'wx',0o600);
    reserved=true;
    closeSync(fd);
    await sqlite.backup(src,destination);
    const copy=new sqlite.DatabaseSync(destination,{readOnly:!(action==='restore' && mode==='shared')});
    try {
      validateDatabase(copy,requireShared);
      // Restoring an old authentication snapshot must not revive previously revoked sessions.
      if (action==='restore' && mode==='shared') {
        copy.exec('BEGIN IMMEDIATE');
        try { copy.exec('DELETE FROM auth_sessions'); copy.exec('COMMIT'); }
        catch(error) { copy.exec('ROLLBACK'); throw error; }
      }
    } finally { copy.close(); }
    completed=true;
    process.stdout.write(JSON.stringify({action, destination, mode, sessionsCleared:action==='restore' && mode==='shared', verified:true})+'\n');
  } finally {
    src.close();
    if (reserved && !completed) unlinkSync(destination);
  }
}
try { await main(); }
catch(error) { process.stderr.write(`ERROR: ${error.message}\n`); process.exitCode=1; }
