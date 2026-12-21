import {tile as guardTile,shell as guardShell,mountGuard} from './guard.mjs';
import {loginView,bindAccess} from './login-screen.mjs?v=1218-qa1';
import {openRosterExport} from './roster-export.mjs?v=20261203-export1';
import {peopleShell,mountPeople} from './people.mjs?v=20261203-binding1';
import {tenancyShell,mountTenancy} from './parking-changes.mjs?v=20261201-review3';
import {APP_VERSION,releaseShell,mountReleaseHistory} from './release-history.mjs?v=20261201-review3';
import {fetchPrivateAsset,validatePlan} from './private-assets.mjs?v=20261203-export1';
import {beginLoginProgress} from './login-progress.mjs?v=20261213';
import {revokeSession} from './session-logout.mjs?v=20261201-review3';
import {renderApplication,mountApplication,mountReview} from './application-review.mjs?v=20261201-review3';
import {TERMS_TEXT, TERMS_VERSION, renderTerms, termsChanged} from './registration-terms.mjs?v=20261124';
import {showVendors} from './vendors.js?v=20261201-review3';
import {showFinance} from './finance.js?v=20261218-qa1';
import {mountAccounts} from './accounts.js?v=20261201-review3';
import {mountCalendar} from './calendar.js?v=portal-1';
import {startReveal, revealPage} from './rank-reveal.js?v=10';
import {renderPublicFlow} from '../public-flow.mjs?v=20261107-compact-roster';
import {renderRegistrationBoard} from './roster.mjs?v=20261201-time3';
import {filterArchive,demoArchive,renderHistory} from '../history.mjs?v=20261107-admin-1';
const testing = /\/testing(?:\/(?:index\.html)?)?$/.test(location.pathname);
const {config} = await import('./config.js');
const practiceEnabled=testing && config.url==='https://hhuzbripafzspeswplvx.supabase.co' && ['next1-community-testing.pages.dev','localhost','127.0.0.1'].includes(location.hostname);
document.addEventListener('click',async ev=>{
 if(!practiceEnabled||ev.target.id!=='practiceOpen'||!session||document.querySelector('#practice'))return;
 const {openPractice}=await import('./practice.mjs?v=bayfix2');
 openPractice(async()=>session&&!logoutPromise?rpc('my_role',{},true):null,loadPrivatePlan,annualStage,async()=>{
  await ensureSession()
  const response=await fetch(config.url+'/rest/v1/next1_practice_snapshot_20261215?select=sample&id=eq.1',{cache:'no-store',headers:{apikey:config.key,Authorization:'Bearer '+session.access_token},signal:AbortSignal.timeout(12000)})
  if(!response.ok)throw Error('無法取得演練名單，請確認登入權限')
  return (await response.json())[0]?.sample
 },body=>rpc('lottery_admin',body,true));
});
import {applyLayout} from './layout.mjs';
import {renderMap} from '../private-map.mjs?v=20261130-private1';
import {households,demoSeed,demoAction,available,rules,VERSION} from '../engine.mjs';
const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const phaseName={registration:'開放登記',locked:'名單已鎖定',drawn:'抽籤完成',selecting:'依序選位',completed:'選位完成'};
const statusName={waiting:'待選位',selected:'已選位',delegated:'未到代排',waived:'已放棄',unallocated:'未分配'};
const prefix=testing?'next1-testing':'next1';
const demoKey=prefix+'-demo-v1',modeKey=prefix+'-mode',authKey=prefix+'-auth';
let mode=testing?'cloud':localStorage.getItem(modeKey)||'cloud',state=null,healthy=false,busy=false,connectionError='',mapStyle='plan',mapZoom=1,lookQuery='',receipt=null,session=JSON.parse(sessionStorage.getItem(authKey)||'null');
let loginPending=false;
let refreshPromise=null,mapResizeObserver=null,logoutPromise=null;
let adminSection='current',historyData=null,historyYear='',historyHousehold='',historySpot='',historyLoading=false,historyError='',historyRequest=0;
let displayConnected=false,lastAck=0,polling=false,formState={building:'215',household:'215-1F',quantity:1,token:'',consent:false},drawer='registrations';
const channel=new BroadcastChannel(prefix+'-test-screen-v1');
let privatePlan=null,privatePlanUrl='',privatePlanRequest=null,privateGeneration=0,privatePlanSeen=0;
function clearPrivatePlan(){privateGeneration++;privatePlan=null;if(privatePlanUrl)URL.revokeObjectURL(privatePlanUrl);privatePlanUrl='';privatePlanRequest=null;}
async function loadPrivatePlan(){
 if(privatePlan)return privatePlan;
 if(privatePlanRequest)return privatePlanRequest;
 const generation=privateGeneration;
 privatePlanRequest=(async()=>{
  await ensureSession();if(!session?.access_token)throw Error('請登入後查看平面圖');
  const [data,blob]=await Promise.all([fetchPrivateAsset(config,session.access_token,'parking-layout.json'),fetchPrivateAsset(config,session.access_token,'parking-plan.jpg')]);
  if(generation!==privateGeneration||!session)throw Error('登入狀態已變更');
  privatePlan=validatePlan(data);privatePlanUrl=URL.createObjectURL(blob);
  if(route()!=='display')channel.postMessage({type:'private-plan',plan:privatePlan});
  return privatePlan;
 })().finally(()=>{if(generation===privateGeneration)privatePlanRequest=null;});
 return privatePlanRequest;
}
const route=()=>location.hash.replace('#/','').split('?')[0]||(testing?'home':'register');
// Keep operator inactivity independent of background polling and projection.
const idleKey=authKey+'-last-input', idleLimit=15*60*1000;
const isOperator=()=>!['register','display'].includes(route());
function idleExpired(){
 if(!session || !isOperator())return false;
 const now=Date.now(),last=Number(sessionStorage.getItem(idleKey));
 if(!last){sessionStorage.setItem(idleKey,String(now));return false;}
 if(now-last<idleLimit)return false;
 void logoutSession(true);return true;
}
async function logoutSession(expired=false){
 stopReader?.();
 document.querySelector('#practice')?.close();
 if(logoutPromise)return logoutPromise;
 logoutPromise=(async()=>{
  try{
   // Finish a token refresh before revocation so it cannot recreate the session.
   if(refreshPromise)await refreshPromise;
   await revokeSession(config,session);
   clearPrivatePlan();channel.postMessage({type:'clear-private-plan'});clearHistory();session=null;state=null;roleSession=null;roleLabel='';
   sessionStorage.removeItem(authKey);sessionStorage.removeItem(idleKey);
   logoutPromise=null;await load();
   if(expired)toast('已閒置 15 分鐘，已登出，請重新登入。');
  }catch(error){
   if(expired){
    clearPrivatePlan();channel.postMessage({type:'clear-private-plan'});clearHistory();session=null;state=null;sessionStorage.removeItem(authKey);sessionStorage.removeItem(idleKey);draw();
    toast('已鎖定本機畫面，但伺服器登出未完成。請恢復網路後重新登入並登出。');
   }else{if(session)sessionStorage.setItem(authKey,JSON.stringify(session));toast(error.message||'尚未完成安全登出，請重試。');}
  }finally{logoutPromise=null;}
 })();return logoutPromise;
}
function recordInput(event){
 if(!event.isTrusted || !session || !isOperator())return;
 if(idleExpired()){event.preventDefault();event.stopImmediatePropagation();return;}
 sessionStorage.setItem(idleKey,String(Date.now()));
}
for(const type of ['pointerdown','keydown','input','wheel','click'])window.addEventListener(type,recordInput,{capture:true,passive:false});
for(const type of ['focus','pageshow','hashchange'])window.addEventListener(type,idleExpired);
document.addEventListener('visibilitychange',idleExpired);
let roleSession=null, roleLabel='';
const roleNames={system_admin:'系統管理人員',manager:'社區經理',security:'社區保全',committee:'社區委員'};
function updateIdleClock(){
 if(idleExpired() || !session || !isOperator())return;
 const button=document.getElementById('logout');
 if(!button)return;
 const identity=session.user?.id;
 if(identity && identity!==roleSession){
   roleSession=identity;roleLabel='';
   rpc('my_role',{},true).then(role=>{if(session?.user?.id===identity)roleLabel=roleNames[role]||'';}).catch(()=>{if(roleSession===identity)setTimeout(()=>{if(roleSession===identity)roleSession=null;},15000);});
 }
 let clock=button.previousElementSibling;
 if(!clock?.classList.contains('idle-clock')){
   clock=document.createElement('span');clock.className='idle-clock';
   clock.setAttribute('role','timer');clock.setAttribute('aria-live','off');
   clock.style.cssText='display:inline-block;white-space:nowrap;font:600 .875rem/1.5 system-ui,sans-serif;font-variant-numeric:tabular-nums;color:#173f44;background:#e8f3ef;border-radius:.5rem;padding:.3rem .55rem;margin-inline-end:.45rem;vertical-align:middle';
   const group=document.createElement('span');group.style.cssText='display:inline-flex;align-items:center;flex-wrap:wrap;justify-content:flex-end;gap:.25rem';button.before(group);const badge=document.createElement('span');badge.className='current-role';badge.style.cssText='font-weight:600;color:#173f44;background:#e8f3ef;border-radius:.5rem;padding:.3rem .55rem';group.append(badge,clock,button);
 }
 const badge=clock.previousElementSibling;badge.textContent=roleLabel && route()!=='home'?'登入角色：'+roleLabel:roleLabel;badge.hidden=!roleLabel;
 const left=Math.max(0,Math.ceil((Number(sessionStorage.getItem(idleKey))+idleLimit-Date.now())/1000));
 clock.textContent='距離登出：'+String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0');
 clock.style.background=left<=60?'#ffe6a5':'#e8f3ef';
}
setInterval(updateIdleClock,1000);idleExpired();
if(sessionStorage.getItem(authKey+'-notice')){sessionStorage.removeItem(authKey+'-notice');setTimeout(()=>toast('已閒置 15 分鐘，請重新登入。'),100);}
const randomToken=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,'0')).join('');
let toastTimer;function toast(msg){clearTimeout(toastTimer);$('#toast').textContent=msg;$('#toast').classList.add('show');toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),5000);}
async function reliefRequest(action, body) {
 const headers = {'Content-Type':'application/json', apikey:config.key};
 if (action === 'issue') {
   await ensureSession();
   if (!session?.access_token) throw Error('請重新登入');
   headers.Authorization = 'Bearer ' + session.access_token;
 }
 const response = await fetch(config.url + '/functions/v1/test-relief-account', {
   method:'POST',headers,body:JSON.stringify({...body,action}),cache:'no-store'
 });
 const data = await response.json();
 if (!response.ok) throw Object.assign(Error(data.error || '服務暫時無法使用'),{status:response.status});
 return data;
}
async function api(path,body,auth=false){let headers={'apikey':config.key,'Content-Type':'application/json'};if(auth&&session?.access_token)headers.Authorization='Bearer '+session.access_token;const r=await fetch(config.url+path,{method:'POST',headers,body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});if(r.status===204)return null;if(r.ok && path==='/rest/v1/rpc/next1_test_save_account')return;let data;try{data=await r.json();}catch{throw Error('服務暫時無法回應，請重試');}if(!r.ok){const error=Error(data.msg||data.message||data.error_description||data.error||'操作未完成');error.status=r.status;error.code=data.error_code||data.code||data.error;throw error;}return data;}
async function ensureSession(){if(logoutPromise)throw Error("正在安全登出，請稍候");if(idleExpired())throw Error("請重新登入");if(!session||session.expires_at>Date.now()/1000+120)return;if(!session.refresh_token){session=null;sessionStorage.removeItem(authKey);return;}if(!refreshPromise)refreshPromise=api('/auth/v1/token?grant_type=refresh_token',{refresh_token:session.refresh_token}).then(next=>{if(!session)return;session={...next,expires_at:Date.now()/1000+next.expires_in};sessionStorage.setItem(authKey,JSON.stringify(session));}).catch(error=>{if([401,403].includes(error.status)||error.status===400&&['refresh_token_not_found','refresh_token_already_used','invalid_grant'].includes(error.code)){session=null;sessionStorage.removeItem(authKey);clearPrivatePlan();clearHistory();throw Error('登入已到期，請重新登入；已完成的作業均已保存。');}throw Error('暫時無法更新登入狀態，請確認網路後重試；尚未送出的內容請先保留。');}).finally(()=>{refreshPromise=null;});await refreshPromise;}
async function rpc(name,body={},auth=false){if(auth)await ensureSession();return api('/rest/v1/rpc/next1_test_'+name,body,auth);}
function saveDemo(s){localStorage.setItem(demoKey,JSON.stringify(s));}
function broadcastDisplay(snapshot){
 if(!snapshot)return;
 const registrations=snapshot.registrations.map(({household,quantity,sample})=>({household,quantity,sample}));
 channel.postMessage({type:'state',mode,editingRank,rankPage,state:{...snapshot,is_admin:false,registrations}});
}
function accept(s){if(state&&s.event.id===state.event.id&&s.event.revision<state.event.revision)return;if(termsChanged(state?.event,s.event))formState.consent=false;state=s;healthy=true;connectionError='';if(route()!=='register')broadcastDisplay(s);}
let homeRole=null;
const managesCommunity=role=>role==='manager'||role==='system_admin';
let loadGeneration=0;
async function load(render=true){
 const generation=++loadGeneration,requestedHash=location.hash;polling=true;
 try{
  if(mode!=='demo'&&testing&&!session&&['home','parking','admin'].includes(route())){state=null;healthy=true;connectionError='';return;}
  if(testing && mode==='cloud' && route()==='home' && session){
   const currentSession=session.user.id;
   homeRole=null;
   state=null;
   const role=await rpc('my_role',{},true);
   if(generation!==loadGeneration||location.hash!==requestedHash||session?.user?.id!==currentSession)return;
   homeRole=Object.hasOwn(roleNames,role)?role:null;
   healthy=true;connectionError='';
   return;
  }
  if(mode==='demo'){const d=JSON.parse(localStorage.getItem(demoKey)||'null')||demoSeed();d.event.rules_version=VERSION;d.event.rules_text=rules;accept(d);}
  else if(!testing||route()!=='display'){
   const resident=route()==='register';const snapshot=resident?await rpc('registration_info'):await rpc('snapshot',{},true);
   if(snapshot&&resident)snapshot.event.intake_closed=await rpc('application_intake',{p_event:snapshot.event.id});
   if(generation!==loadGeneration||location.hash!==requestedHash)return;
   if(snapshot)accept(snapshot);else state=null;
  }
 }catch(e){if(generation===loadGeneration){healthy=false;connectionError=e.message;}}
 finally{if(generation===loadGeneration){polling=false;if(render){const review=document.getElementById('applicationReview');if(review)delete review.dataset.revision;draw();}if(route()==='admin'&&adminSection==='history'&&(mode==='demo'||state?.is_admin)&&!historyData&&!historyLoading&&!historyError)loadHistory();}}
}
function pageLink(page){return location.pathname+'?v='+encodeURIComponent(new URL(import.meta.url).searchParams.get('v')||'latest')+'#/'+page;}
function syncAdminRoute(){if(route()==='lookup')history.replaceState(null,'',location.pathname+location.search+'#/admin');adminSection=route()==='admin'&&new URLSearchParams(location.hash.split('?')[1]||'').get('view')==='history'?'history':'current';}
function header(loginPage=false){if (session && ['home','parking','admin'].includes(route())) {
    const accountBar = '<header class="home-account-bar"><strong>NEXT1 社區</strong><nav aria-label="帳號操作"><button id="logout">登出</button></nav></header>';
    return route()==='admin' ? accountBar + `<div class="admin-section-links"><nav aria-label="管理功能"><a href="#/home">管理首頁</a><a href="#/parking">機車位管理</a><a href="#/admin" class="${route()==='admin'&&adminSection==='current'?'active':''}">本年度抽籤作業</a><a href="#/admin?view=history" class="${route()==='admin'&&adminSection==='history'?'active':''}">歷年中籤紀錄</a><a href="${pageLink('register')}" target="_blank" rel="noopener">住戶登記申請 ↗</a><a href="${pageLink('display')}" id="publicNavLink" target="_blank" rel="noopener">開啟會議投放畫面 ↗</a></nav></div>` : accountBar;
  }
  const resident=route()==='register';return `<header><a class="brand" href="${resident?'#/register':'#/home'}"><img src="logo.jpg" alt="NEXT1 社區標誌"><span><b>NEXT1 社區${testing?' · 測試版':''}</b><small>${loginPage||route()==='home'?'社區物業管理中心':'MOTORCYCLE PARKING · 2027'}</small></span></a> ${loginPage||resident||['home','parking'].includes(route())?'':`<nav aria-label="管理功能"><a href="#/home">管理首頁</a><a href="#/parking">機車位管理</a><a href="#/admin" class="${route()==='admin'&&adminSection==='current'?'active':''}">本年度抽籤作業</a><a href="#/admin?view=history" class="${route()==='admin'&&adminSection==='history'?'active':''}">歷年中籤紀錄</a><a href="${pageLink('register')}" target="_blank" rel="noopener">住戶登記申請 ↗</a><a href="${pageLink('display')}" id="publicNavLink" target="_blank" rel="noopener">開啟會議投放畫面 ↗</a></nav>`}</header>${resident||testing?'':`<div class="testbar ${healthy?'':'offline'}"><span><b>2027 年度</b>　機車位登記與公開選位</span><span><i class="dot"></i>${mode==='demo'?'現場演練模式':healthy?'系統連線正常':'系統連線中'}　${route()==='admin'?`<button id="switchMode">${mode==='demo'?'返回年度作業':'進入演練模式'}</button>`:''}</span></div>`}`;}

