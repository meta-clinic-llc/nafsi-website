import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLoginGuard } from './login-guard.mjs';
const base={method:'POST',requestOrigin:'https://audit.example',contentType:'application/json',trustedClientIp:'192.0.2.1',username:'alice',password:'wrong'};
const failure={ok:false};
const create=(opts={})=>createLoginGuard({auth:{login:async()=>null},origin:'https://audit.example',windowMs:1000,...opts});

test('request policy and uniform generic failures do not disclose account presence', async()=>{
 let called=0;const guard=create({auth:{login:async()=>{called++;return null;}}});
 for(const req of [base,{...base,username:'unknown-user'},{...base,username:'none'},{...base,method:'GET'},{...base,requestOrigin:'https://other.example'},{...base,contentType:'text/plain'},{...base,trustedClientIp:'fake'},{...base,password:'a'.repeat(1025)}]) assert.deepEqual(await guard.login(req),failure);
 assert.equal(called,3);
});

test('fixed window per account and IP expires, normalizes identities, never permanent lockout', async()=>{
 let time=1000,calls=0;
 const guard=create({now:()=>time,accountLimit:2,ipLimit:10,auth:{login:async()=>{calls++;return null;}}});
 for(const ip of ['192.0.2.1','192.0.2.2','192.0.2.3']) assert.deepEqual(await guard.login({...base,username:' ALICE ',trustedClientIp:ip}),failure);
 assert.equal(calls,2);
 time=1999;await guard.login(base);assert.equal(calls,2);
 time=2000;await guard.login(base);assert.equal(calls,3);
 let ipCalls=0; const perIp=create({now:()=>time,ipLimit:2,auth:{login:async()=>{ipCalls++;return null;}}});
 for(const name of ['alice','bob','carl']) await perIp.login({...base,username:name});
 assert.equal(ipCalls,2);
 time=3000; await perIp.login({...base,username:'dana'});assert.equal(ipCalls,3);
});

test('record cap bounds memory and fails closed until expired entries are removed',async()=>{
 let time=0,calls=0;const guard=create({now:()=>time,maxRecords:2,accountLimit:5,ipLimit:5,auth:{login:async()=>{calls++;return null;}}});
 for(let i=1;i<=1000;i++) await guard.login({...base,username:`user${i}`,trustedClientIp:`192.0.2.${i%250+1}`});
 assert.equal(calls,2);assert.deepEqual(guard.stats(),{active:0,accountRecords:2,ipRecords:2});
 time=1000;await guard.login({...base,username:'fresh'});assert.equal(calls,3);
 assert.equal(guard.stats().accountRecords,1);
});

test('parallel checks bound scrypt work, preserve independent IP/account slots, and release on errors',async()=>{
 let ongoing=0,max=0;const release=[];
 const guard=create({maxConcurrent:2,auth:{login:async()=>{ongoing++;max=Math.max(max,ongoing);try{return await new Promise((resolve,reject)=>release.push({resolve,reject}));}finally{ongoing--;}}}});
 const a=guard.login(base);
 const sameIp=await guard.login({...base,username:'bob'});
 const sameAccount=await guard.login({...base,trustedClientIp:'192.0.2.2'});
 const b=guard.login({...base,username:'bob',trustedClientIp:'192.0.2.2'});
 const full=await guard.login({...base,username:'charlie',trustedClientIp:'192.0.2.3'});
 assert.deepEqual(sameIp,failure);assert.deepEqual(sameAccount,failure);assert.deepEqual(full,failure);
 assert.equal(guard.stats().active,2); assert.equal(max,2);
 release[0].resolve(null);release[1].reject(new Error('internal'));assert.deepEqual(await a,failure);assert.deepEqual(await b,failure);
 assert.equal(guard.stats().active,0);
 const c=guard.login({...base,username:'charlie',trustedClientIp:'192.0.2.3'});release[2].resolve({token:'fake'});assert.equal((await c).ok,true);
});

test('equivalent IPv6 forms share one limit',async()=>{
 let calls=0;const guard=create({ipLimit:1,auth:{login:async()=>{calls++;return null;}}});
 await guard.login({...base,trustedClientIp:'2001:db8::1'});await guard.login({...base,username:'other',trustedClientIp:'2001:0db8:0:0:0:0:0:1'});
 assert.equal(calls,1);
});


test('IPv4 and IPv4-mapped IPv6 share a rate limit',async()=>{
 let calls=0;const guard=create({ipLimit:1,auth:{login:async()=>{calls++;return null;}}});
 await guard.login({...base,trustedClientIp:'192.0.2.1'});await guard.login({...base,username:'other',trustedClientIp:'::ffff:192.0.2.1'});
 assert.equal(calls,1);
});

test('real authentication has identical failed response for known and unknown users', async()=>{
 const { createAuth,MemoryAuthStore }=await import('./auth.mjs');
 const auth=createAuth({store:new MemoryAuthStore(),origin:'https://audit.example'});
 await auth.createUser('alice','a long example test password',['editor']);
 const guard=create({auth,accountLimit:4});
 assert.deepEqual(await guard.login(base),failure);
 assert.deepEqual(await guard.login({...base,username:'unknown-user'}),failure);
 const success=await guard.login({...base,password:'a long example test password'});
 assert.equal(success.ok,true);assert.ok(success.session.token);assert.ok(success.session.csrf);
});
