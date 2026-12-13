import {showActivationNotice} from './activation-notice.mjs';
import {households} from '../engine.mjs';
import {assignmentStatus,validatePeriod,termEndExclusive} from './people-dates.mjs';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=v=>v?new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(v.length===10?v+'T00:00:00+08:00':v)).replaceAll('-','/'):'未設定';
const stamp=v=>v?new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(new Date(v)).replaceAll('-','/'):'未設定';
const titles=['主任委員','副主任委員','財務委員','監察委員','委員'];
function sampleRoster(){
 const seats=[
   ['主任委員','林安禾','215-8F'],['副主任委員','陳庭宇','217-9F'],
   ['財務委員','吳予晴','219-6F'],['監察委員','許明岳','221-3F'],
   ['委員','周若青','223-5F'],['委員','李其恩','225-4F'],['委員','鄭知遠','225-1-3F'],
   ['早班','江晨安'],['晚班','方夜平'],['機動班','高承宇']
 ];
 const people=[],terms=[];
 seats.forEach(([title,name,household],index)=>{
   const kind=household?'committee':'security';
   const currentId='sample-'+index;
   const formerId='former-'+index;
   const predecessors=['葉清和','何思齊','徐立文','潘宜庭','洪雅竹','蘇晴川','邱以寧','馬朝暉','郭星宇','趙明軒'];
   people.push({id:currentId,kind,name},{id:formerId,kind,name:predecessors[index]});
   for(const year of [2024,2025,2026]){
     const person_id=year===2026||(year===2025&&index===0)?currentId:formerId;
     terms.push({id:currentId+'-'+year,person_id,title,year,household,starts:year+'-01-01',ends:year+'-12-31'});
   }
 });
 return {people,terms};
}
const isOpen=a=>!a.closed_at&&(!a.ends||Date.parse(a.ends)>Date.now());
function issueProblem(root,status){
 const d=document.createElement('dialog');
 d.className='issue-confirm';
 d.setAttribute('aria-labelledby','issue-error-title');
 const denied=status===401||status===403;
 const message=denied?'請確認配發仍在有效期間，並以社區經理或系統管理員身分重新登入，於登入後 5 分鐘內核發。':status===429?'操作次數過多，請稍後再試。':'請先重新整理並確認帳號的配發及核發狀態，避免重複核發。若仍有問題，請聯絡系統管理員。';
 d.innerHTML=`<form method="dialog"><h2 id="issue-error-title">${denied?'無法核發啟用碼':status===429?'請稍後再核發':'無法確認核發結果'}</h2><p>${message}</p><div class="issue-actions"><button value="cancel" autofocus>我知道了</button></div></form>`;
 root.append(d);d.onclose=()=>d.remove();d.showModal();
}
function confirmIssue(root, title, account) {
  const dialog = document.createElement('dialog');
  dialog.className = 'issue-confirm';
  dialog.setAttribute('aria-labelledby', 'issue-heading');
  dialog.setAttribute('aria-describedby', 'issue-impact');
  dialog.innerHTML = `<form method="dialog">
    <h2 id="issue-heading">核發新的啟用碼？</h2>
    <p class="issue-account"></p>
    <p id="issue-impact">核發後，這個帳號目前的登入連線將會失效。請將新的啟用通知私訊交給本次配發人員。</p>
    <div class="issue-actions">
      <button value="cancel" autofocus>取消</button>
      <button value="issue">核發啟用碼</button>
    </div>
  </form>`;
  dialog.querySelector('.issue-account').textContent = title + ' · ' + account;
  root.append(dialog);
  return new Promise(resolve => {
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(dialog.returnValue === 'issue');
    }, {once: true});
    dialog.showModal();
  });
}
export function peopleShell(){return '<section class="people-page"><a href="#/home">← 管理首頁</a><div class="people-root" aria-live="polite">正在載入人員與帳號…</div></section>';}
export async function mountPeople(root,rpc,issueRelief){
 const params=new URLSearchParams(location.hash.split('?')[1]);
 const accounts=params.get('panel')==='accounts'||params.get('view')==='relief-issue';
 const sample=!accounts&&params.get('sample')==='1';
 let data,tab=accounts?'accounts':'committee',search='',year='',busy=false;
 const host=root.querySelector('.people-root');
 async function load(){if(sample){data=sampleRoster();render();return;}try{const [people,access]=await Promise.all([rpc('people_read',{},true),rpc('people_bindings',{},true)]);data={...people,...access};if(root.isConnected)render();}catch(e){host.replaceChildren();const p=document.createElement('p');p.role='alert';p.textContent=e.message||'讀取失敗';host.append(p);}}
 const person=id=>data.people.find(p=>p.id===id),term=id=>data.terms.find(t=>t.id===id);
 function householdLabel(id){return id.replace(/-(\d+)F$/,' 號 $1 樓');}
 function householdField(value=''){
   return `<label>代表戶別（選填）<select name="household"><option value="">戶別待補</option>${households.map(h=>`<option value="${esc(h.id)}" ${h.id===value?'selected':''}>${esc(householdLabel(h.id))}</option>`).join('')}</select></label>`;
 }
 function termRow(t,readOnly=false){
   const p=person(t.person_id);
   if(sample||readOnly)return `<section class="person-term"><div><b>${esc(t.term_name??p.name)}</b><small>${esc(t.year)} 年度</small></div><p>${p.kind==='committee'?(t.household?esc(householdLabel(t.household)):'戶別待補')+' · ':''}${date(t.starts)} 至 ${date(t.ends)}</p></section>`;
   return `<section class="person-term"><div><b>${esc(p.name)}${p.kind==='committee'?' · '+(t.household?esc(householdLabel(t.household)):'戶別待補'):''}</b><small>${esc(t.year)} 年度</small><button class="staff-edit" data-edit-term="${esc(t.id)}">修改</button></div><p>${date(t.starts)} 至 ${t.ends?date(t.ends):'持續任職'}</p><details><summary>人員資料</summary><button data-rename="${esc(p.id)}">修改姓名</button> <a href="#/home?view=people&amp;panel=accounts&amp;term=${encodeURIComponent(t.id)}">查看登入帳號</a></details></section>`;
 }
 function roleCards(){
   const committee=tab==='committee';
   const roles=committee?[...titles]:['早班','晚班','機動班'];
   const terms=data.terms.filter(t=>person(t.person_id)?.kind===tab);
   if(!committee&&terms.some(t=>t.title==='保全人員'))roles.push('保全人員');
   const today=sample?'2026-12-07':new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei'}).format(new Date());
   const matches=t=>(!year||String(t.year)===year)&&(t.term_name??person(t.person_id).name).includes(search);
   const filtered=!!(search||year);
   const cards=roles.map(title=>{
     const all=terms.filter(t=>t.title===title).sort((a,b)=>b.starts.localeCompare(a.starts));
     const visible=all.filter(matches);
     if(filtered&&!visible.length)return '';
     const current=t=>t.starts<=today&&(!t.ends||t.ends>=today);
     const active=visible.filter(current);
     const past=visible.filter(t=>t.ends&&t.ends<today);
     const future=visible.filter(t=>t.starts>today);
     const seats=title==='委員'?3:1;
     const legacy=title==='保全人員';
     const vacancy=seats-all.filter(current).length;
     return `<article class="person-card directory-person"><div class="person-heading"><h2>${title}</h2><small>${legacy?'待確認班別':seats+(committee?' 席':' 位')}</small></div><p class="people-muted">${filtered?'符合條件的現任 '+active.length+' 人':active.length?'現任 '+active.length+' 人'+(vacancy>0&&!legacy?' · 缺額 '+vacancy+' 席':''):'目前出缺'}</p>${active.map(t=>termRow(t)).join('')}${past.length?`<details ${filtered?'open':''}><summary>歷任紀錄（${past.length}）</summary>${[...new Set(past.map(t=>t.year))].sort((a,b)=>b-a).map(y=>{const records=past.filter(t=>t.year===y);return `<details ${filtered?'open':''}><summary>${y} 年度 · ${records.length} 筆</summary>${records.map(t=>termRow(t,true)).join('')}</details>`;}).join('')}</details>`:''}${future.length?`<details><summary>其他已登錄任期（${future.length}）</summary>${future.map(t=>termRow(t)).join('')}</details>`:''}${legacy||sample?'':`<button class="person-add-term" data-position="${title}">＋ 新增任職</button>`}</article>`;
   }).join('');
   const unassigned=data.people.filter(p=>p.kind===tab&&!year&&p.name.includes(search)&&!terms.some(t=>t.person_id===p.id));
   return `<div class="people-grid">${cards||'<p>沒有符合條件的任職紀錄。</p>'}</div>${unassigned.length?`<details><summary>尚無任職紀錄的人員（${unassigned.length}）</summary>${unassigned.map(p=>`<p>${esc(p.name)} <button data-rename="${esc(p.id)}">修改姓名</button></p>`).join('')}</details>`:''}`;
 }
 function render(){
 host.innerHTML=`<header class="people-hero"><div><p class="people-eyebrow">系統管理</p><h1>${accounts?'登入帳號管理':'人員名冊'}</h1></div>${accounts||sample?'':'<button class="people-primary" data-new>＋ 新增人員</button>'}</header>${accounts?'':sample?'<p>建檔示範 · 虛構資料 · 以 2026/12/07 為準　<a href="#/home?view=people">返回人員名冊</a></p>':'<p><a href="#/home?view=people&amp;sample=1">查看建檔示範</a></p>'}${accounts?'':`<nav class="people-tabs" aria-label="人員分類"><button data-tab="committee" aria-pressed="${tab==='committee'}">社區委員 <small>${data.people.filter(p=>p.kind==='committee').length}</small></button><button data-tab="security" aria-pressed="${tab==='security'}">保全人員 <small>${data.people.filter(p=>p.kind==='security').length}</small></button></nav>`}<div class="people-tools"><label>搜尋姓名<input type="search" value="${esc(search)}" placeholder="輸入人員姓名" data-search></label><label>任職年度<select data-year><option value="">全部年度</option>${[...new Set(data.terms.map(t=>t.year))].sort((a,b)=>b-a).map(y=>`<option ${String(y)===year?'selected':''}>${y}</option>`).join('')}</select></label></div>${accounts&&params.has('term')?'<a href="#/home?view=people&amp;panel=accounts">顯示全部固定帳號</a>':''}${accounts?accountView():roleCards()}`;
 host.querySelectorAll('[data-position]').forEach(b=>b.onclick=()=>addTerm(b.dataset.position));

 host.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render();});host.querySelector('[data-search]').onchange=e=>{search=e.target.value.trim();render();};host.querySelector('[data-year]').onchange=e=>{year=e.target.value;render();};host.querySelector('[data-new]')?.addEventListener('click',addPerson);host.querySelector('[data-empty-add]')?.addEventListener('click',addPerson);
 host.querySelectorAll('[data-plan-slot]').forEach(f=>f.onsubmit=e=>{e.preventDefault();assign(f.elements.term.value,f.dataset.planSlot)});
 host.querySelectorAll('[data-rename]').forEach(button=>button.onclick=()=>{
   const p=person(button.dataset.rename);
   dialog('修改姓名',`<label>姓名<input name="name" value="${esc(p.name)}" required maxlength="60"></label>`,'rename',{id:p.id,original:p.name});
 });
 host.querySelectorAll('[data-edit-term]').forEach(button=>button.onclick=()=>{
   const t=term(button.dataset.editTerm), committee=person(t.person_id).kind==='committee';
   const choices=committee?titles:['早班','晚班','機動班'];
   const options=[...new Set([...choices,t.title])].map(title=>`<option ${title===t.title?'selected':''}>${esc(title)}</option>`).join('');
   dialog('修改任職資料',`<label>${committee?'職稱':'班別'}<select name="title">${options}</select></label>${committee?householdField(t.household):''}<div class="people-form-grid"><label>任期開始日<input type="date" name="starts" required value="${esc(t.starts)}"></label><label>任期結束日<input type="date" name="ends" ${committee?'required':''} value="${esc(t.ends||'')}"></label></div>`,'edit_term',{id:t.id,original:{title:t.title,starts:t.starts,ends:t.ends||null,household:t.household||null}});
 });
 host.querySelectorAll('[data-person]').forEach(b=>b.onclick=()=>addTerm(b.dataset.person));host.querySelectorAll('[data-term]').forEach(b=>b.onclick=()=>assign(b.dataset.term));host.querySelectorAll('[data-close-assignment]').forEach(b=>b.onclick=()=>endAssignment(b.dataset.closeAssignment));host.querySelectorAll('[data-issue-relief]').forEach(button=>button.onclick=async()=>{
   button.disabled=true;
   try {
     const account=button.dataset.slot;
     const slot=data.slots.find(item=>item.code===account);
     const title=slot?.role==='security' && !slot.title.includes('保全') ? slot.title+'保全' : slot?.title||account;
     if (!await confirmIssue(root,title,account) || !button.isConnected) return;
     const assignment=data.assignments.find(a=>a.id===button.dataset.issueRelief);
     const issuedAt=Date.now();
     if(!assignment||assignmentStatus(assignment,issuedAt)!=='配發期間內'){await load();issueProblem(root,403);return;}
     const result=await issueRelief(button.dataset.issueRelief,account);
     const codeEnd=new Date(result.expires_at||result.expiresAt||issuedAt+600000).getTime();
     const deadline=Math.min(codeEnd,assignment.ends?Date.parse(assignment.ends):Infinity);
     const expiry=stamp(new Date(deadline).toISOString());
     await load();
     if(Date.now()>=deadline){issueProblem(root,403);return;}
     if(root.isConnected)showActivationNotice(root,title,account,result.code,expiry);
   }
   catch(err){if(root.isConnected)issueProblem(root,err?.status);}finally{button.disabled=false;}
 });host.querySelectorAll('[data-bind]').forEach(b=>b.onclick=()=>bindAccount(b.dataset.bind));host.querySelectorAll('[data-revoke]').forEach(b=>b.onclick=()=>revokeBinding(b.dataset.revoke));
 }
 function accountView(){return `<div class="people-grid">${data.slots.slice().sort((a,b)=>a.role.localeCompare(b.role)||a.code.localeCompare(b.code)).map(s=>{const aa=data.assignments.filter(a=>a.slot===s.code&&(!year||String(term(a.term_id)?.year)===year)&&(!search||person(term(a.term_id)?.person_id)?.name.includes(search)));const eligible=data.terms.filter(t=>(!t.ends||Date.parse(termEndExclusive(t.ends)+"+08:00")>Date.now())&&person(t.person_id)?.kind===s.role&&(t.title===s.title||(s.role==='security'&&t.title==='保全人員'))&&!data.assignments.some(a=>a.term_id===t.id&&isOpen(a))&&(!year||String(t.year)===year)&&(!search||person(t.person_id)?.name.includes(search)));
 const focus=params.get('term');
 if(focus&&!eligible.some(t=>t.id===focus)&&!aa.some(a=>a.term_id===focus))return '';
 if((search||year)&&!aa.length&&!eligible.length)return '';
 const now=Date.now();
 const active=data.assignments.find(a=>a.slot===s.code&&Date.parse(a.starts)<=now&&(!a.ends||now<Date.parse(a.ends)));
 const holder=active?person(term(active.term_id)?.person_id)?.name:'';
 return `<article class="person-card account-card"><div class="person-top"><span class="people-chip">${esc(s.title)}</span></div><h2>${s.code}</h2><p class="people-muted">${s.role==='committee'?'社區委員':'保全人員'} · ${active?'目前配發：'+esc(holder):'目前無配發人員'}</p>${eligible.length?`<form data-plan-slot="${esc(s.code)}"><label>配發對象<select name="term" required><option value="">選擇任職人員</option>${eligible.map(t=>`<option value="${esc(t.id)}" ${focus===t.id?'selected':''}>${esc(person(t.person_id)?.name)} · ${esc(t.year)} 年度</option>`).join('')}</select></label><button type="submit">建立配發</button></form>`:''}<div class="people-timeline">${aa.map(a=>{const t=term(a.term_id),p=person(t?.person_id);return `<section><b>${esc(p?.name)} · ${esc(t?.title)}</b><small>${date(a.starts)} → ${a.ends?date(a.ends):'未設定結束日'}</small><span class="people-chip">${assignmentStatus(a)}</span><details><summary>配發詳細紀錄</summary><p>開始：${stamp(a.starts)}<br>結束：${stamp(a.ends)}<br>登錄：${stamp(a.created_at)}<br>結束登錄：${stamp(a.closed_at)}<br>紀錄識別：${a.id}</p></details>${bindingView(a)}${active?.id===a.id?`<button data-slot="${esc(a.slot)}" data-issue-relief="${a.id}">核發六位啟用碼</button>`:''}${isOpen(a)?`<button data-close-assignment="${a.id}">結束配發</button>`:a.closed_at?'<span class="people-chip">已登錄結束時間</span>':''}</section>`;}).join('')||'<p class="person-empty">尚無配發紀錄</p>'}</div></article>`;}).join('')||'<p>目前沒有符合條件的配發紀錄。</p>'}</div>`;}
 function bindingView(a){
  const bb=data.bindings.filter(b=>b.assignment_id===a.id),live=bb.find(b=>!b.revoked_at);
  return `<div class="people-binding">${bb.map(b=>{const acc=data.accounts.find(x=>x.user_id===b.user_id);return `<div><b>${esc(acc?.email||'歷史帳號 '+b.user_id.slice(0,8))}</b><span class="people-chip">${b.revoked_at?'已解除配對':'已配對'}</span><p>配對時間：${stamp(b.created_at)}${b.revoked_at?`<br>解除時間：${stamp(b.revoked_at)}<br>原因：${esc(b.reason)}`:''}</p>${!b.revoked_at?`<button data-revoke="${b.id}">解除配對</button>`:''}</div>`;}).join('')||'<p>尚未配對實際登入帳號</p>'}${!live&&isOpen(a)&&!/^(GUARD0[1-3]|NEXT0[1-7])$/.test(a.slot)&&(!a.ends||new Date(a.ends)>new Date())?`<button class="people-primary" data-bind="${a.id}">配對登入帳號</button>`:''}</div>`;
 }
 function bindAccount(id){
  const a=data.assignments.find(a=>a.id===id),t=term(a.term_id),p=person(t.person_id);
  const accounts=data.accounts.filter(x=>x.role===p.kind&&x.enabled&&x.verified&&(!x.person_id||x.person_id===p.id));
  dialog('配對實際登入帳號',`<p>${esc(p.name)} · ${esc(t.title)} · ${esc(a.slot)}</p><label>本人登入帳號<select name="user_id" required><option value="">${accounts.length?'請選擇':'目前沒有符合條件的帳號'}</option>${accounts.map(x=>`<option value="${esc(x.user_id)}">${esc(x.email)}</option>`).join('')}</select></label><p class="people-muted">只列出已啟用、已驗證且角色相符的帳號。沒有可選帳號時，請先完成登入帳號建立與角色設定。</p><p>一個登入帳號固定對應一位人員，交接請使用接任者自己的帳號。配對完成後，該人員須登出再重新登入；原有登入不會直接取得新配對的權限。</p>`,'bind',{assignment_id:id});
 }
 function revokeBinding(id){
  const b=data.bindings.find(b=>b.id===id),acc=data.accounts.find(x=>x.user_id===b.user_id);
  dialog('解除帳號配對',`<p>${esc(acc?.email||b.user_id)}</p><p>解除後立即停止此配對的後台資料存取，歷史紀錄保留。已下載的資料不會被遠端刪除。</p><label>解除原因<input name="reason" required maxlength="200" autocomplete="off" placeholder="例如：離任、配對更正"></label>`,'revoke',{id});
 }
 function dialog(title,body,action,extra={}){const d=document.createElement('dialog');d.className='people-dialog';d.setAttribute('aria-label',title);d.innerHTML=`<form><div class="people-dialog-head"><h2>${title}</h2><button type="button" data-dismiss aria-label="關閉">×</button></div>${body}<p class="people-form-error" role="alert"></p><div class="people-dialog-actions"><button type="button" data-dismiss>取消</button><button class="people-primary" type="submit">儲存</button></div></form>`;d.querySelectorAll('select').forEach(select=>{const wrap=document.createElement('span');wrap.className='people-select-wrap';select.replaceWith(wrap);wrap.append(select);});document.body.append(d);d.onclose=()=>d.remove();d.querySelectorAll('[data-dismiss]').forEach(b=>b.onclick=()=>{if(!busy)d.close();});d.oncancel=e=>{if(busy)e.preventDefault();};d.querySelector('form').onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;d.querySelectorAll('button').forEach(b=>b.disabled=true);try{const fields=Object.fromEntries(new FormData(e.target));const context=action==='assign'?term(extra.term_id):action==='close'?data.assignments.find(a=>a.id===extra.id):null;const error=validatePeriod(action==='edit_term'?'term':action,fields,context);if(error)throw new Error(error);if(['assign','close'].includes(action)){for(const key of ['starts','ends']){if(key in fields)fields[key]=fields[key]?fields[key]+'+08:00':null;}}await rpc(['bind','revoke'].includes(action)?'people_bind':'people_change',{p_action:action,p_data:{...extra,...fields}},true);d.close();await load();}catch(err){d.querySelector('[role=alert]').textContent=err.message||'儲存失敗';}finally{busy=false;d.querySelectorAll('button').forEach(b=>b.disabled=false);}};d.showModal();return d;}
 function addPerson(){dialog('新增人員','<p>只需姓名與人員類別，不收集電話或身分證字號。</p><label>姓名<input name="name" required maxlength="60" autocomplete="off"></label><label>人員類別<select name="kind"><option value="committee">社區委員</option><option value="security">保全人員</option></select></label>','person');}
 function addTerm(title){
   const choices=data.people.filter(p=>p.kind===tab).map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');
   const d=dialog('新增任職',`<p>${esc(title)}</p><label>任職人員<select required name="person_id"><option value="">選擇人員</option>${choices}</select></label>${tab==='committee'?householdField():''}<p class="people-muted">首次任職者請先在名冊新增人員。</p><label>年度<input name="year" type="number" min="2000" max="2200" value="${new Date().getFullYear()}" required></label><div class="people-form-grid"><label>任期開始日<input name="starts" type="date" required></label><label>任期結束日<input name="ends" type="date" ${tab==='committee'?'required':''}></label></div>`,'term',{title});
   if(tab==='committee')d.querySelector('[name=person_id]').onchange=e=>{
     const prior=data.terms.filter(t=>t.person_id===e.target.value).sort((a,b)=>b.starts.localeCompare(a.starts))[0];
     d.querySelector('[name=household]').value=prior?.household||'';
   };
 }
 function assign(id,code){const t=term(id),p=person(t.person_id),current=data.assignments.find(a=>a.term_id===id&&isOpen(a));if(current){tab='accounts';search=p.name;render();host.querySelector('[data-close-assignment="'+current.id+'"]')?.closest('article')?.scrollIntoView({block:'center'});return;}const slots=data.slots.filter(s=>!code||s.code===code).filter(s=>s.title===t.title||(p.kind==="security"&&t.title==="保全人員"&&s.role==="security"));const lastEnd=Math.max(Date.parse(t.starts+'T00:00:00+08:00'),...data.assignments.filter(a=>(a.term_id===id||a.slot===code)&&a.ends&&Date.parse(a.ends)<=Date.now()).map(a=>Date.parse(a.ends)));
 const initial=new Date(Math.ceil(lastEnd/1000)*1000+28800000).toISOString().slice(0,19);
 dialog('建立帳號配發規劃',`<p>${esc(p.name)} · ${esc(t.title)}<br>${date(t.starts)} 至 ${t.ends?date(t.ends):'持續任職'}</p><label>對應帳號<select name="slot" required>${code?'':'<option value="">請選擇</option>'}${slots.map(s=>`<option value="${esc(s.code)}">${esc(s.title)} · ${esc(s.code)}</option>`).join('')}</select></label><label>配發開始時間<input type="datetime-local" name="starts" step="1" value="${initial}" required></label><label>配發結束時間<input type="datetime-local" name="ends" step="1" value="${t.ends?termEndExclusive(t.ends):''}" ${t.ends?'required':''}></label><p class="people-muted">臺灣時間，同日交接可指定時分秒。結束時間不含該秒，新配發可自同一時間開始。結束時間預設為任職結束日的次日 00:00:00，涵蓋最後一天。此操作不會啟用登入權限。</p>`,'assign',{term_id:id});}
 function endAssignment(id){const a=data.assignments.find(a=>a.id===id);dialog('結束配發紀錄',`<p>${esc(a.slot)}：保留歷次配發資料，不刪除紀錄。</p><label>結束時間<input type="datetime-local" name="ends" step="1" required></label><p class="people-muted">結束時間到達後，已配對帳號會失去此配發的存取權限。需要立即停用時，請使用「解除配對」。</p>`,'close',{id});}
 await load();
}