function footer(){
  return `<footer class="community-signature"><div><img src="logo.jpg" width="28" height="28" alt=""><span>© ${new Date().getFullYear()} 勝輝 NEXT1 公寓大廈管理委員會</span><span class="site-version">測試版 v${APP_VERSION}</span></div></footer>`;
}
function stats(state){const n=state.registrations.reduce((a,r)=>a+r.quantity,0),used=state.lots.filter(l=>l.spot).length;return `<div class="stats"><div class="stat"><small>核對通過戶別</small><strong>${state.registrations.length}<small> 戶</small></strong></div><div class="stat"><small>抽籤名額</small><strong>${n}<small> 個</small></strong></div><div class="stat"><small>已選車位</small><strong>${used}<small> 格</small></strong></div><div class="stat green"><small>一般車位剩餘</small><strong>${59-state.lots.filter(x=>x.spot>=4).length}<small> 格</small></strong></div></div>`;}
function phaseFlow(state){
 const steps=[['registration','確認登記名單'],['locked','鎖定名單'],['drawn','公布抽籤順位'],['selecting','依序選位'],['completed','確認選位結果']];
 const action={registration:['lock','截止登記並鎖定名單'],locked:['draw','抽出選位順位'],drawn:['start','開始依序選位']}[state.event.phase];
 const current=steps.findIndex(([key])=>key===state.event.phase);
 return `<section class="admin-progress" aria-label="抽籤作業進度"><div class="progress-title"><strong>抽籤作業進度</strong><small>第 ${current+1} 步，共 5 步</small></div><ol>${steps.map(([key,label],i)=>`<li class="${i<current?'done':i===current?'active':'future'}" ${i===current?'aria-current="step"':''}><i>${i<current?'✓':i+1}</i><b>${label}</b>${i===current?'<small>目前階段</small>':''}</li>`).join('')}</ol>${action?`<div class="flow-action">${state.event.phase==='locked'&&!state.lots.length?'<button data-action="reopen">重新開放登記</button>':''}<span>下一步：${steps[current+1][1]}</span><button class="primary" data-action="${action[0]}">${action[1]} →</button></div>`:''}</section>`;
}
function rulesBox(){return renderTerms(state.event.rules_text,state.event.rules_version);}
function registerView(){return mode==='demo'?legacyRegisterView():renderApplication({...state,households});}
function legacyRegisterView(){const buildings=[...new Set(households.map(h=>h.id.replace(/-\d+F$/,'')))],hs=households.filter(h=>h.id.replace(/-\d+F$/,'')===formState.building),quota=households.find(h=>h.id===formState.household)?.quota||1;return `<div class="resident-application"><section class="card"><div class="resident-title"><h1>2027 年度機車位登記申請</h1><p>使用期間：2027 年 4 月 1 日至 2028 年 3 月 31 日</p><span class="pill">${state.event.phase==='registration'?'開放登記':'登記已截止'}</span></div><p class="muted">請選擇戶別及申請名額，閱讀管理辦法後送出。</p>${receipt?`<div class="success"><h3>${esc(receipt.household)} 登記完成</h3><p>本次申請 <b>${receipt.quantity}</b> 個名額。<br>請保存修改碼，修改或取消時需使用。</p><code>${esc(receipt.token)}</code><button class="small" id="copyToken">複製修改碼</button></div>`:''}<form id="registerForm"><div class="form-row"><label class="field">門牌<select id="building">${buildings.map(b=>`<option ${b===formState.building?'selected':''} value="${b}">${b} 號</option>`).join('')}</select></label><label class="field">樓層<select id="household">${hs.map(h=>`<option ${h.id===formState.household?'selected':''} value="${h.id}">${h.id.match(/-(\d+F)$/)[1]}</option>`).join('')}</select></label></div><label class="field">申請抽籤名額<select id="quantity">${Array.from({length:quota},(_,i)=>i+1).map(n=>`<option ${n===formState.quantity?'selected':''} value="${n}">${n} 個名額${n===2?'（各自抽出選位順位）':''}</option>`).join('')}</select></label><label class="field">戶別驗證碼／原修改碼<input id="modifyToken" value="${esc(formState.token)}" placeholder="首次登記請輸入管理中心個別核發的驗證碼" autocomplete="off" spellcheck="false"></label><p class="note">首次登記請先向管理中心確認戶別並領取驗證碼。登記後沿用為修改碼，請勿轉交他人。</p><details style="margin:16px 0"><summary>修改／取消原登記</summary><button id="cancelReg" type="button" class="small danger">取消本戶年度登記</button><p class="note">同戶不能重複增加名額。修改原登記需使用原修改碼。</p></details>${rulesBox()}<label class="consent"><input type="checkbox" id="consent" ${formState.consent?'checked':''}><span>我已閱讀並同意上列《機車位抽籤、使用、繳費管理辦法》，確認戶別與申請數量正確。</span></label><button class="primary wide" type="submit" ${state.event.phase!=='registration'||busy?'disabled':''}>${busy?'正在保存…':state.event.phase==='registration'?'確認並送出登記 →':'登記已截止'}</button><p class="note">系統將保留本次登記及管理辦法同意紀錄。登記完成後請妥善保存修改碼。</p></form></section></div>`;}
let rankPage = 0;
function showRankPage(page) {
 rankPage=page;
 draw();
 if (route()==='admin' && state.event.phase==='completed') broadcastDisplay(state);
}
function table(type='lots'){
 const isLots=type==='lots', rows=isLots?state.lots:state.registrations;
 const completed=isLots && state.event.phase==='completed';
 const paged=completed || (isLots && route()==='admin');
 const pageSize=completed ? 20 : 8;
 const pageCount=Math.ceil(rows.length/pageSize);
 rankPage=Math.min(rankPage, Math.max(0,pageCount-1));
 const list=paged?rows.slice(rankPage*pageSize,(rankPage+1)*pageSize):rows;
 const pager=paged && pageCount>1 ? `<nav class="rank-pager" aria-label="順位清單分頁"><button id="rankPrev" ${rankPage===0?'disabled':''}>‹ 上一頁</button><label>第 <select id="rankPage" aria-label="選擇順位頁碼">${Array.from({length:pageCount},(_,i)=>`<option value="${i}" ${rankPage===i?'selected':''}>${i+1}</option>`).join('')}</select> / ${pageCount} 頁</label><button id="rankNext" ${rankPage===pageCount-1?'disabled':''}>下一頁 ›</button><span>第 ${list[0].rank}～${list.at(-1).rank} 順位，共 ${rows.length} 筆</span></nav>`:'';
 const renderTable=group=>`<div class="table-wrap ${paged?'paged-ranks':''}"><table><thead><tr>${(isLots?['順位','戶別','名額','車位','狀態']:['戶別','申請名額','登記狀態']).map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${group.map(r=>`<tr class="${isLots&&r.rank===state.event.current_rank?'current':''}">${isLots?`<td>${r.rank}</td><td>${esc(r.household)}</td><td>${r.slot}</td><td>${r.spot?String(r.spot).padStart(2,'0'):'—'}</td><td>${lotStatus(r)}</td>`:`<td>${esc(r.household)}</td><td>${r.quantity}</td><td>${'已登記'}</td>`}</tr>`).join('')||`<tr><td colspan="5" class="empty">${isLots?'尚未產生抽籤順位':'尚無登記資料'}</td></tr>`}</tbody></table></div>`;
 if (!completed) return renderTable(list)+pager;
 const groups=[list.slice(0,10)];
 if(list.length>10) groups.push(list.slice(10));
 const pageFooter=route()==='display' && list.length ? `<p class="rank-pager">第 ${rankPage+1} / ${pageCount} 頁　　第 ${list[0].rank}～${list.at(-1).rank} 順位，共 ${rows.length} 筆</p>` : pager;
 return `<div class="final-rank-columns">${groups.map(renderTable).join('')}</div>${pageFooter}`;
}
function annualLookup(){const query=lookQuery.trim().toUpperCase(),hs=[...new Set([...state.registrations.map(r=>r.household),...state.lots.map(l=>l.household)])].filter(h=>h.toUpperCase().includes(query));return `<section id="annualLookup" class="card annual-lookup" style="margin-top:23px"><h2>戶別登記與選位查詢</h2><form id="annualLookupForm" class="toolbar lookup-search"><label for="lookup">本年度戶別</label><input id="lookup" value="${esc(lookQuery)}" placeholder="輸入戶別，例如 225-8F" aria-label="本年度戶別查詢"><button class="primary" type="submit">查詢</button><button id="clearAnnualLookup" type="button">清除</button></form>${!query?'<p class="muted">輸入戶別，查詢申請名額、抽籤順位及選位結果。</p>':hs.map(h=>{const r=state.registrations.find(r=>r.household===h),lots=state.lots.filter(l=>l.household===h);return `<div class="result-card"><div class="split"><h3>${esc(h)}</h3><span class="pill">${r?.quantity||lots.length} 個名額</span></div>${lots.length?lots.map(l=>`<p>名額 ${l.slot}　／　第 ${l.rank} 順位　／　<b>${l.spot?l.spot+' 號車位':lotStatus(l)}</b></p>`).join(''):'<p class="muted">已完成登記，尚未抽出順位。</p>'}</div>`;}).join('')||'<p class="empty">找不到符合的戶別</p>'}</section>`;}

