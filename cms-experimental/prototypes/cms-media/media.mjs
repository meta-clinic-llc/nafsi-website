// Local-only experimental media boundary. No HTTP handlers or public file server.
import sharp from 'sharp';
import { DatabaseSync } from 'node:sqlite';
import { constants, lstatSync, fstatSync, realpathSync, openSync, readFileSync, closeSync } from 'node:fs';
import { writeFile, unlink } from 'node:fs/promises';
import { join, isAbsolute } from 'node:path';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

const MAX_INPUT=5*1024*1024, MAX_OUTPUT=8*1024*1024, MAX_DIM=4096, MAX_PIXELS=12_000_000;
const TOKEN=/^[A-Za-z0-9_-]{43}$/, ID=/^[a-f0-9]{32}$/;
const hash=value=>createHash('sha256').update(value).digest();
function fail(message='Invalid media') { throw Error(message); }
function detect(b) {
  if(b.length>=8 && b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return 'png';
  if(b.length>=3 && b[0]===255 && b[1]===216 && b[2]===255) return 'jpeg';
  if(b.length>=12 && b.toString('ascii',0,4)==='RIFF' && b.toString('ascii',8,12)==='WEBP') return 'webp';
  if(b.length>=16 && b.toString('ascii',4,8)==='ftyp') {
    const box=b.readUInt32BE(0); if(box<16 || box>b.length || box>4096 || box%4!==0) return null;
    const brands=[b.toString('ascii',8,12)];for(let i=16;i+4<=box;i+=4) brands.push(b.toString('ascii',i,i+4));
    if(brands.includes('avif')) return 'avif';
  }
  return null;
}
function contextValue(ctx) {
  if(!ctx || typeof ctx!=='object' || Array.isArray(ctx) || Object.keys(ctx).sort().join(',')!=='csrf,requestOrigin,token' ||
    !TOKEN.test(ctx.token ?? '') || !TOKEN.test(ctx.csrf ?? '') || typeof ctx.requestOrigin!=='string') fail('Forbidden');
}
export function createMediaStore({databasePath, directory, origin}) {
  if(!isAbsolute(databasePath||'') || !isAbsolute(directory||'') || typeof origin!=='string') fail('Invalid configuration');
  let url;try {url=new URL(origin);} catch {fail('Invalid configuration');}
  if(url.protocol!=='https:' || url.origin!==origin || url.username || url.password) fail('Invalid configuration');
  const dir=lstatSync(directory), file=lstatSync(databasePath);
  if(!dir.isDirectory() || dir.isSymbolicLink() || (dir.mode&0o077)!==0 || dir.uid!==process.getuid() ||
    !file.isFile() || file.isSymbolicLink() || (file.mode&0o077)!==0 || file.uid!==process.getuid()) fail('Invalid configuration');
  const root=realpathSync(directory); const db=new DatabaseSync(databasePath);
  try {
    const users=db.prepare('PRAGMA table_info(auth_users)').all().map(x=>x.name), sessions=db.prepare('PRAGMA table_info(auth_sessions)').all().map(x=>x.name);
    if(!['username','roles','enabled','version'].every(x=>users.includes(x)) || !['token_hash','username','csrf_hash','expires','user_version'].every(x=>sessions.includes(x))) fail('Invalid configuration');
    db.exec(`PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS cms_media (
      id TEXT PRIMARY KEY, mime TEXT NOT NULL, size INTEGER NOT NULL, sha256 TEXT NOT NULL,
      width INTEGER NOT NULL, height INTEGER NOT NULL, alt TEXT NOT NULL, actor TEXT NOT NULL, created_at TEXT NOT NULL
    );`);
  } catch(e) {db.close();throw e;}
  let active=0;
  function authorize(ctx, roles) {
    contextValue(ctx);
    const row=db.prepare(`SELECT s.username,s.csrf_hash,s.expires,s.user_version,u.enabled,u.version,u.roles
      FROM auth_sessions s JOIN auth_users u ON u.username=s.username WHERE s.token_hash=?`).get(hash(ctx.token).toString('hex'));
    if(!row || !row.enabled || row.version!==row.user_version || row.expires<=Date.now() || !timingSafeEqual(hash(ctx.requestOrigin),hash(origin))) fail('Forbidden');
    const expected=Buffer.from(row.csrf_hash);if(expected.length!==32 || !timingSafeEqual(expected,hash(ctx.csrf))) fail('Forbidden');
    let current;try {current=JSON.parse(row.roles);} catch {fail('Forbidden');}
    if(!Array.isArray(current) || !roles.some(x=>current.includes(x))) fail('Forbidden');return row.username;
  }
  async function upload(ctx,input) {
    const actor=authorize(ctx,['editor']);
    if(!input || typeof input!=='object' || Array.isArray(input) || Object.keys(input).sort().join(',')!=='alt,bytes') fail();
    const {bytes,alt}=input;
    if(!Buffer.isBuffer(bytes) || bytes.length<12 || bytes.length>MAX_INPUT || typeof alt!=='string' || !alt.trim() || alt.length>500 || /[\u0000-\u001f\u007f]/u.test(alt)) fail();
    const source=detect(bytes);if(!source) fail();
    if(active>=2) fail('Busy');active++;
    let output,info;
    try {
      const image=sharp(bytes,{failOn:'warning',limitInputPixels:MAX_PIXELS,animated:true,sequentialRead:true});
      const meta=await image.metadata();
      if((source==='avif' ? meta.format!=='heif' || meta.compression!=='av1' : meta.format!==source) ||
        !meta.width || !meta.height || meta.width>MAX_DIM || meta.height>MAX_DIM || meta.width*meta.height>MAX_PIXELS || (meta.pages??1)!==1) fail();
      ({data:output,info}=await image.rotate().webp({quality:82}).toBuffer({resolveWithObject:true}));
      if(info.width>MAX_DIM || info.height>MAX_DIM || info.width*info.height>MAX_PIXELS || output.length>MAX_OUTPUT) fail();
    } catch {fail();} finally {active--;}
    const id=randomBytes(16).toString('hex'), path=join(root,`${id}.webp`), sha256=hash(output).toString('hex');
    await writeFile(path,output,{flag:'wx',mode:0o600});
    try {
      db.exec('BEGIN IMMEDIATE');
      try {
        const commitActor=authorize(ctx,['editor']);if(commitActor!==actor) fail('Forbidden');
        db.prepare('INSERT INTO cms_media (id,mime,size,sha256,width,height,alt,actor,created_at) VALUES (?,?,?,?,?,?,?,?,?)')
          .run(id,'image/webp',output.length,sha256,info.width,info.height,alt,actor,new Date().toISOString());
        db.exec('COMMIT');
      } catch(e) { db.exec('ROLLBACK');throw e; }
    } catch(e) {await unlink(path).catch(()=>{});throw e;}
    return {id,src:`/media/${id}.webp`,mime:'image/webp',size:output.length,sha256,width:info.width,height:info.height,alt};
  }
  function read(ctx,id) {
    authorize(ctx,['editor','reviewer','publisher','admin']);if(!ID.test(id ?? '')) fail();
    const row=db.prepare('SELECT id,mime,size,sha256,width,height,alt FROM cms_media WHERE id=?').get(id);if(!row) fail('Not found');
    const path=join(root,`${id}.webp`); let fd;
    try {
      fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW);const st=fstatSync(fd);if(!st.isFile() || st.size!==row.size || st.size>MAX_OUTPUT) fail('Media unavailable');
      const bytes=readFileSync(fd);if(bytes.length!==row.size || hash(bytes).toString('hex')!==row.sha256) fail('Media unavailable');
      return {metadata:{...row,src:`/media/${id}.webp`},bytes};
    } finally {if(fd!==undefined)closeSync(fd);}
  }
  return Object.freeze({upload,read,close:()=>db.close()});
}
