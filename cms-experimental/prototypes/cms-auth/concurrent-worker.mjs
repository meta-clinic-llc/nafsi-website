import { SqliteAuthStore } from './sqlite-store.mjs';
let text=''; for await (const chunk of process.stdin) text+=chunk;
const value=JSON.parse(text); const store=new SqliteAuthStore(value.db);
try { store.setRoles(value.target,value.roles,value.principal); process.stdout.write('ok'); }
finally { store.close(); }