function mapHTML(interactive=false){return renderMap(state,{interactive,mapStyle,zoom:mapZoom,plan:privatePlan,originalUrl:privatePlanUrl});}
function current(){return state.lots.find(l=>l.rank===state.event.current_rank);}
function nextList(showSlot = true, limit = 3){return `<ul class="nextlist">${state.lots.filter(l=>l.rank>state.event.current_rank).slice(0,limit).map(l=>`<li><small>${String(l.rank).padStart(2,'0')} 順位</small><b>${esc(l.household)}</b>${showSlot ? `<small>名額 ${l.slot}</small>` : ''}</li>`).join('')||'<li>已是最後一位</li>'}</ul>`;}
function lotStatus(lot){return lot?.status==='waitlisted'?'備取 '+lot.waitlist_rank+' 號':statusName[lot?.status];}

let editingRank = null;
function changeControls(event, lot, editingRank, lots) {
 if (!lot?.spot) return '';
 if (event.pending_spot) return `<div class="pending" aria-live="polite"><small>${esc(lot.household)} · 請核對車號</small><b>${lots&&event.pending_mode==='delegated'?'未到場代排 · ':''}${lot.spot===event.pending_spot?'保留 '+lot.spot+' 號':lot.spot+' 號改為 '+event.pending_spot+' 號'}</b><div class="toolbar"><button class="primary" data-action="change_confirm">確認更改</button><button data-action="change_cancel">取消更改</button></div></div>`;
 if (editingRank === lot.rank) {
  if(!lots)return '<p>請點選可用車格，原車位會保留至確認更改。</p><button id="cancelEdit">取消更改</button>'
  const occupied=new Set(lots.filter(x=>x.rank!==lot.rank).map(x=>x.spot))
  const min=Array.from({length:59},(_,i)=>i+4).find(n=>!occupied.has(n))
  const auto=min && (min!==lot.spot || lot.status!=='delegated')
    ? `<button class="primary" data-action="change_delegate" data-n="${min}">未到場，依最小號代排（${min} 號）</button>`
    : min ? '已代排最小號。' : '目前沒有可代排的一般車位。'
  return `<p>確認前保留 ${lot.spot} 號。請輸入新車號、點選車格或代排。</p><div class="spot-input"><input id="spotNumber" type="number" inputmode="numeric" min="4" max="62" placeholder="新車位號碼" aria-label="新車位號碼"><button type="button" class="primary" id="propose">顯示待確認</button></div><div class="toolbar">${auto}<button id="cancelEdit">取消更改</button></div>`
 }
 return '<button id="editSpot">更改車位</button>';
}
function homeView(){
 const independent=testing&&mode==='cloud'&&route()==='home';
 if(independent){
  const view=new URLSearchParams(location.hash.split('?')[1]).get('view');
  const manager=managesCommunity(homeRole);
  if(view==='lookup'&&(manager||homeRole==='security'))return guardShell;
  if(!homeRole || (['finance','vendors','renewals'].includes(view)&&!manager&&homeRole!=='committee') ||
     (['people','relief-issue'].includes(view)&&!manager)){
   return '<section class="card"><h1>無法存取</h1><p>目前無此功能的閱讀權限。</p><a href="#/home">管理首頁</a></section>';
  }
 }else if(mode==='cloud' && !state?.is_admin)return loginView();
 if(location.hash==='#/home?view=relief-issue')return peopleShell();
 if(new URLSearchParams(location.hash.split("?")[1]||"").get("view")==="people")return peopleShell();
  if(location.hash==='#/parking?view=changes')return tenancyShell();
  if(location.hash==='#/home?view=releases')return releaseShell();
  if (['#/home?view=vendors','#/home?view=renewals'].includes(location.hash)) return '<section id="vendors">正在讀取…</section>';
  if(location.hash==='#/home?view=rules')return '<section class="card" id="rulesReader"><a href="#/home">← 管理首頁</a><h1>規約查詢</h1><div>正在讀取…</div></section>';
  if(location.hash==='#/home?view=finance')return '<section id="finance">正在讀取社區財務…</section>';
  const phases={
    registration:['開放登記','查看登記名單'],locked:['名單已鎖定','前往抽籤'],
    drawn:['順位已公布','查看抽籤順位'],selecting:['依序選位中','繼續選位'],
    completed:['選位完成','查看選位結果']
  };
  const [status,action]=phases[state?.event?.phase] || ['作業進行中','開啟本年度作業'];
  const icons = {
    '機車位': '<circle cx="5" cy="17" r="3"/><circle cx="19" cy="17" r="3"/><path d="M2 13h6l3 4h3l3-5-2-7h-3m4 3h3M4 10h5"/>',
    '汽車位': '<path d="m4 11 2-6h12l2 6m-16 0h16l1 2v5H3v-5zM5 18v2m14-2v2m-13-6h2m8 0h2"/>',
    '社區弱電設備': '<rect x="4" y="3" width="16" height="7" rx="2"/><path d="M7 6.5h4m5 0h1M12 10v5m-7 3v-3h14v3"/><circle cx="5" cy="20" r="1.5"/><circle cx="19" cy="20" r="1.5"/>',
    '社區資產': '<path d="m3 7 9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4m-9 4v10M8 5l9 4"/>'
  };
  const moduleLabel = name => `<span class="module-label"><svg aria-hidden="true" focusable="false" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>${name}</span>`;
  const upcomingCard=name=>`<section class="home-module home-upcoming"><h3>${moduleLabel(name)}</h3><small>即將推出</small></section>`;
  return `<style>
  .community-home{max-width:1100px;margin:20px auto;color:#17374b}
  .view-home .home-account-bar{display:flex;justify-content:flex-end;padding-block:8px;min-height:0}
  .view-home .home-account-bar{justify-content:space-between;background:#173f44;color:white;border:0;padding:10px clamp(20px,5vw,80px)}
  .home-account-bar strong{letter-spacing:.08em}
  .home-identity .home-brand{background:#dcece6}
  .view-home .home-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
  .view-home .home-module{min-height:74px;padding:18px 22px}
  .view-home .home-grid>:is(a,button.module-entry){border-left:5px solid #187269}

  @media(max-width:600px){.view-home .home-grid{grid-template-columns:1fr}}
  .home-account-bar nav{display:flex;justify-content:flex-end}
  .home-identity{display:grid;grid-template-columns:1.2fr 1fr;overflow:hidden;border:1px solid #cad8d4;border-radius:18px;background:white}
  .home-brand{display:flex;align-items:center;gap:clamp(10px,2vw,22px);padding:clamp(18px,3vw,40px)}
  .home-brand img{width:clamp(44px,5.5vw,70px);height:auto;mix-blend-mode:multiply}.home-brand{isolation:isolate}
  .home-brand h1{font-size:clamp(23px,3vw,40px);margin:6px 0 0;color:#17374b}
  .home-brand small{color:#45675e}.home-photo{width:100%;height:clamp(145px,16vw,200px);object-fit:cover;object-position:center 53%}
  @media(max-width:650px){.home-identity{grid-template-columns:1fr}.home-photo{height:110px}}
  .home-banner{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:clamp(24px,4vw,52px);border-radius:18px;background:linear-gradient(90deg,#103441 5%,rgba(16,52,65,.75) 55%,transparent),url("testing/community-lobby.jpg") center 48%/cover}
  .home-banner h1{color:white;margin:0;font-size:clamp(24px,4vw,42px)}

  .home-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));gap:16px}
  .home-module{padding:22px;border:1px solid #c4d7d3;border-radius:14px;background:white}
  .home-module h3{font-size:1.35rem;margin:0}
  .home-module p{margin:10px 0;color:#274a50}
  .home-module .home-actions{display:flex;flex-wrap:wrap;align-items:center;gap:14px;margin-top:16px}
  .home-actions a{font-weight:700;color:#126157}.home-actions a:first-child{padding:9px 16px;background:#126157;color:white;border-radius:8px;text-decoration:none}
  .home-upcoming{display:flex;align-items:center;justify-content:space-between;gap:12px;background:#eef1f2;color:#535e65;border-color:#dce1e3}
  .home-upcoming small{background:#dfe4e6;padding:4px 9px;border-radius:6px;white-space:nowrap}
  .module-entry{display:flex;align-items:center;justify-content:space-between;text-decoration:none;color:#124f48;min-height:82px;font-size:1.35rem;font-weight:700}
  .module-entry:hover,.module-entry:focus-visible{border-color:#126157;background:#f1f8f5}
  .archive-result{background:#e1f0ea;color:#13473e;padding:10px 16px;font-size:1.25rem;font-weight:700;position:sticky;top:0;z-index:3}.archive-plan-body .parking-tile[aria-pressed=true]{background:#ffda47;outline:3px solid #244d4a}.archive-plan-body .parking-tile{cursor:pointer}
  .module-label{display:inline-flex;align-items:center;gap:.7rem}.module-label svg{flex:none}
  .community-home .registration-tools{display:flex;align-items:center;flex-wrap:nowrap;gap:6px;padding-right:12px;border:1px solid #cadbd7;border-radius:14px;background:white}
  .registration-tools a.module-entry{min-width:0;border:0;background:transparent}
  #registrationQr{display:grid;place-items:center;width:44px;height:44px;flex:none;padding:0;color:#125f55;background:#eef6f3;border-radius:10px}
  #registrationQr:hover,#registrationQr:focus-visible{background:#d9ede6;outline:2px solid #18685e}
  .module-nav{display:flex;flex-wrap:wrap;gap:18px;margin:20px 0}
  </style><section class="community-home">${route()==='parking'?`
  <a class="module-nav" href="#/home">← 管理首頁</a><div class="community-cover"><h1>機車位管理</h1></div>
  <details class="home-module" id="archivePlan"><summary style="cursor:pointer;font-weight:700;font-size:1.25rem">車位平面圖 · 2026 年度</summary><div class="archive-plan-body"></div></details>
  ${annualLookup().replace("戶別登記與選位查詢","依戶別查詢車位編號")}<h2 class="home-section-heading">年度抽籤作業</h2><section class="home-module"><h3>2027 年度機車位抽籤</h3>
  <p>${status}${state.event.phase==='selecting'?' · 目前第 '+Number(state.event.current_rank)+' 順位':''}</p><div class="home-actions"><a href="#/admin">${action} →</a>
  ${practiceEnabled&&(state.is_admin||managesCommunity(homeRole))?'<button id="practiceOpen">測試站限定｜抽籤演練管理</button>':''}</div></section>
  <section id="tenancyEntry"></section><h2 class="home-section-heading">查詢與現場作業</h2><div class="home-grid">
  <a class="home-module module-entry" href="#/admin?view=history">歷年中籤紀錄 →</a>
  <div class="registration-tools"><a class="home-module module-entry" href="${pageLink('register')}" target="_blank" rel="noopener">住戶登記申請 ↗</a><button type="button" id="registrationQr" aria-label="顯示登記 QR Code" title="顯示登記 QR Code" aria-haspopup="dialog"><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M2 2h9v9H2zM4 4v5h5V4zM13 2h9v9h-9zM15 4v5h5V4zM2 13h9v9H2zM4 15v5h5v-5z"/><path d="M5 5h3v3H5zm11 0h3v3h-3zM5 16h3v3H5zm8-3h4v2h-2v3h-2zm6 0h3v4h-3zm-2 4h2v3h3v2h-5zm-4 3h2v2h-2z"/></svg></button></div>
  <a class="home-module module-entry" href="${pageLink('display')}" target="_blank" rel="noopener">開啟會議投放畫面 ↗</a></div>`:`
  <div class="community-cover"><h1>NEXT1 社區管理系統</h1><p>社區物業管理中心</p></div>
  <details class="mobile-agenda"><summary>今日記事</summary><p></p></details><div class="portal-layout"><div><section id="finance-entry"></section>
  ${!independent||managesCommunity(homeRole)?`<h2 class="home-section-heading">車位與設備管理</h2><div class="home-grid">
  <a class="home-module module-entry" href="#/parking">${moduleLabel('機車位')} <span aria-hidden="true">→</span></a>
  ${upcomingCard('汽車位')}
  ${upcomingCard('社區弱電設備')}${upcomingCard('社區資產')}</div>`:''}<section class="staff-accounts"></section></div><aside class="community-calendar"></aside></div>`}</section>`;
}
function annualStage(state,editingRank,mapHTML,upcoming,hint="",practice=false){const e=state.event,l=state.lots[e.current_rank-1],isSelecting=e.phase==='selecting';return `<div class="pagehead"><div><div class="eyebrow">COMMUNITY MANAGEMENT</div><h1>本年度抽籤作業</h1><p class="muted">名單確認、公開抽籤、依序選位與本年度結果查詢。</p></div><div></div></div>${phaseFlow(state)}${isSelecting?`<div class="admin-grid"><div class="card admin-stage"><div class="rank-label">現在輪到 · CURRENT TURN</div><div class="rank-number">${String(e.current_rank).padStart(2,'0')}</div><div class="house">${esc(l?.household||'—')}</div><span class="pill">名額 ${l?.slot||1}</span>${hint}<p class="note">請點選車格或輸入號碼，再核對戶別與車位。</p>${l?.status==='waiting'?`<div class="spot-input" style="margin-top:20px"><input id="spotNumber" type="number" min="4" max="62" placeholder="車位號碼" aria-label="車位號碼"><button class="primary" id="propose">顯示待確認</button></div>${e.pending_spot?`<div class="pending"><small>${e.pending_mode==='delegated'?'未到代排':'住戶選擇'} · 請覆誦並確認</small><b>${esc(l.household)} → ${e.pending_spot} 號</b><div class="toolbar"><button class="primary" data-action="confirm">確認選位</button><button data-action="clear">重新選擇</button></div></div>`:''}<div class="toolbar"><button class="small" id="delegate">未到場，建議最小可用號碼</button><button class="small danger" data-action="waive">記錄本名額放棄</button></div>`:`<div class="success"><h3>${l?.spot?l.spot+' 號車位已選定':statusName[l?.status]||''}</h3>${changeControls(e,l,editingRank,practice?state.lots:null)}<button class="primary" ${e.pending_spot || editingRank===l?.rank?'disabled':''} data-action="next">${testing&&!available(state).length?'完成選位並公布備取':'叫下一位 →'}</button></div>`}<h3 style="margin-top:25px">接下來請準備</h3>${upcoming()}</div><div class="card">${mapHTML(l?.status==='waiting' || editingRank===l?.rank || !!e.pending_spot)}</div></div>`:''}${stats(state)}`}
function adminView(){if(mode==='cloud'&&!state.is_admin)return loginView();if(adminSection==='history')return `<div class="pagehead"><div><h1>歷年中籤紀錄</h1></div></div>${renderHistory({data:historyData,year:historyYear,household:historyHousehold,spot:historySpot,loading:historyLoading,error:historyError,demo:mode==='demo'})}`;return `${annualStage(state,editingRank,mapHTML,()=>nextList())}<section class="card" id="applicationReview" style="margin:24px 0"></section><div class="toolbar"><button id="showApplicationReview">住戶申請核對</button><button id="showAnnualLookup">查詢戶別</button><button id="exportResults">匯出目前清冊</button>${mode==='demo'?'<button id="resetDemo" class="danger">重設演練進度</button>':''}<span class="note" id="displayHealth">${displayConnected?Date.now()-lastAck<5000?'● 投放畫面已連接':'投放畫面回應中斷，請先檢查':'尚未開啟會議投放畫面'}</span></div>${annualLookup()}<div class="card" style="margin-top:23px"><div class="split"><h2>${drawer==='lots'?'抽籤順位與選位結果':'住戶登記名單'}</h2><button class="small" id="toggleTable">${drawer==='lots'?'查看登記':'查看順位'}</button></div>${drawer==='lots'?table(drawer):renderRegistrationBoard(state,{admin:true})}</div>`;}
function displayView(){
 const cards = state.event.phase === 'drawn' && revealPage();
 if (cards) return cards;
 const e=state.event,l=current(),used=state.lots.filter(l=>l.spot).length;let recent=state.lots.filter(l=>l.spot).at(-1);return `<div class="display-head"><div><div class="eyebrow">LIVE LOTTERY & PARKING SELECTION</div><h1>${e.phase==='selecting'?'依序選位':e.phase==='drawn'?'抽籤順位已公布':e.phase==='completed'?'本年度機車位選位結果':'2027 年度機車位公開抽籤'}</h1></div><div><span class="pill">${phaseName[e.phase]}</span> <button class="small" id="fullscreen">全螢幕</button></div></div>${renderPublicFlow(e.phase).replace('確認分配結果','確認選位結果').replace('本次選位已完成，請核對戶別及分配車位。','')}${e.phase==='selecting'?`<div class="display-layout"><aside class="display-rank"><div class="rank-label">現在輪到 · 第幾順位</div><div class="rank-number">${String(e.current_rank).padStart(2,'0')}</div><div class="house">${esc(l?.household||'—')}</div>${e.pending_spot?`<div class="pending"><small>待確認${e.pending_mode==='delegated'?' · 未到代排':''}</small><b>${l?.spot ? l.spot+' 號改為 '+e.pending_spot+' 號' : '選擇 '+e.pending_spot+' 號車位'}</b></div>`:editingRank===e.current_rank && l?.spot ? `<div class="pending"><b>正在更改車位</b><small>原 ${l.spot} 號車位仍保留</small></div>`:`<p style="margin-top:20px">${l?.status==='waiting'?'請口述欲選車位號碼':l?.spot?'✓ '+l.spot+' 號車位已選定':'本名額已放棄'}</p>`}<h3 style="margin-top:30px;color:#c2d6bf">接下來請準備</h3>${nextList(false, 8)}</aside><section class="card"><dl class="parking-counts"><div><dt>可選車位</dt><dd><strong>${59-used}</strong> 格</dd></div><div><dt>已選車位</dt><dd><strong>${used}</strong> 格</dd></div></dl>${mapHTML(false)}</section></div><div class="display-footer">${recent?`已完成：第 ${recent.rank} 順位　${esc(recent.household)} → ${recent.spot} 號車位`:'請依叫號口述車位，並核對畫面後確認。'}<span style="float:right">請接下來三位住戶預先準備</span></div>`:e.phase==='drawn'||e.phase==='completed'?`<div class="draw-board">${e.phase==='drawn'?'<p class="selection-cue"><strong>等候時</strong>，可先在螢幕上看好 1～2 個想選的車位，並留意車位是否仍可選。<br><strong>輪到您的戶別時</strong>，請從螢幕上仍可選的車位中選一格，說出車位號碼即可。</p>':'<p class="selection-cue">請核對您的戶別、車位號碼或備取順位。</p>'}${table('lots')}</div>`:renderRegistrationBoard(state)}`;}

