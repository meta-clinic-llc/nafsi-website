// Local-only fictional-content prototype. Never use as a team or public identity provider.
import https from 'node:https';
import { readFile, lstat, realpath, open } from 'node:fs/promises';
import { isAbsolute, dirname, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { createAuth } from '../cms-auth/auth.mjs';
import { SqliteAuthStore } from '../cms-auth/sqlite-store.mjs';
import { createAccountService } from '../cms-auth/account-service.mjs';
import { createLoginGuard } from '../cms-auth/login-guard.mjs';
import { renderBlockFields, parseBlockFields } from './blocks-ui.mjs';
import { createAtomicContentService } from '../cms-auth/atomic-content-service.mjs';

const esc = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const editorialRoles = ['editor','reviewer','publisher'];
const roles = [...editorialRoles, 'admin'];
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const csrfCookie = '__Host-nafsi-cms-csrf';
const sessionName = '__Host-nafsi-cms';
const shell = (body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Local CMS test</title></head><body><header><strong>Local CMS prototype — fictional test content only</strong></header><main>${body}</main></body></html>`;
function cookieMap(req) {
  const all = (req.headers.cookie ?? '').split(';').map(x=>x.trim()).filter(Boolean); const map = new Map();
  for (const pair of all) { const i=pair.indexOf('='); if (i<1) continue; const k=pair.slice(0,i); if (map.has(k)) return null; map.set(k,pair.slice(i+1)); }
  return map;
}
function headers(res) {
  res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'none'; img-src 'none'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
  res.setHeader('X-Content-Type-Options','nosniff'); res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Referrer-Policy','no-referrer'); res.setHeader('Cache-Control','no-store, max-age=0');
  res.setHeader('X-Robots-Tag','noindex, nofollow'); res.setHeader('Content-Type','text/html; charset=utf-8');
}
function reply(res,status,body) { headers(res); res.statusCode=status; res.end(shell(body)); }
function redirect(res,to) { headers(res); res.statusCode=303; res.setHeader('Location',to); res.end(); }
function formData(req) {
  return new Promise((resolve,reject) => {
    let length=0; const chunks=[];
    req.on('data', chunk=>{ length+=chunk.length; if(length>300000) { reject(Error('Too large')); req.destroy(); } else chunks.push(chunk); });
    req.on('end',()=>{ const params=new URLSearchParams(Buffer.concat(chunks).toString('utf8')); const out={}; for(const [k,v] of params) { if(Object.hasOwn(out,k)) return reject(Error('Duplicate field')); out[k]=v; } resolve(out); });
    req.on('error',reject);
  });
}
function hidden(csrf) { return `<input type="hidden" name="csrf" value="${esc(csrf)}">`; }
function integer(v) { if(!/^[1-9]\d*$/.test(v ?? '')) return NaN; return Number(v); }
function expected(v) { return v==='none' ? null : integer(v); }
function exact(values,keys) { return Object.keys(values).length===keys.length && keys.every(k=>Object.hasOwn(values,k)); }
function loginPage() { return `<h1>Local sign in</h1><form method="post" action="/editor/login"><label>User <input name="username" autocomplete="username" required></label><label>Password <input name="password" type="password" autocomplete="current-password" required></label><button>Sign in</button></form>`; }
function menu(csrf) { return `<p><a href="/editor">Home</a> | <a href="/editor/password">Change password</a> | <a href="/editor/accounts">Accounts (admin only)</a></p><form method="post" action="/editor/logout">${hidden(csrf)}<button>Sign out</button></form>`; }

export async function createLocalEditor({ key, cert, dbPath, bootstrapAdmin, port, loginGuardOptions = {} }) {
  if (!key || !cert || !isAbsolute(dbPath || '') || !Number.isInteger(port) || port<1024 || port>65535) throw Error('Explicit local configuration required');
  const info = await lstat(dbPath); if (!info.isFile() || info.isSymbolicLink()) throw Error('Existing private test database required');
  const origin=`https://127.0.0.1:${port}`;
  const authStore=new SqliteAuthStore(dbPath);
  const auth=createAuth({store:authStore,origin});
  let service; try { service=createAtomicContentService({databasePath:dbPath,origin}); } catch(error) { authStore.close(); throw error; }
  const accounts=createAccountService({auth,store:authStore});
  try { const count=authStore.db.prepare('SELECT COUNT(*) AS n FROM auth_users').get().n;
    if(count===0) { if(!bootstrapAdmin || !Object.hasOwn(bootstrapAdmin,'username') || !Object.hasOwn(bootstrapAdmin,'password')) throw Error('Explicit local administrator bootstrap required'); await auth.createUser(bootstrapAdmin.username,bootstrapAdmin.password,['admin']); }
  } catch(e) { service.close(); authStore.close(); throw e; }
  try { authStore.startSessionCleanup(); } catch(error) { service.close(); authStore.close(); throw error; }
  let attempts=[], activeKdf=0;
  async function guardedKdf(action) {
    const now=Date.now(); attempts=attempts.filter(t=>now-t<60000);
    if(attempts.length>=30 || activeKdf>=2) throw Error('Rate limited');
    attempts.push(now); activeKdf++;
    try { return await action(); } finally { activeKdf--; }
  }
  // Convert only a strictly validated same-origin HTML form to the guard's internal JSON contract.
  // Only the actual TLS socket address is trusted; never forward client-controlled IP headers.
  const loginGuard=createLoginGuard({ ...loginGuardOptions, origin, auth:{login:(username,password)=>guardedKdf(()=>auth.login(username,password))} });
  const clearCookies = res => res.setHeader('Set-Cookie',[`${sessionName}=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0`,`${csrfCookie}=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0`]);
  const server=https.createServer({key,cert},async (req,res)=>{
    try {
      if (!['127.0.0.1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress) || req.headers.host !== `127.0.0.1:${port}`) return reply(res,403,'Forbidden');
      const url=new URL(req.url,origin); if(url.origin!==origin) return reply(res,403,'Forbidden');
      const cookies=cookieMap(req); if(!cookies) return reply(res,400,'Bad request');
      const token=cookies.get(sessionName) ?? ''; const csrf=cookies.get(csrfCookie) ?? '';
      const session=await auth.session(token);
      if(req.method==='GET' && url.pathname==='/editor/login') return reply(res,200,loginPage());
      if(req.method==='POST' && url.pathname==='/editor/login') {
        if(req.headers.origin!==origin || !/^application\/x-www-form-urlencoded(?:;|$)/i.test(req.headers['content-type'] ?? '')) return reply(res,403,'Forbidden');
        const data=await formData(req); if(!exact(data,['username','password'])) return reply(res,400,'Bad request');
        const result=await loginGuard.login({method:req.method,requestOrigin:req.headers.origin,contentType:'application/json',trustedClientIp:req.socket.remoteAddress,username:data.username,password:data.password});
        if(!result.ok) return reply(res,401,'<p>Sign in failed.</p><a href="/editor/login">Try again</a>');
        const login=result.session;
        if(token) await auth.logout(token);
        res.setHeader('Set-Cookie',[auth.sessionCookie(login.token,login.expires),`${csrfCookie}=${login.csrf}; Path=/; Secure; HttpOnly; SameSite=Strict; Expires=${new Date(login.expires).toUTCString()}`]);
        return redirect(res,'/editor');
      }
      if(!session || !session.roles.some(role=>roles.includes(role))) return reply(res,401,`<p>Sign in required.</p><a href="/editor/login">Sign in</a>`);
      if(req.method==='GET' && url.pathname==='/editor') {
        // Service authorizes editorial access; do not bypass it for listing.
        const rows=session.roles.some(role=>editorialRoles.includes(role)) ? await service.listDocuments({token},{limit:100,offset:0}) : [];
        const items=rows.map(row=>`<li>${esc(row.slug)} (${esc(row.type)}) — <a href="/editor/document?slug=${encodeURIComponent(row.slug)}&amp;locale=en">English</a> | <a href="/editor/document?slug=${encodeURIComponent(row.slug)}&amp;locale=ar">Arabic</a></li>`).join('');
        const create=session.roles.includes('editor')?`<h2>Create document</h2><p>All content requires independent review.</p><form method="post" action="/editor/create">${hidden(csrf)}<label>Slug <input name="slug" required></label><label>Type <select name="type"><option>article</option><option>service</option><option>page</option></select></label><button>Create</button></form>`:'';
        return reply(res,200,`${menu(csrf)}<h1>Documents</h1><ul>${items}</ul>${create}`);
      }
      if(req.method==='GET' && url.pathname==='/editor/password') {
        return reply(res,200,`${menu(csrf)}<h1>Change your password</h1><form method="post" action="/editor/password">${hidden(csrf)}<label>Current password <input type="password" name="currentPassword" autocomplete="current-password" required></label><label>New password <input type="password" name="newPassword" autocomplete="new-password" minlength="12" required></label><button>Change password</button></form>`);
      }
      if(req.method==='GET' && url.pathname==='/editor/accounts') {
        if(!session.roles.includes('admin')) return reply(res,403,'Forbidden');
        const users=await accounts.listUsers({token}); const events=await accounts.listEvents({token},{limit:100,offset:0});
        const accountRows=users.map(user=>`<li><strong>${esc(user.username)}</strong> — ${user.enabled?'enabled':'disabled'}; roles: ${esc(user.roles.join(', '))}
          <form method="post" action="/editor/accounts/roles">${hidden(csrf)}<input type="hidden" name="username" value="${esc(user.username)}"><label>Roles, comma separated <input name="roles" value="${esc(user.roles.join(','))}" required></label><button>Update roles</button></form>
          <form method="post" action="/editor/accounts/enabled">${hidden(csrf)}<input type="hidden" name="username" value="${esc(user.username)}"><input type="hidden" name="enabled" value="${user.enabled?'false':'true'}"><button>${user.enabled?'Disable':'Enable'}</button></form>
          <form method="post" action="/editor/accounts/revoke">${hidden(csrf)}<input type="hidden" name="username" value="${esc(user.username)}"><button>Revoke sessions</button></form>
          <form method="post" action="/editor/accounts/reset">${hidden(csrf)}<input type="hidden" name="username" value="${esc(user.username)}"><label>Your admin password <input type="password" name="currentPassword" autocomplete="current-password" required></label><label>New test password <input type="password" name="newPassword" autocomplete="new-password" minlength="12" required></label><button>Reset test password</button></form></li>`).join('');
        return reply(res,200,`${menu(csrf)}<h1>Local test accounts</h1><ul>${accountRows}</ul><h2>Create fictional test account</h2><form method="post" action="/editor/accounts/create">${hidden(csrf)}<label>Username <input name="username" required></label><label>Initial test password <input name="password" type="password" autocomplete="new-password" minlength="12" required></label><label>Roles (editor, reviewer, publisher, admin) <input name="roles" required></label><button>Create</button></form><h2>Account events</h2><pre>${esc(JSON.stringify(events,null,2))}</pre>`);
      }
      if(req.method==='GET' && url.pathname==='/editor/document') {
        if(!session.roles.some(role=>editorialRoles.includes(role))) return reply(res,403,'Forbidden');
        if(url.searchParams.getAll('slug').length!==1 || url.searchParams.getAll('locale').length!==1) return reply(res,400,'Bad request');
        const slug=url.searchParams.get('slug'),locale=url.searchParams.get('locale');
        if(!slugPattern.test(slug) || slug.length>150 || !['en','ar'].includes(locale)) return reply(res,400,'Bad request');
        let draft; try { draft=await service.getDraft({token},{slug,locale}); } catch { return reply(res,404,'Not found'); }
        const published=service.getPublished({slug,locale}); const rev=draft?.revision ?? null;
        const history=await service.listRevisions({token},{slug,locale,limit:100,offset:0});
        const common=`${hidden(csrf)}<input type="hidden" name="slug" value="${esc(slug)}"><input type="hidden" name="locale" value="${esc(locale)}">`;
        let write='';
        if(session.roles.includes('editor')) {
          const c=draft?.content ?? {title:'',summary:'',blocks:[]};
          let blockEditor, action;
          try { blockEditor=renderBlockFields(c.blocks,locale); action='/editor/save-blocks'; }
          catch { blockEditor=`<p>This draft contains content the simple editor cannot represent. Use JSON to preserve it.</p><label>Blocks JSON <textarea name="blocks" rows="18" cols="80">${esc(JSON.stringify(c.blocks,null,2))}</textarea></label>`; action='/editor/save'; }
          const heroNotice=c.hero?'<p>The current hero image is retained when saving. This editor cannot change or remove it.</p>':'';
          write=`<h2>Edit draft</h2>${heroNotice}<form method="post" action="${action}">${common}<input type="hidden" name="expectedRevision" value="${rev ?? 'none'}"><label>Title <input name="title" value="${esc(c.title)}" required></label><label>Summary <textarea name="summary">${esc(c.summary)}</textarea></label>${blockEditor}<label>Optional metadata JSON <textarea name="metadata" rows="5" cols="80">${esc(c.metadata ? JSON.stringify(c.metadata,null,2) : "")}</textarea></label><button>Save new revision</button></form>`;
        }
        const current=rev?`<input type="hidden" name="revision" value="${rev}">`:'';
        const approve=rev&&session.roles.includes('reviewer')?`<form method="post" action="/editor/approve">${common}${current}<button>Approve this revision</button></form>`:'';
        const publish=rev&&session.roles.includes('publisher')?`<form method="post" action="/editor/publish">${common}${current}<button>Publish approved revision</button></form>`:'';
        return reply(res,200,`${menu(csrf)}<h1>${esc(slug)} — ${esc(locale)}</h1><p>Draft revision: ${rev ?? 'none'}; published revision: ${published?.revision ?? 'none'}.</p><pre>${esc(JSON.stringify(draft,null,2))}</pre><h2>Revision history</h2><pre>${esc(JSON.stringify(history,null,2))}</pre>${write}${approve}${publish}`);
      }
      if(req.method!=='POST' || !url.pathname.startsWith('/editor/')) return reply(res,404,'Not found');
      if(req.headers.origin!==origin || !/^application\/x-www-form-urlencoded(?:;|$)/i.test(req.headers['content-type'] ?? '')) return reply(res,403,'Forbidden');
      const data=await formData(req); const ctx={token,csrf:data.csrf,requestOrigin:req.headers.origin};
      if(data.csrf!==csrf) return reply(res,403,'Forbidden');
      if(url.pathname==='/editor/logout') {
        if(!exact(data,['csrf'])) return reply(res,400,'Bad request');
        let authorized=null; for(const role of roles) { authorized=await auth.authorize({...ctx,role,write:true}); if(authorized)break; }
        if(!authorized) return reply(res,403,'Forbidden'); await auth.logout(token);
        clearCookies(res); return redirect(res,'/editor/login');
      }
      if(url.pathname==='/editor/password') {
        if(!exact(data,['csrf','currentPassword','newPassword'])) return reply(res,400,'Bad request');
        await guardedKdf(()=>accounts.changePassword(ctx,{currentPassword:data.currentPassword,newPassword:data.newPassword}));
        clearCookies(res); return redirect(res,'/editor/login');
      }
      if(url.pathname.startsWith('/editor/accounts/')) {
        if(url.pathname==='/editor/accounts/create') {
          if(!exact(data,['csrf','username','password','roles'])) return reply(res,400,'Bad request');
          await guardedKdf(()=>accounts.create(ctx,{username:data.username,password:data.password,roles:data.roles.split(',').map(x=>x.trim())}));
        } else if(url.pathname==='/editor/accounts/roles') {
          if(!exact(data,['csrf','username','roles'])) return reply(res,400,'Bad request');
          await accounts.setRoles(ctx,{username:data.username,roles:data.roles.split(',').map(x=>x.trim())});
        } else if(url.pathname==='/editor/accounts/enabled') {
          if(!exact(data,['csrf','username','enabled']) || !['true','false'].includes(data.enabled)) return reply(res,400,'Bad request');
          await accounts.setEnabled(ctx,{username:data.username,enabled:data.enabled==='true'});
        } else if(url.pathname==='/editor/accounts/reset') {
          if(!exact(data,['csrf','username','currentPassword','newPassword'])) return reply(res,400,'Bad request');
          await guardedKdf(()=>accounts.resetPassword(ctx,{username:data.username,currentPassword:data.currentPassword,newPassword:data.newPassword}));
          if(data.username.normalize('NFKC').trim().toLowerCase()===session.username) { clearCookies(res); return redirect(res,'/editor/login'); }
        } else if(url.pathname==='/editor/accounts/revoke') {
          if(!exact(data,['csrf','username'])) return reply(res,400,'Bad request');
          await accounts.revokeSessions(ctx,{username:data.username});
        } else return reply(res,404,'Not found');
        return redirect(res,'/editor/accounts');
      }
      if(url.pathname==='/editor/create') {
        if(!exact(data,['csrf','slug','type'])) return reply(res,400,'Bad request');
        await service.createDocument(ctx,{slug:data.slug,type:data.type}); return redirect(res,`/editor/document?slug=${encodeURIComponent(data.slug)}&locale=en`);
      }
      if(url.pathname==='/editor/save-blocks') {
        const base=['csrf','slug','locale','expectedRevision','title','summary','metadata'];
        if(!base.every(k=>Object.hasOwn(data,k)) || Object.keys(data).some(k=>!base.includes(k) && k!=='block_count' && !/^block_[0-9]+_(type|text|linkText|linkHref|after|src|alt|width|height|caption)$/.test(k))) return reply(res,400,'Bad request');
        const expectedRevision=expected(data.expectedRevision);
        let draft; try { draft=await service.getDraft({token},{slug:data.slug,locale:data.locale}); }
        catch { return reply(res,404,'Not found'); }
        if((draft?.revision ?? null)!==expectedRevision) return reply(res,409,'Conflict. Reload and check the current state before retrying.');
        try { renderBlockFields(draft?.content.blocks ?? [],data.locale); } catch { return reply(res,409,'This draft requires the JSON editor. Reload before saving.'); }
        const blockFields=Object.fromEntries(Object.entries(data).filter(([key])=>key==='block_count' || key.startsWith('block_')));
        let content;try { content={title:data.title,summary:data.summary,blocks:parseBlockFields(blockFields)}; if(data.metadata.trim())content.metadata=JSON.parse(data.metadata); if(draft?.content.hero)content.hero=draft.content.hero; } catch { return reply(res,400,'Invalid block fields'); }
        await service.saveDraft(ctx,{slug:data.slug,locale:data.locale,content,expectedRevision});
      } else if(url.pathname==='/editor/save') {
        if(!exact(data,['csrf','slug','locale','expectedRevision','title','summary','blocks','metadata'])) return reply(res,400,'Bad request');
        const expectedRevision=expected(data.expectedRevision);
        let draft; try { draft=await service.getDraft({token},{slug:data.slug,locale:data.locale}); }
        catch { return reply(res,404,'Not found'); }
        if((draft?.revision ?? null)!==expectedRevision) return reply(res,409,'Conflict. Reload and check the current state before retrying.');
        let content;try{content={title:data.title,summary:data.summary,blocks:JSON.parse(data.blocks)};if(data.metadata.trim())content.metadata=JSON.parse(data.metadata);if(draft?.content.hero)content.hero=draft.content.hero;}catch{return reply(res,400,'Invalid JSON');}
        await service.saveDraft(ctx,{slug:data.slug,locale:data.locale,content,expectedRevision});
      } else if(url.pathname==='/editor/approve' || url.pathname==='/editor/publish') {
        if(!exact(data,['csrf','slug','locale','revision'])) return reply(res,400,'Bad request');
        const input={slug:data.slug,locale:data.locale,revision:integer(data.revision)};
        if(url.pathname.endsWith('approve')) await service.approve(ctx,input); else await service.publish(ctx,input);
      } else return reply(res,404,'Not found');
      return redirect(res,`/editor/document?slug=${encodeURIComponent(data.slug)}&locale=${encodeURIComponent(data.locale)}`);
    } catch(e) {
      const status=e?.message==='Rate limited' ? 429 : e?.code==='CONFLICT' || e?.message==='Cannot disable or demote last admin' ? 409 : e?.code==='NOT_FOUND'?404 : e?.code==='INVALID' || /^Invalid /.test(e?.message ?? '') ? 400 : e?.code==='FORBIDDEN'||e?.message==='Forbidden'?403:500;
      if(!res.destroyed) reply(res,status,status===409?'Conflict. Reload and check the current state before retrying.':status===500?'Local prototype error.':'Request rejected.');
    }
  });
  return { server, closeStore:()=>{service.close();authStore.close();} };
}
async function main() {
  const {CMS_EDITOR_KEY:keyPath,CMS_EDITOR_CERT:certPath,CMS_EDITOR_DB:dbPath,CMS_EDITOR_BOOTSTRAP:bootstrapPath,CMS_EDITOR_PORT:portText}=process.env;
  if (![keyPath,certPath,dbPath].every(p=>p && isAbsolute(p)) || (bootstrapPath && !isAbsolute(bootstrapPath)) || !/^\d+$/.test(portText ?? '')) throw Error('Explicit absolute local configuration required');
  const root=await realpath(tmpdir());
  for(const p of [keyPath,certPath,...(bootstrapPath?[bootstrapPath]:[])]) {
    const st=await lstat(p); const actual=await realpath(p);
    if(!st.isFile() || st.isSymbolicLink() || !actual.startsWith(root+sep)) throw Error('Test files must be regular files in local temporary storage');
    if ((p===keyPath || p===bootstrapPath) && ((st.mode & 0o077)!==0 || st.uid!==process.getuid())) throw Error('Private files must be owned by the current user and owner-only');
  }
  for (const p of [dbPath]) {
    const parent=await realpath(dirname(p)); if(parent!==root && !parent.startsWith(root+sep)) throw Error('Databases must be in local temporary storage');
    const parentStat=await lstat(parent); if((parentStat.mode & 0o077)!==0 || parentStat.uid!==process.getuid()) throw Error('Database directory must be private');
    try { const file=await open(p,'wx',0o600);await file.close(); }
    catch(error) { if(error.code!=='EEXIST') throw error; const st=await lstat(p); if(!st.isFile() || st.isSymbolicLink() || (st.mode & 0o077)!==0 || st.uid!==process.getuid()) throw Error('Database must be private'); }
  }
  const opts={key:await readFile(keyPath),cert:await readFile(certPath),dbPath,bootstrapAdmin:bootstrapPath?JSON.parse(await readFile(bootstrapPath,'utf8')):null,port:Number(portText)};
  const {server,closeStore}=await createLocalEditor(opts);
  server.on('close',closeStore);
  server.listen(opts.port,'127.0.0.1',()=>console.log('Local-only fictional CMS editor listening on loopback.'));
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) main().catch(()=>{console.error('Local prototype configuration failed.');process.exitCode=1;});
