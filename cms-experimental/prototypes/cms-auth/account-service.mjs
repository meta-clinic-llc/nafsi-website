// Private server-only account management facade. Never expose auth/store to HTTP callers.
import { createHash } from 'node:crypto';
const exact = (x, keys) => x && typeof x === 'object' && !Array.isArray(x) && Object.getPrototypeOf(x) === Object.prototype && keys.every(k => Object.hasOwn(x,k)) && Object.keys(x).length === keys.length;
function validate(x, keys) { if (!exact(x, keys)) throw new Error('Invalid request'); }
export function createAccountService({ auth, store }) {
  if (!auth || !store) throw new Error('Missing dependencies');
  async function admin(context, write) {
    validate(context, write ? ['token','csrf','requestOrigin'] : ['token']);
    const principal = await auth.authorize({ ...context, role:'admin', write });
    if (!principal) throw new Error('Forbidden');
    return { actor:principal.username, sessionKey:createHash('sha256').update(context.token,'utf8').digest('hex') };
  }
  return Object.freeze({
    async create(context, input) {
      validate(input,['username','password','roles']);
      const principal = await admin(context,true);
      return auth.createUser(input.username,input.password,input.roles,principal);
    },
    async setEnabled(context, input) {
      validate(input,['username','enabled']); const principal=await admin(context,true);
      return store.setEnabled(input.username,input.enabled,principal);
    },
    async setRoles(context, input) {
      validate(input,['username','roles']); const principal=await admin(context,true);
      return store.setRoles(input.username,input.roles,principal);
    },
    async revokeSessions(context, input) {
      validate(input,['username']); const principal=await admin(context,true);
      return store.revokeUserSessions(input.username,principal);
    },
    async changePassword(context, input) {
      validate(context,['token','csrf','requestOrigin']); validate(input,['currentPassword','newPassword']);
      return auth.changePassword(context,input);
    },
    async resetPassword(context, input) {
      validate(context,['token','csrf','requestOrigin']); validate(input,['username','currentPassword','newPassword']);
      return auth.resetPassword(context,input);
    },
    async listEvents(context, input) {
      validate(input,['limit','offset']);
      const principal=await admin(context,false);
      return store.listEvents(principal,input);
    },
    async listUsers(context) {
      const principal=await admin(context,false);
      return store.listUsers(principal);
    },
  });
}
