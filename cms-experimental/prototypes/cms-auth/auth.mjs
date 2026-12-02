// Isolated server-side prototype. The in-memory store is not a production identity provider.
import { randomBytes, scrypt as scryptCallback, createHash, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
const scrypt = promisify(scryptCallback);
const ROLES = new Set(['editor', 'reviewer', 'publisher', 'admin']);
const SCRYPT = Object.freeze({ N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
const DUMMY_SALT = randomBytes(16);
const DUMMY_HASH = randomBytes(64);
const HASH_LENGTH = 64;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

function digest(value) { return createHash('sha256').update(value, 'utf8').digest(); }
function equalDigest(a, b) { return timingSafeEqual(a, b); }
function normalizedUsername(value) {
  if (typeof value !== 'string') return null;
  const normalized = value.normalize('NFKC').trim().toLowerCase();
  return /^[a-z0-9][a-z0-9._-]{2,63}$/.test(normalized) ? normalized : null;
}
function passwordString(value, forCreation = false) {
  if (typeof value !== 'string' || Buffer.byteLength(value, 'utf8') > 1024 || (forCreation && value.length < 12)) return null;
  return value;
}
function randomToken() { return randomBytes(32).toString('base64url'); }
async function derive(password, salt) { return Buffer.from(await scrypt(password, salt, HASH_LENGTH, SCRYPT)); }

export class MemoryAuthStore {
  #users = new Map();
  #sessions = new Map();
  getUser(name) { return this.#users.get(name); }
  insertUser(name, user) { if (this.#users.has(name)) return false; this.#users.set(name, user); return true; }
  putSession(key, value) { this.#sessions.set(key, value); }
  getSession(key) { return this.#sessions.get(key); }
  deleteSession(key) { return this.#sessions.delete(key); }
  revokeUserSessions(name) { for (const [key, session] of this.#sessions) if (session.username === name) this.#sessions.delete(key); }
}

export function createAuth({ store, origin, now = () => Date.now(), sessionMs = 60 * 60 * 1000 }) {
  if (!store || typeof origin !== 'string' || !Number.isSafeInteger(sessionMs) || sessionMs < 1000 || sessionMs > 86400000) throw new Error('Invalid auth configuration');
  const canonicalOrigin = new URL(origin);
  if (canonicalOrigin.protocol !== 'https:' || canonicalOrigin.origin !== origin || canonicalOrigin.username || canonicalOrigin.password) throw new Error('Origin must be an exact HTTPS origin');

  // Administrative caller must itself be securely authorized. Never expose this function as a public endpoint.
  async function createUser(username, password, roles, trustedAuthorization = null) {
    const name = normalizedUsername(username); const secret = passwordString(password, true);
    if (!name || secret === null || !Array.isArray(roles) || !roles.length || new Set(roles).size !== roles.length || roles.some(role => !ROLES.has(role))) throw new Error('Invalid account');
    const salt = randomBytes(16); const passwordHash = await derive(secret, salt);
    if (!await store.insertUser(name, { username: name, salt, passwordHash, roles: [...roles], enabled: true, version: 1 }, trustedAuthorization)) throw new Error('Account already exists');
    return name;
  }

  async function login(username, password) {
    const name = normalizedUsername(username); const secret = passwordString(password);
    const user = name ? await store.getUser(name) : null;
    // Always perform expensive derivation, even for an unknown account or malformed password.
    const candidate = await derive(secret ?? '', user?.salt ?? DUMMY_SALT);
    const matches = equalDigest(candidate, user?.passwordHash ?? DUMMY_HASH);
    if (!matches || !user || !user.enabled || secret === null) return null;
    const token = randomToken(); const csrf = randomToken(); const expires = now() + sessionMs;
    const accepted = await store.putSession(digest(token).toString('hex'), { username: name, csrfHash: digest(csrf), expires }, user.version ?? 1);
    if (accepted === false) return null;
    return { token, csrf, expires };
  }

  async function session(token) {
    if (typeof token !== 'string' || !TOKEN_PATTERN.test(token)) return null;
    const key = digest(token).toString('hex'); const entry = await store.getSession(key);
    if (!entry) return null;
    if (entry.expires <= now()) { await store.deleteSession(key); return null; }
    const user = await store.getUser(entry.username);
    if (!user?.enabled) { await store.deleteSession(key); return null; }
    return { username: user.username, roles: [...user.roles], expires: entry.expires, csrfHash: entry.csrfHash };
  }

  async function logout(token) {
    if (typeof token === 'string' && TOKEN_PATTERN.test(token)) await store.deleteSession(digest(token).toString('hex'));
  }

  async function authorize({ token, role, requestOrigin, csrf, write = false }) {
    if (!ROLES.has(role)) return null;
    const actor = await session(token);
    if (!actor || !actor.roles.includes(role)) return null;
    if (write) {
      if (typeof requestOrigin !== 'string' || typeof csrf !== 'string' || !TOKEN_PATTERN.test(csrf)) return null;
      // Hash both origins to equal length, then compare in constant time; an origin mismatch fails closed.
      const validOrigin = equalDigest(digest(requestOrigin), digest(origin));
      const validCsrf = equalDigest(digest(csrf), actor.csrfHash);
      if (!(validOrigin && validCsrf)) return null;
    }
    return { username: actor.username, roles: actor.roles };
  }

  async function authorizeReview({ token, requestOrigin, csrf, author }) {
    const actor = await authorize({ token, role: 'reviewer', requestOrigin, csrf, write: true });
    const authorName = normalizedUsername(author);
    if (!actor || !authorName || actor.username === authorName) return null;
    return actor;
  }

  async function passwordUpdate({ token, csrf, requestOrigin, currentPassword, newPassword, username, adminReset }) {
    if (typeof store.updatePassword !== 'function' || typeof token !== 'string' || !TOKEN_PATTERN.test(token) ||
        typeof csrf !== 'string' || !TOKEN_PATTERN.test(csrf) || typeof requestOrigin !== 'string' ||
        !equalDigest(digest(requestOrigin),digest(origin))) throw new Error('Forbidden');
    const principal = await session(token);
    if (!principal || !equalDigest(digest(csrf), principal.csrfHash) || (adminReset && !principal.roles.includes('admin'))) throw new Error('Forbidden');
    const current=await store.getUser(principal.username);
    const targetName=adminReset ? normalizedUsername(username) : principal.username;
    const target=targetName && await store.getUser(targetName);
    const oldSecret=passwordString(currentPassword), newSecret=passwordString(newPassword,true);
    if (!current?.enabled || !target?.enabled || oldSecret===null || newSecret===null) throw new Error('Forbidden');
    const verified=await derive(oldSecret,current.salt);
    if (!equalDigest(verified,current.passwordHash)) throw new Error('Forbidden');
    const salt=randomBytes(16), passwordHash=await derive(newSecret,salt);
    // Store atomically rechecks live session and versions so revocation wins when it commits first.
    return store.updatePassword({actor:principal.username,sessionKey:digest(token).toString('hex'),actorVersion:current.version,
      target:targetName,targetVersion:target.version,salt,passwordHash,adminReset});
  }
  async function changePassword(context, { currentPassword, newPassword }) {
    return passwordUpdate({...context,currentPassword,newPassword,adminReset:false});
  }
  async function resetPassword(context, { username, currentPassword, newPassword }) {
    return passwordUpdate({...context,username,currentPassword,newPassword,adminReset:true});
  }

  function sessionCookie(token, expires) {
    if (!TOKEN_PATTERN.test(token) || !Number.isFinite(expires)) throw new Error('Invalid session');
    return `__Host-nafsi-cms=${token}; Path=/; Secure; HttpOnly; SameSite=Strict; Expires=${new Date(expires).toUTCString()}`;
  }
  return { createUser, login, session, logout, authorize, authorizeReview, changePassword, resetPassword, sessionCookie };
}
