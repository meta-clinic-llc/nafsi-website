import { createAtomicContentService } from './atomic-content-service.mjs';
let service;
process.on('message', message => {
  if(message.type==='init') {
    try { service=createAtomicContentService({databasePath:message.db,origin:message.origin}); process.send({type:'ready'}); }
    catch(error) { process.send({type:'error',message:error.message}); }
  }
  if(message.type==='run') {
    try { service[message.operation](message.context,message.input); process.send({type:'result',outcome:'ok'}); }
    catch(error) { process.send({type:'result',outcome:error.message}); }
    finally { service?.close(); process.disconnect(); }
  }
});
