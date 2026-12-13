// Use a separate production directory for each iteration. Only bind to loopback.
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
const [mode, id = '1', port = '3351'] = process.argv.slice(2);
if (!/^\d{1,3}$/.test(id) || !/^\d{4,5}$/.test(port) || +port>65535) throw Error('Expected build number and local port');
const dir = '.next-home-v' + id;
const out = 'verification/home-review/v' + id;
const env = { ...process.env, PATH: dirname(process.execPath) + ':' + process.env.PATH, NEXT_DIST_DIR: dir, NEXT_TELEMETRY_DISABLED: '1', NAFSI_LOCAL_URL: 'http://127.0.0.1:' + port };
await mkdir(out, {recursive:true});
async function run(cmd,args) {
  const proc = spawn(cmd, args, { stdio:'inherit', env });
  const stop = () => proc.kill('SIGTERM');
  process.on('SIGTERM',stop);
  process.on('SIGINT',stop);
  const code = await new Promise((resolve,reject)=>{proc.on('exit',resolve);proc.on('error',reject)});
  process.off('SIGTERM',stop);
  process.off('SIGINT',stop);
  if(code) throw Error(cmd+' '+args[0]+' failed '+code);
}
if(mode==='build'||mode==='preview') await run('npm',['run','build']);
if(mode==='serve'||mode==='preview') await run(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',port]);
if(mode==='verify'){
  let failed = false;
  for(const check of ['native-architecture','public-acceptance','seo-http']) {
    try {await run(process.execPath,['tools/verify/'+check+'.mjs',out+'/'+check+'.json']);}
    catch(error){console.error(error);failed=true;}
  }
  if (failed) process.exitCode = 1;
}
if(mode==='browser') await run(process.execPath,['--test','--test-concurrency=1','tools/verify/native-home-browser.test.mjs','tools/verify/native-article-share-browser.test.mjs']);