let pageGeneration=0,pageLoadingTimer,pageLoadingStarted=null;
const arrivalMarkup="<section class=\"arrival-content\" role=\"status\" aria-live=\"polite\"><div class=\"arrival-art\" aria-hidden=\"true\"><div class=\"arrival-building\"></div><div class=\"arrival-light\"></div></div><div class=\"arrival-copy\"><span class=\"arrival-eyebrow\">WELCOME TO NEXT1</span><h2>讓社區日常，更從容。</h2><p>NEXT1 社區管理平台</p><div class=\"arrival-progress\" aria-hidden=\"true\"><i></i></div><small>正在準備頁面內容，請稍候</small></div></section><span class=\"arrival-signature\" aria-hidden=\"true\">NEXT1 社區</span>";
function accessLoading(title){
 return `<section role="status" aria-live="polite" class="access-wait"><div aria-hidden="true"></div><strong>NEXT1</strong><h2>${title}</h2><span aria-hidden="true"><i></i></span></section>`;
}
function beginPageLoading(){
 const ticket=++pageGeneration;
 if(route()==='display')return ticket;
 let overlay=document.getElementById('pageLoading');
 if(!overlay){
  overlay=document.createElement('div');overlay.id='pageLoading';
  if(!overlay.querySelector('.arrival-content'))overlay.innerHTML=arrivalMarkup;
  document.body.append(overlay);
 }
 if(pageLoadingStarted===null||overlay.hidden||overlay.classList.contains('is-leaving'))pageLoadingStarted=performance.now();
 overlay.classList.remove('is-leaving');overlay.hidden=false;
 if(!overlay.querySelector('.arrival-content'))overlay.innerHTML=arrivalMarkup;
 overlay.classList.toggle('access-transition',Boolean(session&&route()==='home'));
 if(overlay.classList.contains('access-transition'))overlay.innerHTML=accessLoading(location.hash.includes('?')?'正在載入功能頁面':'正在載入管理首頁');
 clearTimeout(pageLoadingTimer);
 pageLoadingTimer=setTimeout(()=>{
  if(ticket!==pageGeneration||overlay.hidden)return;
  overlay.innerHTML='<section role="alert"><h2>載入時間較長</h2><p>請確認網路連線後重新載入。</p><button type="button">重新載入</button></section>';
  overlay.querySelector('button').onclick=()=>location.reload();
 },25000);
 const app=document.getElementById('app');app.inert=true;app.setAttribute('aria-busy','true');
 return ticket;
}
async function finishPageLoading(ticket,ready){
 await ready;
 // Images are decoded before revealing the page; broken images do not block it.
 await Promise.allSettled([...document.querySelectorAll('#app img:not([loading="lazy"])')].map(img=>img.decode?.()));
 await document.fonts.ready;
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 if(ticket!==pageGeneration||polling)return;
 const overlay=document.getElementById('pageLoading');clearTimeout(pageLoadingTimer);
 if(overlay&&!overlay.hidden){
  const remaining=overlay.classList.contains("access-transition")?0:Math.max(0,2000-(performance.now()-pageLoadingStarted));
  if(remaining)await new Promise(resolve=>setTimeout(resolve,remaining));
  if(ticket!==pageGeneration||polling)return;
  overlay.classList.add('is-leaving');
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)await new Promise(resolve=>setTimeout(resolve,360));
  if(ticket!==pageGeneration)return;
  overlay.hidden=true;
 }
 const app=document.getElementById('app');app.inert=false;app.removeAttribute('aria-busy');
}

