// Offline, single-process prototype. Never accept trustedClientIp from an HTTP header or request body.
import { createHmac, randomBytes } from 'node:crypto';
import { isIP } from 'node:net';
function validInt(n, min, max) { return Number.isSafeInteger(n) && n >= min && n <= max; }
function ipKey(value) {
  if (typeof value !== 'string') return null;
  const version = isIP(value);
  if (version === 4) return value;
  if (version === 6) {
    const normalized = new URL(`http://[${value}]/`).hostname.toLowerCase();
    const mapped = normalized.match(/^\[::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})\]$/);
    if (!mapped) return normalized;
    const high = parseInt(mapped[1], 16), low = parseInt(mapped[2], 16);
    return `${high >> 8}.${high & 255}.${low >> 8}.${low & 255}`;
  }
  return null;
}
function accountKey(value) {
  if (typeof value !== 'string') return null;
  const normalized = value.normalize('NFKC').trim().toLowerCase();
  return /^[a-z0-9][a-z0-9._-]{2,63}$/.test(normalized) ? normalized : '!invalid';
}
export function createLoginGuard({ auth, origin, now = () => Math.floor(performance.now()), windowMs = 900000, accountLimit = 6,
  ipLimit = 20, maxRecords = 2000, maxConcurrent = 2 }) {
  if (!auth || typeof auth.login !== 'function' || typeof now !== 'function' || typeof origin !== 'string' ||
      !validInt(windowMs,1000,86400000) || !validInt(accountLimit,1,1000) || !validInt(ipLimit,1,1000) ||
      !validInt(maxRecords,1,100000) || !validInt(maxConcurrent,1,16)) throw new Error('Invalid login guard configuration');
  const parsed=new URL(origin);
  if (parsed.protocol !== 'https:' || parsed.origin !== origin) throw new Error('Expected exact HTTPS origin');
  const secret=randomBytes(32), accountRecords=new Map(), ipRecords=new Map(), activeAccounts=new Set(), activeIps=new Set();
  let active=0, nextExpiry=Infinity;
  const hash=(type,value)=>createHmac('sha256',secret).update(type).update('\0').update(value).digest('hex');
  function clean(records,time) {
    let earliest=Infinity;
    for (const [key,entry] of records) { if (entry.until <= time) records.delete(key); else earliest=Math.min(earliest,entry.until); }
    return earliest;
  }
  function reserve(account,ip,time) {
    if (time >= nextExpiry) nextExpiry=Math.min(clean(accountRecords,time),clean(ipRecords,time));
    const a=accountRecords.get(account), i=ipRecords.get(ip);
    if ((a && a.count >= accountLimit) || (i && i.count >= ipLimit) || (!a && accountRecords.size >= maxRecords) || (!i && ipRecords.size >= maxRecords)) return false;
    if (a) a.count++; else accountRecords.set(account,{count:1,until:time+windowMs});
    if (i) i.count++; else ipRecords.set(ip,{count:1,until:time+windowMs});
    if (!a || !i) nextExpiry=Math.min(nextExpiry,time+windowMs);
    return true;
  }
  // Object must be built by trusted server code, not deserialized wholesale from client JSON.
  async function login({ method, requestOrigin, contentType, trustedClientIp, username, password } = {}) {
    const failure={ok:false};
    const ip=ipKey(trustedClientIp);
    if (method !== 'POST' || requestOrigin !== origin || typeof contentType !== 'string' ||
        !/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(contentType.trim()) || !ip ||
        typeof username !== 'string' || Buffer.byteLength(username,'utf8') > 256 ||
        typeof password !== 'string' || Buffer.byteLength(password,'utf8') > 1024) return failure;
    const account=accountKey(username), accountHash=hash('account',account), ipHash=hash('ip',ip);
    // One costly operation per IP and account, and a strict process-wide bound; no unbounded wait queue.
    if (active >= maxConcurrent || activeAccounts.has(accountHash) || activeIps.has(ipHash)) return failure;
    const time=now();
    if (!Number.isSafeInteger(time) || time < 0 || !reserve(accountHash,ipHash,time)) return failure;
    active++;activeAccounts.add(accountHash);activeIps.add(ipHash);
    try {
      const session=await auth.login(username,password);
      return session ? {ok:true,session} : failure;
    } catch { return failure; }
    finally { active--;activeAccounts.delete(accountHash);activeIps.delete(ipHash); }
  }
  // Only operational counts, no account identifiers, IPs or credentials. Never expose to unauthenticated clients.
  function stats() { return {active,accountRecords:accountRecords.size,ipRecords:ipRecords.size}; }
  return Object.freeze({login,stats});
}
