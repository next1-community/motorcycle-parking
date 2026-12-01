import test from 'node:test';
import assert from 'node:assert/strict';
import {canViewReleaseHistory,mountReleaseHistory,APP_VERSION} from './release-history.mjs';
test('only system administrators can open release history',()=>{
 assert.equal(canViewReleaseHistory('system_admin'),true);
 for(const role of ['manager','committee','security',null,undefined,'SYSTEM_ADMIN'])assert.equal(canViewReleaseHistory(role),false);
 assert.match(APP_VERSION,/^\d+\.\d+\.\d+-rc\.\d+$/);
});
test('denied roles never request release data',async()=>{
 for(const role of ['manager','committee','security',null]){
  const calls=[],content={setAttribute(){}};
  await mountReleaseHistory({isConnected:true,querySelector:selector=>selector==='[data-release-content]'?content:null},async name=>{calls.push(name);return role;});
  assert.deepEqual(calls,['my_role']);assert.match(content.textContent,/僅供系統管理員/);
 }
});
test('server authorization rejection is shown even when client role is admin',async()=>{
 const content={setAttribute(){}};
 await mountReleaseHistory({isConnected:true,querySelector:selector=>selector==='[data-release-content]'?content:null},async name=>{if(name==='my_role')return 'system_admin';throw Error('權限已撤銷');});
 assert.equal(content.textContent,'權限已撤銷');
});
