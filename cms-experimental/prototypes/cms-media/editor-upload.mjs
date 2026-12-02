// Experimental HTTPS loopback adapter for Node IncomingMessage/ServerResponse.
// It does not register itself on any server; callers must explicitly wire this handler.
import { createHash, timingSafeEqual } from 'node:crypto';
const MAX_BYTES=5*1024*1024, TOKEN=/^[A-Za-z0-9_-]{43}$/;
const digest=value=>createHash('sha256').update(value).digest();
function cookies(req) {
  const result=new Map();
  for(const field of (req.headers.cookie??'').split(';')) {const part=field.trim(),index=part.indexOf('=');if(index<1)continue;const name=part.slice(0,index);if(result.has(name))return null;result.set(name,part.slice(index+1));}
  return result;
}
function unique(req,names) {
  const seen=new Set();for(let i=0;i<req.rawHeaders.length;i+=2){const k=req.rawHeaders[i].toLowerCase();if(names.has(k)){if(seen.has(k))return false;seen.add(k);}}
  return true;
}
function reply(res,status,data) {
  if(res.destroyed || res.headersSent)return;
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow','Connection':'close'});
  res.end(JSON.stringify(data));
}
export function createLocalUploadHandler({auth,media,origin,timeoutMs=10000,maxActive=2}) {
  if(!auth || typeof auth.authorize!=='function' || !media || typeof media.upload!=='function' || !Number.isInteger(timeoutMs) || timeoutMs<100 || timeoutMs>60000 || !Number.isInteger(maxActive) || maxActive<1 || maxActive>2) throw Error('Invalid configuration');
  const parsed=new URL(origin);
  if(parsed.protocol!=='https:' || parsed.hostname!=='127.0.0.1' || parsed.origin!==origin || parsed.username || parsed.password) throw Error('Expected local HTTPS origin');
  let active=0;
  return async function handle(req,res) {
    const deny=(status)=>reply(res,status,{error:'Request rejected'});
    try {
      if(req.method!=='POST' || req.url!=='/editor/media' || req.headers.host!==parsed.host || !['127.0.0.1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) return deny(403);
      if(!unique(req,new Set(['host','origin','content-type','content-length','content-encoding','cookie','x-csrf-token','x-image-alt']))) return deny(400);
      if(req.headers.origin!==origin || req.headers['content-type']!=='application/octet-stream' || req.headers['content-encoding'] || req.headers['transfer-encoding']) return deny(403);
      const len=req.headers['content-length'];if(typeof len!=='string' || !/^[1-9][0-9]{0,7}$/.test(len)) return deny(411);
      const length=Number(len);if(length<12 || length>MAX_BYTES) return deny(413);
      const jar=cookies(req), token=jar?.get('__Host-nafsi-cms'), csrfCookie=jar?.get('__Host-nafsi-cms-csrf'), csrf=req.headers['x-csrf-token'];
      if(!TOKEN.test(token??'') || !TOKEN.test(csrfCookie??'') || !TOKEN.test(csrf??'') || !timingSafeEqual(digest(csrfCookie),digest(csrf))) return deny(403);
      let alt;try {const raw=req.headers['x-image-alt']; if(typeof raw!=='string' || raw.length>2000) return deny(400);alt=decodeURIComponent(raw);}catch{return deny(400);}
      if(!alt.trim() || alt.length>500 || /[\u0000-\u001f\u007f]/u.test(alt)) return deny(400);
      const context={token,csrf,requestOrigin:req.headers.origin};
      if(!await auth.authorize({...context,role:'editor',write:true})) return deny(403);
      if(active>=maxActive) return deny(429);active++;
      let bytes;
      try {
        let total=0;const chunks=[];const timer=setTimeout(()=>req.destroy(Error('Body timeout')),timeoutMs);
        try {for await(const chunk of req){total+=chunk.length;if(total>length || total>MAX_BYTES) {req.destroy();return;}chunks.push(chunk);}}
        finally {clearTimeout(timer);}
        if(total!==length)return deny(400);bytes=Buffer.concat(chunks,total);
        const record=await media.upload(context,{bytes,alt});return reply(res,201,record);
      } finally {active--;}
    } catch(error) {
      const status=error?.message==='Forbidden'?403:error?.message==='Busy'?429:error?.message==='Invalid media'?400:500;
      return deny(status);
    }
  };
}
