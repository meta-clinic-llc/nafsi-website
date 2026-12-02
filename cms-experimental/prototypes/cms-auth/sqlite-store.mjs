// Private prototype adapter. Use only on a protected, isolated local state directory.
import { DatabaseSync } from 'node:sqlite';
import { isAbsolute } from 'node:path';
const allowedRoles = new Set(['editor', 'reviewer', 'publisher', 'admin']);
const userPattern = /^[a-z0-9][a-z0-9._-]{2,63}$/;
function validateName(name) { if (typeof name !== 'string' || !userPattern.test(name)) throw new Error('Invalid user'); }
function validateRoles(roles) {
  if (!Array.isArray(roles) || !roles.length || new Set(roles).size !== roles.length || roles.some(x => !allowedRoles.has(x))) throw new Error('Invalid roles');
}

export class SqliteAuthStore {
  constructor(filename) {
    if (filename !== ':memory:' && (typeof filename !== 'string' || !isAbsolute(filename))) throw new Error('Explicit absolute database path required');
    this.db = new DatabaseSync(filename);
    this.db.exec(`PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS auth_users (
        username TEXT PRIMARY KEY, salt BLOB NOT NULL, password_hash BLOB NOT NULL,
        roles TEXT NOT NULL, enabled INTEGER NOT NULL CHECK(enabled IN (0,1)), version INTEGER NOT NULL DEFAULT 1
      );
      CREATE TABLE IF NOT EXISTS auth_sessions (
        token_hash TEXT PRIMARY KEY, username TEXT NOT NULL REFERENCES auth_users(username),
        csrf_hash BLOB NOT NULL, expires INTEGER NOT NULL, user_version INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS auth_sessions_expiry_idx ON auth_sessions(expires);
      CREATE TABLE IF NOT EXISTS auth_events (
        id INTEGER PRIMARY KEY, actor TEXT NOT NULL, target TEXT NOT NULL, action TEXT NOT NULL,
        detail TEXT NOT NULL, created_at TEXT NOT NULL
      );`);
  }
  close() { this.stopSessionCleanup(); this.db.close(); }
  transaction(fn) {
    this.db.exec('BEGIN IMMEDIATE');
    try { const result = fn(); this.db.exec('COMMIT'); return result; }
    catch (error) { this.db.exec('ROLLBACK'); throw error; }
  }
  getUser(name) {
    const r = this.db.prepare('SELECT * FROM auth_users WHERE username=?').get(name);
    return r ? { username:r.username, salt:Buffer.from(r.salt), passwordHash:Buffer.from(r.password_hash), roles:JSON.parse(r.roles), enabled:Boolean(r.enabled), version:r.version } : null;
  }
  #record(actor, target, action, detail) {
    this.db.prepare('INSERT INTO auth_events (actor,target,action,detail,created_at) VALUES (?,?,?,?,?)').run(actor,target,action,JSON.stringify(detail),new Date().toISOString());
  }
  #requireAdmin(auth) {
    if (!auth || !/^[0-9a-f]{64}$/.test(auth.sessionKey) || typeof auth.actor !== 'string') throw new Error('Forbidden');
    const s = this.db.prepare('SELECT username,expires,user_version FROM auth_sessions WHERE token_hash=?').get(auth.sessionKey);
    const user = s && this.getUser(s.username);
    if (!s || s.username !== auth.actor || s.expires <= Date.now() || !user?.enabled || user.version !== s.user_version || !user.roles.includes('admin')) throw new Error('Forbidden');
    return user.username;
  }
  #ensureAnotherAdmin(name) {
    const current = this.getUser(name);
    if (!current?.enabled || !current.roles.includes('admin')) return;
    const others = this.db.prepare('SELECT username,roles FROM auth_users WHERE enabled=1 AND username<>?').all(name);
    if (!others.some(user => JSON.parse(user.roles).includes('admin'))) throw new Error('Cannot disable or demote last admin');
  }
  insertUser(name, user, auth = null) {
    validateName(name); validateRoles(user.roles);
    return this.transaction(() => {
      // Null authorization is allowed only to a trusted local bootstrap caller, not to any network handler.
      const actor = auth ? this.#requireAdmin(auth) : 'local-bootstrap';
      if (!auth && this.db.prepare('SELECT COUNT(*) AS n FROM auth_users').get().n !== 0) throw new Error('Bootstrap is available only with an empty database');
      if (!auth && !user.roles.includes('admin')) throw new Error('Bootstrap requires an admin account');
      if (this.getUser(name)) return false;
      this.db.prepare('INSERT INTO auth_users (username,salt,password_hash,roles,enabled,version) VALUES (?,?,?,?,1,1)').run(name,user.salt,user.passwordHash,JSON.stringify(user.roles));
      this.#record(actor,name,'create',{roles:user.roles});
      return true;
    });
  }
  putSession(key, session, version) {
    const result = this.db.prepare(`INSERT INTO auth_sessions (token_hash,username,csrf_hash,expires,user_version)
      SELECT ?,username,?,?,version FROM auth_users WHERE username=? AND enabled=1 AND version=?`)
      .run(key, session.csrfHash, session.expires, session.username, version);
    return result.changes === 1;
  }
  getSession(key) {
    const row = this.db.prepare('SELECT username,csrf_hash,expires FROM auth_sessions WHERE token_hash=?').get(key);
    return row ? { username:row.username, csrfHash:Buffer.from(row.csrf_hash), expires:row.expires } : null;
  }
  pruneExpiredSessions({ now = Date.now(), limit = 100 } = {}) {
    if (!Number.isSafeInteger(now) || now < 0 || !Number.isSafeInteger(limit) || limit < 1 || limit > 1000) throw new Error('Invalid cleanup options');
    return this.transaction(() => this.db.prepare(`DELETE FROM auth_sessions WHERE token_hash IN
      (SELECT token_hash FROM auth_sessions WHERE expires<=? ORDER BY expires,token_hash LIMIT ?)`)
      .run(now,limit).changes);
  }
  // Explicit lifecycle: caller must stop this on server shutdown, or close this store.
  startSessionCleanup({ intervalMs = 60000, limit = 100 } = {}) {
    if (!Number.isSafeInteger(intervalMs) || intervalMs < 1000 || intervalMs > 86400000 || !Number.isSafeInteger(limit) || limit < 1 || limit > 1000) throw new Error('Invalid cleanup options');
    if (this._cleanupTimer) throw new Error('Session cleanup already started');
    this.pruneExpiredSessions({ limit });
    this._cleanupTimer = setInterval(() => {
      try { this.pruneExpiredSessions({ limit }); }
      catch { process.emitWarning('CMS session cleanup failed'); }
    }, intervalMs);
    this._cleanupTimer.unref();
  }
  stopSessionCleanup() { if (this._cleanupTimer) { clearInterval(this._cleanupTimer); this._cleanupTimer = null; } }
  deleteSession(key) { return this.db.prepare('DELETE FROM auth_sessions WHERE token_hash=?').run(key).changes > 0; }
  setEnabled(name, enabled, auth) {
    validateName(name); if (typeof enabled !== 'boolean') throw new Error('Invalid enabled state');
    return this.transaction(() => {
      const actor = this.#requireAdmin(auth), user = this.getUser(name);
      if (!user) throw new Error('User not found');
      if (!enabled) this.#ensureAnotherAdmin(name);
      this.db.prepare('UPDATE auth_users SET enabled=?,version=version+1 WHERE username=?').run(enabled?1:0,name);
      this.db.prepare('DELETE FROM auth_sessions WHERE username=?').run(name);
      this.#record(actor,name,enabled?'enable':'disable',{});
      return true;
    });
  }
  setRoles(name, roles, auth) {
    validateName(name); validateRoles(roles);
    return this.transaction(() => {
      const actor = this.#requireAdmin(auth), user = this.getUser(name);
      if (!user) throw new Error('User not found');
      if (!roles.includes('admin')) this.#ensureAnotherAdmin(name);
      this.db.prepare('UPDATE auth_users SET roles=?,version=version+1 WHERE username=?').run(JSON.stringify(roles),name);
      this.db.prepare('DELETE FROM auth_sessions WHERE username=?').run(name);
      this.#record(actor,name,'roles',{before:user.roles,after:roles});
      return true;
    });
  }
  revokeUserSessions(name, auth) {
    validateName(name);
    return this.transaction(() => {
      const actor = this.#requireAdmin(auth), user = this.getUser(name);
      if (!user) throw new Error('User not found');
      // Bump version so a login racing revocation cannot create a session afterwards.
      this.db.prepare('UPDATE auth_users SET version=version+1 WHERE username=?').run(name);
      const result = this.db.prepare('DELETE FROM auth_sessions WHERE username=?').run(name);
      this.#record(actor,name,'revoke-sessions',{count:result.changes});
      return result.changes;
    });
  }
  // Called only by the trusted auth facade after password proof and Origin/CSRF checks.
  // The session, roles and versions are independently rechecked while holding the write lock.
  updatePassword({ actor, sessionKey, actorVersion, target, targetVersion, salt, passwordHash, adminReset }) {
    validateName(actor); validateName(target);
    if (!/^[0-9a-f]{64}$/.test(sessionKey) || !Number.isSafeInteger(actorVersion) || !Number.isSafeInteger(targetVersion) ||
        typeof adminReset !== 'boolean' || !Buffer.isBuffer(salt) || salt.length !== 16 || !Buffer.isBuffer(passwordHash) || passwordHash.length !== 64) throw new Error('Invalid request');
    return this.transaction(() => {
      const session = this.db.prepare('SELECT username,expires,user_version FROM auth_sessions WHERE token_hash=?').get(sessionKey);
      const author = session && this.getUser(session.username), user = this.getUser(target);
      if (!session || session.username !== actor || session.expires <= Date.now() || !author?.enabled || author.version !== actorVersion ||
          session.user_version !== actorVersion || !user?.enabled || user.version !== targetVersion ||
          (adminReset ? !author.roles.includes('admin') : actor !== target)) throw new Error('Forbidden');
      this.db.prepare('UPDATE auth_users SET salt=?,password_hash=?,version=version+1 WHERE username=?').run(salt,passwordHash,target);
      const revoked=this.db.prepare('DELETE FROM auth_sessions WHERE username=?').run(target).changes;
      this.#record(actor,target,adminReset?'password-reset':'password-change',{revokedSessions:revoked});
      return true;
    });
  }
  listEvents(auth, { limit, offset }) {
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100 || !Number.isSafeInteger(offset) || offset < 0 || offset > 1000000) throw new Error('Invalid pagination');
    return this.transaction(() => {
      this.#requireAdmin(auth);
      return this.db.prepare('SELECT id,actor,target,action,detail,created_at FROM auth_events ORDER BY id DESC LIMIT ? OFFSET ?').all(limit, offset)
        .map(r=>({ id:r.id,actor:r.actor,target:r.target,action:r.action,detail:JSON.parse(r.detail),createdAt:r.created_at }));
    });
  }
  listUsers(auth) {
    return this.transaction(() => {
      this.#requireAdmin(auth);
      return this.db.prepare('SELECT username,roles,enabled FROM auth_users ORDER BY username').all().map(r=>({ username:r.username,roles:JSON.parse(r.roles),enabled:Boolean(r.enabled) }));
    });
  }
}
