import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {isPreparationRoute,allowsRpc,preparationTitle} from './release-policy.mjs';
const source=fs.readFileSync(new URL('./app.js',import.meta.url),'utf8');
test('all unprovisioned modules use preparation routes',()=>{
 for(const view of ['finance','accounts']){
  assert.ok(isPreparationRoute('#/home?view='+view));
  assert.notEqual(preparationTitle('#/home?view='+view),'社區服務');
 }
 assert.equal(isPreparationRoute('#/home'),false);
});
test('released application RPCs are allowed while lottery mutations stay closed',()=>{
 for(const name of ['snapshot','history','registration_info','application_get','application_submit','application_list','application_review','application_assist','release_history'])assert.equal(allowsRpc(name),true);
 for(const name of ['admin','register','issue_registration_code','my_role','save_account'])assert.equal(allowsRpc(name),false);
});
function renderer(hash,admin=true,role="manager"){
 let s=source.replace(/^import .*;$/gm,'').replace("const {config} = await import('./config.js');","const config={url:'https://invalid.example',key:'fixture'};");
 s=s.replaceAll('import.meta.url',JSON.stringify('https://example.test/app.js'));
 s=s.slice(0,s.indexOf("window.addEventListener('resize',fitParkingMap)"));
 s+='\nstate={is_admin:'+admin+',event:{phase:"registration"},registrations:[],lots:[]};session=identity;homeRole=role;globalThis.result=homeView();';
 const noop=()=>{},storage={getItem:()=>null,setItem:noop,removeItem:noop};
 const login=fs.readFileSync(new URL('./login-screen.mjs',import.meta.url),'utf8');
 s=login.slice(login.indexOf('export function loginView'),login.indexOf('export function bindAccess')).replace('export ','')+s;
 const context={role,identity:admin?{}:null,guardShell:'lookup-panel',peopleShell:()=>'people-panel',location:{hash,pathname:'/'},document:{querySelector:()=>null,addEventListener:noop},window:{addEventListener:noop},localStorage:storage,sessionStorage:storage,setInterval:noop,setTimeout:noop,BroadcastChannel:class{postMessage(){}},URLSearchParams,URL,isPreparationRoute,preparationTitle,allowsRpc};
 vm.runInNewContext(s,context);return context.result;
}
test('authorized unavailable pages render notices, not data widgets',()=>{
 for(const view of ['finance','accounts']){
  const html=renderer('#/home?view='+view);
  assert.match(html,/功能準備中/);assert.doesNotMatch(html,/id="(?:finance|vendors|rulesReader)"/);
 }
});
test('unauthorized module route still requires login',()=>assert.match(renderer('#/home?view=finance',false),/loginForm/));
test('home retains platform layout and calendar column',()=>{
 const html=renderer('#/home');assert.match(html,/NEXT1 社區管理平台/);assert.match(html,/portal-layout/);assert.match(html,/community-calendar/);
});

test('provisioned regulations still require login',()=>{assert.match(renderer('#/home?view=rules',false),/loginForm/);assert.match(renderer('#/home?view=rules'),/rulesReader/);});

test('released vendor pages render authenticated readers',()=>{for(const view of ['vendors','renewals'])assert.match(renderer('#/home?view='+view),/id="vendors"/);});

test('role-specific home panels',()=>{
 for (const r of ['system_admin','manager','security','committee']){
  assert.equal(renderer('#/home?view=lookup',true,r)==='lookup-panel',r!=='committee');
  assert.equal(renderer('#/home?view=people',true,r)==='people-panel',['manager','system_admin'].includes(r));
  assert.match(renderer('#/home?view=rules',true,r),/rulesReader/);
 }
 assert.match(renderer('#/home?view=lookup',false),/loginForm/);
});

test('annual parking keeps registration management separate from the meeting',()=>{
 const html=renderer('#/parking');
 assert.match(html,/<a href="#\/admin">登記名單與申請管理<\/a>/);
 assert.match(html,/id="openMeeting">大會抽籤與選位/);
 assert.match(html,/href="#\/admin\?view=history"/);
});
