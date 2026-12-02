import assert from 'node:assert/strict';
import { mkdtemp, mkdir, open, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { SqliteAuthStore } from '../cms-auth/sqlite-store.mjs';
import { createAuth } from '../cms-auth/auth.mjs';
import { createAccountService } from '../cms-auth/account-service.mjs';
import { createMediaStore } from './media.mjs';
const dir=await mkdtemp(join(tmpdir(),'cms-media-test-'));let store,media;
try {
 const dbPath=join(dir,'test.sqlite'),mediaDir=join(dir,'media');await mkdir(mediaDir,{mode:0o700});const f=await open(dbPath,'wx',0o600);await f.close();
 store=new SqliteAuthStore(dbPath);const origin='https://local.invalid',auth=createAuth({store,origin}),accounts=createAccountService({auth,store});
 await auth.createUser('admin','fictional-admin-password',['admin']);const adminLogin=await auth.login('admin','fictional-admin-password');
 const ctx=x=>({token:x.token,csrf:x.csrf,requestOrigin:origin});const admin=ctx(adminLogin);
 await accounts.create(admin,{username:'editor',password:'fictional-editor-password',roles:['editor']});
 const editor=ctx(await auth.login('editor','fictional-editor-password'));
 media=createMediaStore({databasePath:dbPath,directory:mediaDir,origin});
 const source=sharp({create:{width:13,height:11,channels:3,background:'#135797'}});
 const images={};for(const format of ['png','jpeg','webp','avif'])images[format]=await source.clone().toFormat(format).toBuffer();
 await assert.rejects(media.upload(admin,{bytes:images.png,alt:'Sample'}),/Forbidden/);
 await assert.rejects(media.upload({...editor,csrf:'x'},{bytes:images.png,alt:'Sample'}),/Forbidden/);
 await assert.rejects(media.upload({...editor,requestOrigin:'https://evil.example'},{bytes:images.png,alt:'Sample'}),/Forbidden/);
 for(const [format,bytes] of Object.entries(images)) {
   const result=await media.upload(editor,{bytes,alt:`Fictional ${format}`});
   assert.match(result.id,/^[a-f0-9]{32}$/);assert.equal(result.src,`/media/${result.id}.webp`);assert.equal(result.mime,'image/webp');
   assert.equal(result.width,13);assert.equal(result.height,11);
   const out=media.read(editor,result.id);assert.equal(out.metadata.sha256,result.sha256);assert.equal((await sharp(out.bytes).metadata()).format,'webp');
   assert.equal(out.bytes.includes(Buffer.from('<script>')),false);
 }
 const exifBytes=await source.clone().jpeg().withExif({IFD0:{ImageDescription:'fictional secret marker'}}).toBuffer();
 const clean=await media.upload(editor,{bytes:exifBytes,alt:'Metadata stripping'});
 const cleanBytes=media.read(editor,clean.id).bytes,cleanMetadata=await sharp(cleanBytes).metadata();
 assert.equal(cleanMetadata.exif,undefined);assert.equal(cleanMetadata.xmp,undefined);assert.equal(cleanBytes.includes(Buffer.from('fictional secret marker')),false);
 const polyglot=Buffer.concat([images.png,Buffer.from('<script>evil()</script>')]);
 try {const result=await media.upload(editor,{bytes:polyglot,alt:'Polyglot'});const sanitized=media.read(editor,result.id).bytes;assert.equal(sanitized.includes(Buffer.from('<script>')),false);}
 catch(error) {assert.match(error.message,/Invalid media/);}
 for(const invalid of [Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),Buffer.from('GIF89a fake'),images.png.subarray(0,20),Buffer.alloc(5*1024*1024+1),Buffer.from('RIFFaaaaWEBPbroken')]) await assert.rejects(media.upload(editor,{bytes:invalid,alt:'x'}),/Invalid media/);
 // Construct a tiny animation in memory from the synthetic still image; no image fixture is stored.
 function chunk(tag,payload) {const header=Buffer.alloc(8);header.write(tag,0,4,'ascii');header.writeUInt32LE(payload.length,4);return Buffer.concat([header,payload,payload.length%2?Buffer.alloc(1):Buffer.alloc(0)]);}
 const canvas=Buffer.alloc(10);canvas[0]=2;canvas.writeUIntLE(12,4,3);canvas.writeUIntLE(10,7,3);
 const frame=Buffer.alloc(16);frame.writeUIntLE(12,6,3);frame.writeUIntLE(10,9,3);frame.writeUIntLE(100,12,3);
 const contents=Buffer.concat([Buffer.from('WEBP'),chunk('VP8X',canvas),chunk('ANIM',Buffer.alloc(6)),chunk('ANMF',Buffer.concat([frame,images.webp.subarray(12)])),chunk('ANMF',Buffer.concat([frame,images.webp.subarray(12)]))]);
 const riff=Buffer.alloc(8);riff.write('RIFF');riff.writeUInt32LE(contents.length,4);const animated=Buffer.concat([riff,contents]);
 assert.equal((await sharp(animated,{animated:true}).metadata()).pages,2);
 await assert.rejects(media.upload(editor,{bytes:animated,alt:'Animation'}),/Invalid media/);
 await assert.rejects(media.upload(editor,{bytes:images.png,alt:''}),/Invalid media/);
 await assert.rejects(media.upload(editor,{bytes:images.png,alt:'x',filename:'../../unsafe'}),/Invalid media/);
 await assert.rejects(media.upload(editor,{bytes:await sharp({create:{width:5000,height:2,channels:3,background:'red'}}).png().toBuffer(),alt:'x'}),/Invalid media/);
 assert.throws(()=>media.read(editor,'../../etc/passwd'),/Invalid media/);
 const target=await media.upload(editor,{bytes:images.png,alt:'Integrity check'});await writeFile(join(mediaDir,`${target.id}.webp`),Buffer.alloc(target.size,42));assert.throws(()=>media.read(editor,target.id),/Media unavailable/);
 const before=(await readdir(mediaDir)).length;
 const large=await sharp({create:{width:1800,height:1800,channels:3,background:'red'}}).png().toBuffer();
 const pending=media.upload(editor,{bytes:large,alt:'Revocation check'});
 await accounts.setEnabled(admin,{username:'editor',enabled:false});await assert.rejects(pending,/Forbidden/);
 assert.equal((await readdir(mediaDir)).length,before);
 assert.throws(()=>media.read(editor,target.id),/Forbidden/);
 const raw=await readFile(dbPath);assert.equal(raw.includes(Buffer.from('fictional-editor-password')),false);
 console.log('PASS: PNG/JPEG/WebP/AVIF decode and sanitizing re-encode, bounds, path/CSRF/role checks, digest integrity, revoked-session race');
} finally {if(media)media.close();if(store)store.close();await rm(dir,{recursive:true,force:true});}