function draw({pageLoading=false}={}){
 if(route()==='display' && state?.event.phase==='drawn' && document.querySelector('.rank-reveal')?.dataset.page===String(revealPage.index) && revealPage.index>=0)return;
 const pageTicket=pageLoading?beginPageLoading():document.getElementById('pageLoading')&&!document.getElementById('pageLoading').hidden?pageGeneration:null;
 const previousReview=document.getElementById('applicationReview'),previousPlanOpen=document.getElementById('archivePlan')?.open;
 const keepReview=previousReview?.dataset.event===String(state?.event.id)&&previousReview?.dataset.revision===String(state?.event.revision);
 syncAdminRoute();document.title=(route()==='home'?'NEXT1社區管理系統':route()==='parking'?'機車位管理':route()==='register'?'2027 年度機車位登記申請':route()==='admin'?(adminSection==='history'?'歷年中籤紀錄':'本年度抽籤作業'):route()==='display'?'會議投放畫面':'登記與選位結果')+'｜NEXT1 社區';document.body.className='view-'+route();let content=testing&&!session&&!['display','register'].includes(route())?loginView():testing&&session&&route()==='home'?homeView():!state?`<div class="card"><h1>正在載入機車位服務</h1><p>${healthy?'載入資料中…':esc(connectionError||'正在讀取資料…')}</p><button id="retry">重新連線</button> ${!testing&&route()==='admin'?'<button id="demoEntry">管理中心演練</button>':''}</div>`:['home','parking'].includes(route())?homeView():route()==='admin'?adminView():route()==='display'?displayView():registerView();const loginPage=mode==='cloud'&&!(testing&&session&&route()==='home')&&!state?.is_admin&&['home','parking','admin'].includes(route());if(loginPage){document.title='管理中心登入｜NEXT1 社區';document.body.className='view-login';}$('#app').innerHTML=header(loginPage)+`<main>${!healthy&&state?`<div class="error">資料連線中斷：${esc(connectionError)}。畫面保留上次資料；請恢復連線後再操作。</div>`:''}${content}</main>`+footer();applyLayout($('#app'));if(testing){for(const link of document.querySelectorAll('a[href^="#"]'))link.href=location.pathname+location.search+link.getAttribute('href');}const pageReady=bind();if(pageTicket!==null)finishPageLoading(pageTicket,pageReady);if(mode!=='demo'&&state&&route()==='register')mountApplication({state:{...state,households},rpc,redraw:draw,notify:toast});if(previousPlanOpen&&document.getElementById('archivePlan'))document.getElementById('archivePlan').open=true;if(mode!=='demo'&&state?.is_admin&&route()==='admin'&&adminSection==='current'){const nextReview=document.getElementById('applicationReview');if(keepReview&&nextReview)nextReview.replaceWith(previousReview);else if(nextReview){nextReview.dataset.event=state.event.id;nextReview.dataset.revision=state.event.revision;mountReview({state,rpc,refresh:load,ask});}}}
async function act(action,spot=null){if(busy)return;if(mode==='cloud'&&!healthy)return toast('請先恢復資料連線');if(displayConnected&&Date.now()-lastAck>5000&&['pending','delegate','confirm','next'].includes(action))return toast('投放畫面沒有回應，請確認後重新開啟');busy=true;try{if(mode==='demo'){state=demoAction(state,action,spot);saveDemo(state);accept(state);}else accept(await rpc('admin',{p_action:action,p_revision:state.event.revision,p_spot:spot},true));if (['change_confirm','change_cancel','next'].includes(action)) {editingRank=null;broadcastDisplay(state);}drawer=action==='draw'?'lots':drawer;toast(action==='confirm'?'已儲存選位結果':action==='draw'?'完整順位已保存，不會因重新整理而改變':'操作已完成');}catch(e){toast(e.message);await load(false);}finally{busy=false;draw();}}
function ask(title,body,fn){const m=$('#modal');m.innerHTML=`<h2>${esc(title)}</h2><p>${esc(body)}</p><div class="toolbar" style="justify-content:center;gap:16px;margin-top:24px"><button id="modalCancel">返回</button><button id="modalOK" class="primary">確認</button></div>`;m.showModal();$('#modalCancel').onclick=()=>m.close();$('#modalOK').onclick=()=>{m.close();fn();};}
// Sort an export copy only; never change draw order or live registration state.
function sortRosterForExport(records){
 const key=r=>{const m=String(r.household||'').trim().match(/^(\d+)(?:-(\d+))?-(\d+)F$/i);return m?[Number(m[1]),Number(m[2]||0),Number(m[3])]:null;};
 return [...records].sort((a,b)=>{const x=key(a),y=key(b);if(!x||!y)return x?-1:y?1:String(a.household||'').localeCompare(String(b.household||''),'zh-TW',{numeric:true});return x[0]-y[0]||x[1]-y[1]||y[2]-x[2]||Number(a.slot||0)-Number(b.slot||0)||Number(a.rank||0)-Number(b.rank||0);});
}
function exportCSV(snapshot=state){const rows=snapshot.lots.length?[['順位','戶別','名額','車位','狀態'],...sortRosterForExport(snapshot.lots).map(l=>[l.rank,l.household,l.slot,l.spot||'',lotStatus(l)])]:[['戶別','名額','登記狀態'],...sortRosterForExport(snapshot.registrations).map(r=>[r.household,r.quantity,'已登記'])];const b=new Blob(['\ufeff'+rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(b),a=document.createElement('a');a.href=url;a.download=`NEXT1_${snapshot.year||2027}_${snapshot.event.phase}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function clearHistory(){historyRequest++;historyData=null;historyLoading=false;historyError='';historyYear='';historyHousehold='';historySpot='';adminSection='current';}
async function loadHistory(){const request=++historyRequest;historyLoading=true;historyError='';draw();try{const data=mode==='demo'?demoArchive():await rpc('history',{p_year:null,p_household:'',p_spot:null},true);if(request!==historyRequest)return;historyData=data;}catch(e){if(request!==historyRequest)return;historyData=null;historyError=e.message;}finally{if(request===historyRequest){historyLoading=false;draw();}}}
function exportHistory(){const rows=filterArchive(historyData,{year:historyYear,household:historyHousehold,spot:historySpot});const csv=[['年度','車位編號','戶別','抽籤順位','紀錄狀態'],...rows.map(r=>[r.year,r.spot,r.household||'',r.draw_rank||'',r.status==='assigned'?'已分配':r.status==='unavailable'?'不開放':'原稿未登載戶別'])].map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');const url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=`NEXT1_歷年中籤_${historyYear||'全部年度'}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function changeMode(m){clearHistory();mode=m;localStorage.setItem(modeKey,m);state=null;receipt=null;load();}
function fitParkingMap(){const shell=$('.map-shell'),diagram=$('.parking-diagram');if(!shell||!diagram)return;const maxHeight=Math.min(window.innerHeight*.62,640),width=Math.max(1,Math.min(shell.clientWidth-2,(maxHeight-4)*1043/960));diagram.style.setProperty('--map-fit-width',width+'px');diagram.style.setProperty('--map-number-size',(width/1043*16)+'px');}
async function calendarRequest(query, entry, method=entry?'POST':'GET') {
  await ensureSession();
  if (!session?.access_token) throw Error('請重新登入');
  const headers = {apikey:config.key, Authorization:'Bearer '+session.access_token};
  if (entry) headers['Content-Type']='application/json';
  if(method==='POST') headers.Prefer='resolution=ignore-duplicates';
  const modifying=method==='PATCH'||method==='DELETE';
  if(modifying) headers.Prefer='return=representation';
  const response = await fetch(config.url+'/rest/v1/community_calendar_entries'+query,{
    method,headers,body:entry?JSON.stringify(entry):undefined,signal:AbortSignal.timeout(15000)
  });
  if (!response.ok) throw Error('記事服務無法使用');
  if(modifying && (await response.json()).length!==1) throw Error('記事已異動');
  return method==='GET' ? response.json() : null;
}
async function mountTenancyMap(root){
 try{
  await loadPrivatePlan();if(!root.isConnected)return;
  await mountTenancy(root,rpc,{renderPlan:rows=>{
   const staging=document.createElement('div');
   staging.innerHTML=renderMap({event:{},lots:rows.filter(r=>r.household)},{plan:privatePlan});
   return staging.querySelector('.parking-diagram').outerHTML;
  }});
 }catch(e){if(root.isConnected){const box=root.querySelector('.tenancy-content');box.textContent=e.message||'無法載入平面圖，請重新整理。';box.setAttribute('role','alert');}}
}
function bindArchivePlan(panel) {
  const body=panel.querySelector('.archive-plan-body');
  async function showPlan(){
    if(!panel.open || body.dataset.loaded)return;
    body.dataset.loaded='loading';
    body.textContent='正在讀取 2026 年度選位結果…';
    try {
      const role=await rpc('my_role',{},true);
      if(['manager','system_admin'].includes(role)){
       body.innerHTML='<div class="tenancy-page"><div class="tenancy-content" role="status">正在讀取目前車位使用資料…</div></div>';
       await mountTenancyMap(body.querySelector('.tenancy-page'));body.dataset.loaded='ready';return;
      }
      await loadPrivatePlan();
      const data=await rpc('history',{p_year:2026,p_household:'',p_spot:null},true);
      const records=new Map(data.rows.map(row=>[row.spot,row]));
      if(records.size!==62)throw Error('資料未齊');
      const staging=document.createElement('div');
      staging.innerHTML=renderMap({event:{},lots:data.rows.filter(r=>r.household)},{plan:privatePlan,originalUrl:privatePlanUrl});
      const diagram=staging.querySelector('.parking-diagram');
      diagram.style.cssText='width:100%;min-width:0;--map-number-size:clamp(9px,1.2vw,17px)';
      const describe=n=>n<=2?'不開放':(n===3?'指定使用 · ':'')+(records.get(n).household||'未登載戶別');
      for(const button of diagram.querySelectorAll('[data-spot]')){
        const n=Number(button.dataset.spot);
        button.removeAttribute('data-spot');
        button.dataset.archiveSpot=n;
        button.disabled=false;
        button.title=n+' 號 · '+describe(n);
        button.setAttribute('aria-label',button.title);
      }
      body.innerHTML='<p class="muted">使用期間：2026/04/01 ～ 2027/03/31</p><p class="archive-result" role="status">點選車格，查看對應戶別。</p>';
      body.append(diagram);applyLayout(body);
      diagram.onclick=event=>{
        const button=event.target.closest('[data-archive-spot]');
        if(!button)return;
        diagram.querySelector('[aria-pressed="true"]')?.removeAttribute('aria-pressed');
        button.setAttribute('aria-pressed','true');
        const n=Number(button.dataset.archiveSpot);
        body.querySelector('[role=status]').textContent=n+' 號車位　'+describe(n);
      };
      body.dataset.loaded='ready';
    }catch{
      delete body.dataset.loaded;
      body.innerHTML='<p role="alert">無法載入年度車位紀錄。</p><button type="button">重新讀取</button>';
      body.querySelector('button').onclick=showPlan;
    }
  }
  panel.ontoggle=showPlan;
}
function showRegistrationQr() {
  const dialog = document.querySelector('#modal');
  const image = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAtAAAALQCAYAAAC5V0ecAAAAAklEQVR4AewaftIAABRaSURBVO3B0Y0s2w0EsCrh5Z+y7BCEez4agyXZ/b8AAAAnEwAA4GwCAACcTQAAgLMJAABwNgEAAM4mAADA2QQAADibAAAAZxMAAOBsAgAAnE0AAICzCQAAcDYBAADOJgAAwNkEAAA4mwAAAGcTAADgbAIAAJxNAACAswkAAHA2AQAAziYAAMDZBAAAOJsAAABnEwAA4GwCAACcTQAAgLMJAABwNgEAAM4mAADA2QQAADibAAAAZxMAAOBsAgAAnE0AAICzCQAAcDYBAADOJgAAwNkEAAA4mwAAAGcTAADgbAIAAJxNAACAswkAAHA2AQAAziYAAMDZBAAAOJsAAABnEwAA4GwCAACcTQAAgLMJAABwNgEAAM4mAADA2QQAADibAAAAZxMAAOBsAgAAnE0AAICzCQAAcDYBAADOJgAAwNkEAAA4+y9/XNvwu3Y3fKdtXuxuXrTNi93Ni7Z5sbv5ZW3zYnfzom1e7G5etM2L3c2X2ubF7uZF2/C7djd/2QQAADibAAAAZxMAAOBsAgAAnE0AAICzCQAAcDYBAADOJgAAwNkEAAA4mwAAAGcTAADgbAIAAJxNAACAswkAAHA2AQAAzv4LT3Y3/Lu24d+1zZd2N/yutnmxu3nRNi92Ny/a5kttw7/b3fDv2oZ/NwEAAM4mAADA2QQAADibAAAAZxMAAOBsAgAAnE0AAICzCQAAcDYBAADOJgAAwNkEAAA4mwAAAGcTAADgbAIAAJxNAACAs//Cp9rml+1uflnbvNjdfGl386JtXrTNL2ubF7ubX7a7edE2v2x386W2+dLu5i9rm1+2u+E7EwAA4GwCAACcTQAAgLMJAABwNgEAAM4mAADA2QQAADibAAAAZxMAAOBsAgAAnE0AAICzCQAAcDYBAADOJgAAwNkEAAA4+y/AP2ubF7ubX7a7edE2L3Y3X2qbF7ubX7a7edE2X2qbX7a7Ab4xAQAAziYAAMDZBAAAOJsAAABnEwAA4GwCAACcTQAAgLMJAABwNgEAAM4mAADA2QQAADibAAAAZxMAAOBsAgAAnE0AAICz/wL8s93Ni7Z5sbt5sbt50TYvdjcv2uaXtc2Xdjcv2ubF7uZF27zY3bxomxe7my+1zYvdDfxVEwAA4GwCAACcTQAAgLMJAABwNgEAAM4mAADA2QQAADibAAAAZxMAAOBsAgAAnE0AAICzCQAAcDYBAADOJgAAwNkEAAA4+y98anfD72qbL7XNL2ubv2x386W2+VLbvNjdvGibL7UN39ndwL+aAAAAZxMAAOBsAgAAnE0AAICzCQAAcDYBAADOJgAAwNkEAAA4mwAAAGcTAADgbAIAAJxNAACAswkAAHA2AQAAziYAAMDZf+FJ2/B37W5etM2L3c2Ltnmxu3nRNi92Ny/a5sXu5kXbvNjdfGl386Jtftnu5kXbvNjdvGibX9Y28JUJAABwNgEAAM4mAADA2QQAADibAAAAZxMAAOBsAgAAnE0AAICzCQAAcDYBAADOJgAAwNkEAAA4mwAAAGcTAADgbAIAAJx1/y/wR7XNi93NX9Y2L3Y3X2ob/q7dDcC/mAAAAGcTAADgbAIAAJxNAACAswkAAHA2AQAAziYAAMDZBAAAOJsAAABnEwAA4GwCAACcTQAAgLMJAABwNgEAAM4mAADA2X/549rmxe7mRdvw73Y3L3Y3X2qbF7ubv6xtvrS7+VLbvNjdfKltflnb/LLdzZfahn+3u+E7EwAA4GwCAACcTQAAgLMJAABwNgEAAM4mAADA2QQAADibAAAAZxMAAOBsAgAAnE0AAICzCQAAcDYBAADOJgAAwNkEAAA4+y/8abubF23zYnfzpbb50u7mRdu82N18qW2+tLt50TZf2t28aJsXuxv+3e7mS23zYnfzYnfzom1e7G6+1DYv2ubF7oZ/NwEAAM4mAADA2QQAADibAAAAZxMAAOBsAgAAnE0AAICzCQAAcDYBAADOJgAAwNkEAAA4mwAAAGcTAADgbAIAAJxNAACAs+7/5Q9rmy/tbn5Z2/xlu5sXbcPv2t18qW1e7G5etM2L3c1f1jZf2t28aJsXu5svtc2L3c2X2uZLu5u/bAIAAJxNAACAswkAAHA2AQAAziYAAMDZBAAAOJsAAABnEwAA4GwCAACcTQAAgLMJAABwNgEAAM4mAADA2QQAADibAAAAZ//lj9vdvGibL7XNL9vdvGibv2x386JtXuxuXrTNl3Y3f1nbfKltftnu5pe1zYvdzZfa5i/b3bxoG/7dBAAAOJsAAABnEwAA4GwCAACcTQAAgLMJAABwNgEAAM4mAADA2QQAADibAAAAZxMAAOBsAgAAnE0AAICzCQAAcDYBAADO/gufapsXu5tf1jZf2t38srbhO23zYnfzpd3Nl9rmxe7mRdu8aJtftrt50TZf2t28aJsvtQ2/awIAAJxNAACAswkAAHA2AQAAziYAAMDZBAAAOJsAAABnEwAA4GwCAACcTQAAgLMJAABwNgEAAM4mAADA2QQAADibAAAAZ/+FT+1uXrTNi93Ni7Z5sbt50Tb8u93NL9vdvGibF7ubF23zpbb5ZW3zpd3NL2ubF7ubL7XNi93Nl3Y3/K4JAABwNgEAAM4mAADA2QQAADibAAAAZxMAAOBsAgAAnE0AAICzCQAAcDYBAADOJgAAwNkEAAA4mwAAAGcTAADgbAIAAJz9lz+ubV7sbl60zYvdzYu2ebG7edE2v6xtXuxuXrTNl9rmS23zl+1uXrTNi93NX9Y2f1nb/LK2+dLu5ktt82J385dNAACAswkAAHA2AQAAziYAAMDZBAAAOJsAAABnEwAA4GwCAACcTQAAgLMJAABwNgEAAM4mAADA2QQAADibAAAAZxMAAOCs+3/hz2qbF7ubX9Y2L3Y3L9rmxe7mRdu82N28aJsv7W74d23zYnfzpbZ5sbt50TZ/2e7mRdt8aXfzpbb50u7mL5sAAABnEwAA4GwCAACcTQAAgLMJAABwNgEAAM4mAADA2QQAADibAAAAZxMAAOBsAgAAnE0AAICzCQAAcDYBAADOJgAAwNl/+ePa5sXuhn/XNi92Ny92N1/a3bxomy+1zZd2N7+sbb60u3mxu/lS27zY3bxomxe7my+1zYvdzYu2ebG7edE2X2obftcEAAA4mwAAAGcTAADgbAIAAJxNAACAswkAAHA2AQAAziYAAMDZBAAAOJsAAABnEwAA4GwCAACcTQAAgLMJAABwNgEAAM7+C0/a5pftbl60zYvdDfyrtvllu5tf1jYvdjf8XbubF23zYnfzom1e7G5etM2L3Q3/bgIAAJxNAACAswkAAHA2AQAAziYAAMDZBAAAOJsAAABnEwAA4GwCAACcTQAAgLMJAABwNgEAAM4mAADA2QQAADibAAAAZ//lj9vdvGibL+1uXrTNi93Ni7b50u6G7+xuflnb8O/a5sXu5ku7mxdt88vaht/VNi92N3/ZBAAAOJsAAABnEwAA4GwCAACcTQAAgLMJAABwNgEAAM4mAADA2QQAADibAAAAZxMAAOBsAgAAnE0AAICzCQAAcDYBAADOuv8Xflbb/LLdzYu2+ct2Ny/a5sXu5pe1zYvdzS9rmy/tbr7UNi92Ny/a5sXu5ktt86XdzYu2ebG7+WVt82J385dNAACAswkAAHA2AQAAziYAAMDZBAAAOJsAAABnEwAA4GwCAACcTQAAgLMJAABwNgEAAM4mAADA2QQAADibAAAAZxMAAODsv/xxbcN32uaX7W74d23zYnfzpbZ5sbt50TYvdjdfapsv7W5etM2X2ubF7oZ/1zZf2t282N3w7yYAAMDZBAAAOJsAAABnEwAA4GwCAACcTQAAgLMJAABwNgEAAM4mAADA2QQAADibAAAAZxMAAOBsAgAAnE0AAICzCQAAcPZfeLK7edE2L3Y3L9rmS7ubL7XNl9rmxe7mS23zYnfDd9rmxe7mxe7mRdv8ZbubX7a7+dLu5kXbvNjd8LsmAADA2QQAADibAAAAZxMAAOBsAgAAnE0AAICzCQAAcDYBAADOJgAAwNkEAAA4mwAAAGcTAADgbAIAAJxNAACAswkAAHDW/b/AR9rmS7ubv6xtXuxuvtQ2v2x385e1zYvdzYu24Tu7mxdt88t2Ny/a5ku7m79sAgAAnE0AAICzCQAAcDYBAADOJgAAwNkEAAA4mwAAAGcTAADgbAIAAJxNAACAswkAAHA2AQAAziYAAMDZBAAAOJsAAABn/4VPtc2Xdjcv2ubF7uZLbfNid/OibV7sbr7UNl/a3XypbV60zV+2u/nS7uZLbfOl3c2LtvnLdjdf2t28aBv+3QQAADibAAAAZxMAAOBsAgAAnE0AAICzCQAAcDYBAADOJgAAwNkEAAA4mwAAAGcTAADgbAIAAJxNAACAswkAAHA2AQAAzrr/lz+sbb60u/llbfPLdje/rG1e7G5+Wdt8aXfzpbZ5sbv5Utu82N28aBt+1+7mRdu82N28aJsv7W74dxMAAOBsAgAAnE0AAICzCQAAcDYBAADOJgAAwNkEAAA4mwAAAGcTAADgbAIAAJxNAACAswkAAHA2AQAAziYAAMDZBAAAOPsvPNnd/GW7m7+sbb60u3nRNi92N79sd/OltvlS27zY3bzY3bxomxe7my+1zYvdzYu2+dLu5kXbvNjdvGibF7sbftcEAAA4mwAAAGcTAADgbAIAAJxNAACAswkAAHA2AQAAziYAAMDZBAAAOJsAAABnEwAA4GwCAACcTQAAgLMJAABwNgEAAM7+Cz+tbfjO7uZF2/yytnmxu/lS27zY3bzY3XypbV60zYvdzYvdzV/WNl/a3fyytnmxu/lS23xpd/OXTQAAgLMJAABwNgEAAM4mAADA2QQAADibAAAAZxMAAOBsAgAAnE0AAICzCQAAcDYBAADOJgAAwNkEAAA4mwAAAGcTAADg7L/Ah3Y3X2qbL+1u/rK2+dLu5ktt82J385e1zYvdDd9pmxe7mxdt88t2N3xnAgAAnE0AAICzCQAAcDYBAADOJgAAwNkEAAA4mwAAAGcTAADgbAIAAJxNAACAswkAAHA2AQAAziYAAMDZBAAAOJsAAABn/4Wftrt50TYvdjcv2uaXtc2L3c0v2928aJtf1jYvdjcv2ubF7uZLbfNid/OltvnL2uZLbfPL2ubF7obvTAAAgLMJAABwNgEAAM4mAADA2QQAADibAAAAZxMAAOBsAgAAnE0AAICzCQAAcDYBAADOJgAAwNkEAAA4mwAAAGcTAADgrPt/gT+qbf6y3c2X2ubF7uZF27zY3bxomy/tbr7UNl/a3fxlbfNid/PL2uZLuxt+1wQAADibAAAAZxMAAOBsAgAAnE0AAICzCQAAcDYBAADOJgAAwNkEAAA4mwAAAGcTAADgbAIAAJxNAACAswkAAHA2AQAAzv7LH9c2/K7dzYvdzZfa5ktt88va5sXu5pftbr7UNi92N7+sbV7sbv6ytnmxu/nS7uZF2/yy3c1fNgEAAM4mAADA2QQAADibAAAAZxMAAOBsAgAAnE0AAICzCQAAcDYBAADOJgAAwNkEAAA4mwAAAGcTAADgbAIAAJxNAACAs//Ck90N/65tvtQ2L3Y3fGd388t2Ny/a5sXu5i9rmxe7my+1zS/b3fyytnmxu3nRNi92N/y7CQAAcDYBAADOJgAAwNkEAAA4mwAAAGcTAADgbAIAAJxNAACAswkAAHA2AQAAziYAAMDZBAAAOJsAAABnEwAA4GwCAACc/Rc+1Ta/bHcD/2p386JtXuxuvtQ2L3Y3X9rdvGibX9Y2f1nb/GW7mxdt82J386JtXuxu/rIJAABwNgEAAM4mAADA2QQAADibAAAAZxMAAOBsAgAAnE0AAICzCQAAcDYBAADOJgAAwNkEAAA4mwAAAGcTAADgbAIAAJz9F+Cftc2L3c2X2ubF7uZF23ypbb60u3nRNvy73c2Ltnmxu3nRNi92Ny/a5ku7mxdt86JtXuxu+F0TAADgbAIAAJxNAACAswkAAHA2AQAAziYAAMDZBAAAOJsAAABnEwAA4GwCAACcTQAAgLMJAABwNgEAAM4mAADA2QQAADj7L8Bn2ubF7ubF7uaX7W6+1DZf2t18qW2+tLv5ZW3zYnfzy3Y3X9rdvGibF23D75oAAABnEwAA4GwCAACcTQAAgLMJAABwNgEAAM4mAADA2QQAADibAAAAZxMAAOBsAgAAnE0AAICzCQAAcDYBAADOJgAAwNl/4VO7G76zu3nRNi92Ny/a5ku7m1/WNi92N7+sbfh3u5svtc0va5sXu5sXbfNid/PL2oZ/NwEAAM4mAADA2QQAADibAAAAZxMAAOBsAgAAnE0AAICzCQAAcDYBAADOJgAAwNkEAAA4mwAAAGcTAADgbAIAAJxNAACAs//Ck7bhd7XNl9rmS7ubF23zYnfzy9rmxe7mS7ubL7XNl9rml+1uflnb/LK24e+aAAAAZxMAAOBsAgAAnE0AAICzCQAAcDYBAADOJgAAwNkEAAA4mwAAAGcTAADgbAIAAJxNAACAswkAAHA2AQAAziYAAMBZ9/8CAACcTAAAgLMJAABwNgEAAM4mAADA2QQAADibAAAAZxMAAOBsAgAAnE0AAICzCQAAcDYBAADOJgAAwNkEAAA4mwAAAGcTAADgbAIAAJxNAACAswkAAHA2AQAAziYAAMDZBAAAOJsAAABnEwAA4GwCAACcTQAAgLMJAABwNgEAAM4mAADA2QQAADibAAAAZxMAAOBsAgAAnE0AAICzCQAAcDYBAADOJgAAwNkEAAA4mwAAAGcTAADgbAIAAJxNAACAswkAAHA2AQAAziYAAMDZBAAAOJsAAABnEwAA4GwCAACcTQAAgLMJAABwNgEAAM4mAADA2QQAADibAAAAZxMAAOBsAgAAnE0AAICzCQAAcDYBAADOJgAAwNkEAAA4mwAAAGcTAADg7H+3erz1tHWs4wAAAABJRU5ErkJggg==';
  dialog.classList.add('registration-qr');
  dialog.setAttribute('aria-labelledby', 'registrationQrTitle');
  dialog.innerHTML = `<h2 id="registrationQrTitle">住戶機車位登記申請</h2>
    <p>請用手機掃描 QR Code，填寫機車位登記表。</p>
    <img class="registration-qr-image" src="${image}" alt="住戶機車位登記申請 QR Code">
    <div class="toolbar"><a class="button" download="NEXT1-測試版-住戶登記.png" href="${image}">下載圖片</a>
    <button type="button" data-print>列印</button><button type="button" data-close>關閉</button></div>`;
  dialog.querySelector('[data-print]').onclick = () => window.print();
  dialog.querySelector('[data-close]').onclick = () => dialog.close();
  dialog.addEventListener('close', () => {
    dialog.classList.remove('registration-qr');
    dialog.removeAttribute('aria-labelledby');
  }, {once:true});
  dialog.showModal();
}
// Access hints carry no identity or credentials and can only trigger revalidation.
const rulesSignals=new BroadcastChannel(prefix+'-rules-access-v1');
let stopReader;
async function notifyAccess(operation){
 const result=await operation;
 try{rulesSignals.postMessage('recheck');}catch{}
 return result;
}
function peopleRpc(name,...args){
 const request=rpc(name,...args);
 return ['people_change','people_bind'].includes(name)?notifyAccess(request):request;
}
function watchReader(reader){
 const user=session?.user?.id, role=homeRole, life=new AbortController();
 let revision=0, timer, deadline, stopped=false, pending, paused=document.hidden;
 const maskReader=hide=>{
   if(hide)reader.style.setProperty("display","none","important");
   else reader.style.removeProperty("display");
 };
 const valid=()=>!stopped && reader.isConnected && location.hash==='#/home?view=rules' &&
   user && session?.user?.id===user && !logoutPromise;
 function stop(){
   stopped=true;revision++;clearTimeout(timer);clearTimeout(deadline);life.abort();
   reader.replaceChildren();
 }
 function lock(message){
   stop();maskReader(false);reader.textContent=message;
 }
 const deny=()=>lock('無法存取，目前無此功能的閱讀權限。');
 function check(mask=true){
   if(!valid()){stop();return Promise.resolve(false);}
   if(mask)maskReader(true);
   clearTimeout(timer);clearTimeout(deadline);
   const ticket=++revision;
   deadline=setTimeout(()=>{if(ticket===revision)lock('權限確認逾時，請重新整理。');},5000);
   pending=(async()=>{
     try{
       const current=await rpc('my_role',{},true);
       if(ticket!==revision)return false;
       if(!valid()||!Object.hasOwn(roleNames,current)||current!==role){deny();return false;}
       clearTimeout(deadline);
       maskReader(paused);
       if(!paused)timer=setTimeout(()=>check(false),3000);
       return true;
     }catch{
       if(ticket===revision)lock('無法確認閱讀權限，請重新整理。');
       return false;
     }
   })();
   return (async()=>{
     let latest,result;
     do{latest=pending;result=await latest;}while(latest!==pending);
     return result && valid();
   })();
 }
 function pause(){
   paused=true;maskReader(true);clearTimeout(timer);
 }
 function resume(){paused=false;check();}
 const opt={signal:life.signal};
 document.addEventListener('visibilitychange',()=>document.hidden?pause():resume(),opt);
 window.addEventListener('pagehide',pause,opt);
 window.addEventListener('pageshow',resume,opt);
 window.addEventListener('focus',resume,opt);
 window.addEventListener('hashchange',()=>{if(!valid())stop();},opt);
 rulesSignals.addEventListener('message',e=>{if(e.data==='recheck')check();},opt);
 stopReader=stop;
 return {valid,check,lock,signal:life.signal};
}
function bind(){stopReader?.();stopReader=null;bindAccess();const ready=[];const track=promise=>ready.push(promise);const peoplePage=document.querySelector(".people-page");if(peoplePage)track(mountPeople(peoplePage,peopleRpc,(id,account)=>notifyAccess(reliefRequest('issue',{assignmentId:id,account}))));const tenancyPage=document.querySelector('#tenancyPage');if(tenancyPage)track(mountTenancyMap(tenancyPage));const tenancyEntry=document.querySelector('#tenancyEntry');if(tenancyEntry&&session)track(rpc('my_role',{},true).then(role=>{if(tenancyEntry.isConnected&&['manager','system_admin'].includes(role))tenancyEntry.innerHTML='<h2 class="home-section-heading">使用期間管理</h2><a class="home-module module-entry" href="'+location.pathname+location.search+'#/parking?view=changes">本年度車位異動 <span aria-hidden="true">→</span></a>';}));const releasePage=document.querySelector('.release-page');if(releasePage)track(mountReleaseHistory(releasePage,rpc));if(session&&isOperator())track(rpc('my_role',{},true).then(role=>{roleSession=session?.user?.id;roleLabel=roleNames[role]||'';updateIdleClock();}).catch(()=>{}));if(session&&state?.is_admin&&route()==='admin'&&adminSection!=='history'&&!privatePlan&&!privatePlanRequest){loadPrivatePlan().then(()=>{if(session)draw();}).catch(()=>{});}
 const finance=document.querySelector('#finance');
  if(document.getElementById('gx'))track(mountGuard(document.getElementById('gx'),rpc,config,session?.access_token,managesCommunity(homeRole)));
  const entry=document.querySelector('#finance-entry');
  if(entry)track(rpc('my_role',{},true).then(role=>{
    const links = ['manager','committee','system_admin'].includes(role)
      ? [['finance','▥','社區財務'],['vendors','▤','廠商與合約']] : [];
    if (['manager','committee','system_admin','security'].includes(role)) links.push(['rules','▤','規約查詢']);
    if(role==='security'||managesCommunity(role))links.push(['lookup','','機車位查詢']);
    const cards=links.map(([key,,label])=>guardTile(key,label)).join('');
    entry.innerHTML = '<h2 class="home-section-heading">社區營運</h2><div class="home-grid">'+cards+'</div>';
  }).catch(()=>{entry.textContent='無法讀取功能權限，請重新整理後重試。';}));
  const reader=document.querySelector('#rulesReader div');
  if(reader){
   const access=watchReader(reader);
   track((async()=>{
    await ensureSession();
    const response=await fetch(config.url+'/rest/v1/next1_rules_library?select=sections&order=id',{
      headers:{apikey:config.key,Authorization:'Bearer '+session.access_token},cache:'no-store',signal:AbortSignal.timeout(15000)
    });
    if(!response.ok)throw Error();
    const documents=await response.json();
    if(!access.valid()||!(await access.check()))return;
    reader.textContent=documents.length?'':'目前沒有可閱讀的規約。';
    for(const {sections} of documents){
      const group=document.createElement('details');
      const title=document.createElement('summary');
      title.textContent=sections[0][1];
      group.append(title);
      const article=document.createElement('article');
      article.className='rule-text';
      const nav=document.createElement('nav');
      nav.setAttribute('aria-label','文件目錄');
      const links=document.createElement('div');
      const rows=sections.slice(1);
      const toc=rows.findIndex(([,text])=>/^目\s*錄$/.test(text.trim()));
      let end=toc+1;
      while(toc>=0 && end<rows.length && /\d$/.test(rows[end][1].trim())) end++;
      const appendixKeys=new Set(rows.slice(toc+1,end).map(([,value])=>value.match(/^附件[一二三四五六七八九十]+(?:之[一二三四五六七八九十]+)?/)?.[0]).filter(Boolean));
      let meta;
      for(let i=0;i<rows.length;i++){
        if(toc>=0 && i>=toc && i<end) continue;
        const [tag,content]=rows[i];
        const text=content.trim();
        if(['文件類別','文件狀態','制定及修訂機關','施行日期'].includes(text) && i+1<rows.length){
          if(!meta){meta=document.createElement('dl');article.append(meta);}
          const pair=document.createElement('div');
          const term=document.createElement('dt');
          const value=document.createElement('dd');
          term.textContent=text;
          value.textContent=rows[++i][1];
          pair.append(term,value);
          meta.append(pair);
          continue;
        }
        const chapter=/^第[一二三四五六七八九十百\d]+章(?:\s|$)/.test(text);
        const clause=/^第[一二三四五六七八九十百\d]+條(?:\s|$)/.test(text);
        const key=text.match(/^附件[一二三四五六七八九十]+(?:之[一二三四五六七八九十]+)?(?=\s|$)/)?.[0];
        const appendix=appendixKeys.delete(key);
        const heading=chapter || appendix?'h3':clause?'h4':['h2','h3','h4'].includes(tag)?tag:'p';
        const block=document.createElement(heading);
        block.textContent=content;
        if(i===0 || i===1) block.className=i===0?'rule-publisher':'rule-name';
        if(chapter || appendix || (toc<0 && clause)){
          const jump=document.createElement('button');
          jump.type='button';
          jump.textContent=text;
          block.tabIndex=-1;
          jump.onclick=()=>{block.focus({preventScroll:true});block.scrollIntoView({block:'start'});};
          links.append(jump);
        }
        article.append(block);
      }
      if(links.childElementCount){
        const label=document.createElement('strong');
        label.textContent='快速目錄';
        nav.append(label,links);
        article.querySelector('.rule-name')?.after(nav);
      }
      group.addEventListener('toggle',async()=>{
        article.remove();
        if(group.open && await access.check(false) && group.open && access.valid())group.append(article);
      },{signal:access.signal});
      reader.append(group);
    }
  })().catch(()=>{if(access.valid())access.lock('無法讀取規約，請確認登入狀態與閱讀權限。');}));
  }
  const vendors=document.querySelector('#vendors');
  if(vendors)track(rpc('my_role',{},true).then(role=>{
    if(['manager','committee','system_admin'].includes(role))return showVendors(vendors,location.hash.endsWith('renewals'),config,async()=>{await ensureSession();return session?.access_token;});
    else vendors.textContent='此帳號無權查看廠商合約。';
  }).catch(()=>vendors.textContent='無法讀取權限，請重新登入。'));
  if(finance)track((async()=>{
    await ensureSession();
    const res=await fetch(config.url+'/rest/v1/next1_finance_snapshot?id=eq.1&select=reports',{headers:{apikey:config.key,Authorization:'Bearer '+session.access_token},signal:AbortSignal.timeout(15000)});
    if(!res.ok)throw Error();
    const [record]=await res.json();
    if(!record)throw Error();
    showFinance(finance,record.reports);
  })().catch(()=>finance.textContent='無法讀取財報，請確認帳號權限或稍後重試。'));
  const accounts=document.querySelector(".staff-accounts");if(accounts)track(mountAccounts(accounts,async(name,args)=>{await ensureSession();return api("/rest/v1/rpc/next1_test_"+name,args,true);}).catch(error=>{accounts.textContent="無法讀取帳號管理權限，請重新整理後重試。";console.warn("帳號權限讀取失敗",error.message);}));const archivePanel=document.querySelector("#archivePlan");if(archivePanel)bindArchivePlan(archivePanel);const calendar=document.querySelector('.community-calendar');if(calendar)track(mountCalendar(calendar,calendarRequest));mapResizeObserver?.disconnect();if($('.map-shell')){fitParkingMap();mapResizeObserver=new ResizeObserver(fitParkingMap);mapResizeObserver.observe($('.map-shell'));}const on=(id,event,fn)=>{const el=$('#'+id);if(el)el.addEventListener(event,fn);};on('registrationQr','click',showRegistrationQr);on('homeTop','click',()=>{window.scrollTo(0,0);document.querySelector('.home-account-bar button')?.focus();});on('rankPrev','click',()=>{showRankPage(rankPage-1);});
 on('rankNext','click',()=>{showRankPage(rankPage+1);});
 on('rankPage','change',e=>{showRankPage(Number(e.target.value));});
 on('historyForm','submit',e=>{e.preventDefault();historyYear=$('#historyYear').value;historyHousehold=$('#historyHousehold').value.trim();historySpot=$('#historySpot').value;draw();});on('historyClear','click',()=>{historyYear='';historyHousehold='';historySpot='';draw();});on('historyRetry','click',loadHistory);on('historyExport','click',exportHistory);on('switchMode','click',()=>changeMode(mode==='demo'?'cloud':'demo'));on('demoEntry','click',()=>changeMode('demo'));on('retry','click',()=>load());on('building','change',e=>{formState.building=e.target.value;formState.household=households.find(h=>h.id.replace(/-\d+F$/,'')===formState.building).id;formState.quantity=1;formState.consent=false;formState.token='';receipt=null;draw();});on('household','change',e=>{formState.household=e.target.value;formState.quantity=1;formState.consent=false;formState.token='';receipt=null;draw();});on('quantity','change',e=>formState.quantity=Number(e.target.value));on('consent','change',e=>formState.consent=e.target.checked);on('modifyToken','input',e=>formState.token=e.target.value.trim());on('registerForm','submit',async e=>{e.preventDefault();if(!formState.consent)return toast('請先閱讀並勾選同意管理辦法');await submitRegister(formState.quantity);});on('cancelReg','click',()=>ask('取消年度登記',`確定取消 ${formState.household} 的登記？需使用原修改碼。`,()=>submitRegister(0)));on('copyToken','click',()=>navigator.clipboard.writeText(receipt.token).then(()=>toast('修改碼已複製')).catch(()=>toast('請長按或選取修改碼複製')));on('mapFit','click',()=>{mapZoom=1;draw();});on('zoomIn','click',()=>{mapZoom=Math.min(2.4,+(mapZoom+.1).toFixed(1));draw();});on('zoomOut','click',()=>{mapZoom=Math.max(.5,+(mapZoom-.1).toFixed(1));draw();});on('mapStyle','click',()=>{mapStyle=mapStyle==='plan'?'grid':'plan';draw();});on('toggleTable','click',()=>{drawer=drawer==='lots'?'registrations':'lots';draw();});document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>{if(['reopen','lock','draw','waive'].includes(b.dataset.action))ask(b.textContent,b.dataset.action==='reopen'?'解除名單鎖定後，原有登記會保留。如需住戶補登或修改，請另按「重新開放收件」。':b.dataset.action==='draw'?'將一次產生全部順位並保存，本次不能重抽。':b.dataset.action==='lock'?'鎖定後住戶將無法新增或修改登記。':'僅放棄目前名額，不影響同戶另一個名額。',()=>act(b.dataset.action));else act(b.dataset.action);});document.querySelectorAll('[data-spot]:not(:disabled)').forEach(b=>b.onclick=()=>act(current()?.spot?'change_pending':'pending',Number(b.dataset.spot)));on('editSpot','click',()=>{editingRank=state.event.current_rank;broadcastDisplay(state);draw();});on('cancelEdit','click',()=>{editingRank=null;broadcastDisplay(state);draw();});on('propose','click',()=>act('pending',Number($('#spotNumber').value)));on('spotNumber','keydown',e=>{if(e.key==='Enter'){e.preventDefault();act('pending',Number(e.target.value));}});on('delegate','click',()=>{const n=available(state)[0];if(!n)return toast('已無可用車位');ask('未到場代排',`建議依編號安排 ${n} 號，請管理中心核對後再確認選位。`,()=>act('delegate',n));});on('exportResults','click',()=>openRosterExport({getSnapshot:()=>mode==='demo'?Promise.resolve(state):rpc('snapshot',{},true),loadTemplate:()=>fetchPrivateAsset(config,session?.access_token,'roster-template.jpg'),exportCSV,canExport:()=>!!session&&!!state?.is_admin,onError:toast}));on('print','click',()=>window.print());on('issueRegistrationCode','click',issueRegistrationCode);on('showApplicationReview','click',()=>$('#applicationReview')?.scrollIntoView({behavior:'smooth',block:'start'}));on('showAnnualLookup','click',()=>{$('#annualLookup')?.scrollIntoView({behavior:'smooth',block:'start'});$('#lookup')?.focus({preventScroll:true});});on('lookup','input',e=>lookQuery=e.target.value);on('annualLookupForm','submit',e=>{e.preventDefault();draw();$('#lookup')?.focus();});on('clearAnnualLookup','click',()=>{lookQuery='';draw();});on('resetDemo','click',()=>ask('重設現場演練模式','只重設目前演練進度，不影響本年度登記與選位結果。',()=>{saveDemo(demoSeed());state=null;load();}));on('fullscreen','click',()=>document.documentElement.requestFullscreen?.().catch(()=>toast('請使用瀏覽器全螢幕功能')));on('logout','click',()=>logoutSession());on('reliefActivate','submit',async e=>{
 e.preventDefault();const form=e.currentTarget,button=form.querySelector('button[type=submit]'),status=form.querySelector('[role=status]');
 if(button.disabled)return;
 status.textContent='啟用中…';
 button.disabled=true;
 try{await reliefRequest('activate',{account:form.elements.account.value.trim().toUpperCase(),code:form.elements.code.value,password:form.elements.newPassword.value});status.textContent='';form.dispatchEvent(new Event('activated'));}
 catch(err){status.textContent=err.message;}finally{button.disabled=false;}
 });on('loginForm','submit',async e=>{e.preventDefault();if(loginPending)return;const email=$('#email').value.trim(),password=$('#password').value;loginPending=true;const finishProgress=beginLoginProgress(e.currentTarget,accessLoading("正在登入"));try{session=/^(GUARD0[1-3]|NEXT0[1-7])$/i.test(email)?(await reliefRequest('login',{account:email.toUpperCase(),password})).session:await api('/auth/v1/token?grant_type=password',{email,password});sessionStorage.setItem(idleKey,String(Date.now()));session.expires_at=Date.now()/1000+session.expires_in;sessionStorage.setItem(authKey,JSON.stringify(session));finishProgress();beginPageLoading();if(location.hash==='#/home')await load();else location.hash='/home';}catch(err){const message=['TimeoutError','AbortError'].includes(err.name)?'連線逾時，請確認網路後重試。':err.message||'登入未完成，請稍後重試。';toast(message);}finally{finishProgress();loginPending=false;}});return Promise.allSettled(ready);}
function issueRegistrationCode(){
 if(mode==='demo')return toast('演練模式不核發雲端驗證碼');
 const modal=$('#modal');
 modal.innerHTML=`<h2>核發戶別驗證碼</h2><p>請先確認領取人的戶別身分，再個別交付驗證碼。重新核發會使該戶先前未使用的驗證碼失效。</p><form id="issueCodeForm"><label class="field">戶別<select id="issueHousehold">${households.map(h=>`<option value="${esc(h.id)}">${esc(h.id)}</option>`).join('')}</select></label><p id="issueCodeStatus" role="status"></p><button type="submit" class="primary">確認身分後核發</button><button type="button" id="closeIssueCode">關閉</button></form>`;
 modal.showModal();$('#closeIssueCode').onclick=()=>{modal.close();modal.innerHTML='';};
 $('#issueCodeForm').onsubmit=async event=>{event.preventDefault();const button=event.submitter||$('#issueCodeForm button[type="submit"]');button.disabled=true;try{
  const household=$('#issueHousehold').value;
  const code=await rpc('issue_registration_code',{p_household:household},true);
  $('#issueCodeStatus').innerHTML=`<b>${esc(household)}</b> 驗證碼（僅本次顯示）：<input readonly aria-label="核發的戶別驗證碼" value="${esc(code)}"><br>請個別交付此戶，登記後沿用為修改碼。`;
 }catch(error){$('#issueCodeStatus').textContent=error.message;}finally{button.disabled=false;}};
}
async function submitRegister(quantity){if(busy)return;if(!healthy)return toast('請先恢復資料連線');if(mode!=='demo'&&!formState.token)return toast('請輸入管理中心核發的本戶驗證碼或原修改碼');const token=formState.token||randomToken(),household=formState.household;busy=true;try{if(mode==='demo'){if(state.event.phase!=='registration')throw Error('登記已截止');const quota=households.find(h=>h.id===household)?.quota;if(!quota||quantity>quota)throw Error('超過本戶可申請名額');const tokens=JSON.parse(localStorage.getItem('next1-demo-tokens')||'{}'),r=state.registrations.find(r=>r.household===household);if(r&&tokens[household]!==token)throw Error('此戶已有登記，請使用原修改碼，或洽管理中心協助');if(quantity===0){if(!r)throw Error('查無登記');state.registrations=state.registrations.filter(item=>item!==r);}else{if(r)r.quantity=quantity;else state.registrations.push({household,quantity,sample:false,registered_at:new Date().toISOString()});tokens[household]=token;}localStorage.setItem('next1-demo-tokens',JSON.stringify(tokens));state.event.revision++;saveDemo(state);accept(state);}else accept(await rpc('register',{p_household:household,p_quantity:quantity,p_token:token,p_consent:formState.consent,p_version:state.event.rules_version},false));if(quantity){receipt={household,quantity,token};formState.token=token;}else receipt=null;toast(quantity?'年度登記已保存':'年度登記已取消');}catch(e){toast(e.message);}finally{busy=false;draw();}}
channel.onmessage=e=>{const m=e.data;if(route()==='display'&&m.type==='private-plan'){if(privatePlan&&JSON.stringify(privatePlan)===JSON.stringify(m.plan)){privatePlanSeen=Date.now();return;}try{privatePlanSeen=Date.now();if(JSON.stringify(privatePlan)!==JSON.stringify(m.plan)){privatePlan=validatePlan(m.plan);draw();}}catch{clearPrivatePlan();}return;}if(route()==='display'&&m.type==='clear-private-plan'){clearPrivatePlan();draw();return;}if(testing&&m.type==='request'&&route()==='admin'&&state?.is_admin)broadcastDisplay(state);if(m.type==='ping'&&route()==='display')channel.postMessage({type:'ack'});if(m.type==='ack'){displayConnected=true;lastAck=Date.now();}if(m.type==='state'&&route()==='display'){if(m.mode!==mode||!state||m.state.event.revision>=state.event.revision){if (state?.event.phase === 'locked' && m.state.event.phase === 'drawn') {
 startReveal(m.state.lots, draw);
}
if(m.state.event.phase==='completed' && Number.isInteger(m.rankPage))rankPage=Math.max(0,m.rankPage);mode=m.mode;editingRank=m.editingRank ?? null;state=m.state;healthy=true;draw();}channel.postMessage({type:'ack'});}};
window.addEventListener('resize',fitParkingMap);window.addEventListener('storage',e=>{if(e.key===demoKey&&mode==='demo')load();});window.addEventListener('hashchange',()=>{receipt=null;beginPageLoading();load();});setInterval(()=>{if(route()==='admin'){channel.postMessage({type:'ping'});if(session&&state?.is_admin&&privatePlan)channel.postMessage({type:'private-plan',plan:privatePlan});const h=$('#displayHealth');if(h&&displayConnected)h.textContent=Date.now()-lastAck<5000?'● 投放畫面已連接':'投放畫面未回應，請先檢查';}},1500);setInterval(()=>{if(mode==='cloud'&&route()==='display')load();},12000);if(route()==='display'){session=null;if(testing)channel.postMessage({type:'request'});}beginPageLoading();load();

setInterval(()=>{if(route()==='display'&&privatePlan&&Date.now()-privatePlanSeen>10000){clearPrivatePlan();draw();}},3000);






