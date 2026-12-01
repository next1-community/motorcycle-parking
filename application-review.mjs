import {renderTerms} from './registration-terms.mjs?v=20261124';
export const APPLICATION_DECLARATION='本人確認申請資料屬實。如經查證有未經所有權人同意而冒用戶別，或其他不實登記情事，將取消不實申請者本年度抽籤資格；遭冒用戶別之合法申請權益不受影響。';
export const AUTHORIZATION='我已取得登記戶別所有權人同意，使用該戶本年度抽籤名額，並同意配合管理中心核對授權。';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const relationNames={owner:'該戶所有權人',tenant:'該戶承租人',borrower:'本社區其他住戶（借用名額）',legacy:'既有登記，待補資料'};
const statuses={pending:'待經理核對',approved:'核對通過',rejected:'未通過',cancelled:'已取消'};
let draft={household:'',quantity:0,relationship:'',resident:'',authorized:false,consent:false,token:'',editing:false},receipt=null,duplicate=false,submitting=false,lastVersion=null;
function options(hs,selected){return `<option value="" ${!selected?'selected':''}>請選擇</option>`+hs.map(h=>`<option value="${esc(h.id)}" ${h.id===selected?'selected':''}>${esc(h.id.replace('-', ' 號 '))}</option>`).join('');}
export function validateApplication(d,hs){
 if(!d.household)return '請選擇登記戶別';
 const quota=hs.find(h=>h.id===d.household)?.quota;
 if(!d.quantity)return '請選擇申請抽籤名額';
 if(!quota||d.quantity<1||d.quantity>quota)return '申請名額超過該戶上限';
 if(!['owner','tenant','borrower'].includes(d.relationship))return '請選擇申請人身分';
 if(d.relationship!=='owner'&&!d.authorized)return '請確認已取得所有權人同意';
 if(d.relationship==='borrower'&&(!hs.some(h=>h.id===d.resident)||d.resident===d.household))return '請選擇與登記戶別不同的實際居住戶別';
 if(!d.consent)return '請閱讀並勾選同意管理辦法及申請聲明';
 return '';
}
export function duplicateNotice(){return `<section class="duplicate-notice" role="alert" tabindex="-1"><span class="duplicate-icon" aria-hidden="true">!</span><div><p class="duplicate-eyebrow">申請提醒</p><h2>此戶別已送出申請，無法重複申請</h2><p>無須再次登記。如需變更或取消，請使用原申請修改碼。</p><div class="duplicate-help"><strong>忘記修改碼？</strong><p>請直接聯繫管理中心，由管理中心協助調整，無須重新申請。</p></div><div class="duplicate-actions"><button type="button" class="primary" id="duplicateLookup">查詢／修改原申請</button><button type="button" id="duplicateBack">返回申請表</button></div></div></section>`;}
export function renderApplication(state){
 if(lastVersion!==state.event.rules_version){draft.consent=false;lastVersion=state.event.rules_version;}
 const hs=state.households||[],quota=hs.find(h=>h.id===draft.household)?.quota||1;
 return `<style>.duplicate-notice{display:grid;grid-template-columns:48px minmax(0,1fr);gap:20px;margin:28px 0;padding:28px;border:1px solid #e6c68b;border-radius:20px;background:#fffaf0;color:#173f44}.duplicate-icon{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:#f7dfac;color:#875411;font-size:26px;font-weight:800}.duplicate-eyebrow{font-size:13px;font-weight:700;color:#87632c;margin:0 0 8px}.duplicate-notice h2{font-size:clamp(20px,3vw,26px);line-height:1.5;margin:0 0 12px}.duplicate-notice p{line-height:1.8}.duplicate-help{background:#fff;border-radius:12px;padding:18px 20px;margin:20px 0}.duplicate-help p{margin:6px 0 0}.duplicate-actions{display:flex;gap:14px;flex-wrap:wrap}.duplicate-actions button{min-height:48px;padding:12px 22px;border-radius:10px}.duplicate-actions .primary{background:#176358;color:#fff;border-color:#176358}.duplicate-actions button:not(.primary){background:white;color:#176358;border:1px solid #a6bbb5}.resident-application form[hidden]{display:none!important}@media(max-width:550px){.duplicate-notice{grid-template-columns:1fr;padding:20px;gap:12px}.duplicate-actions{flex-direction:column}.duplicate-actions button{width:100%}}.resident-title .application-status{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;width:auto;max-width:100%;white-space:nowrap;line-height:1.4;vertical-align:middle;padding:7px 14px;margin:4px 0 14px;border-radius:999px}.resident-title .application-status+p{margin-top:0;line-height:1.8;overflow-wrap:break-word}.resident-application select{max-width:100%;min-width:0}@media(max-width:550px){.resident-title .application-status{font-size:13px;min-height:32px}.resident-title{min-width:0}}</style><div class="resident-application"><section class="card"><div class="resident-title"><h1>${esc((state.event.title||'2027 年度機車位抽籤').replace('抽籤','登記申請'))}</h1><p>使用期間：2027 年 4 月 1 日至 2028 年 3 月 31 日</p><span class="pill application-status">${state.event.phase==='registration'&&!state.event.intake_closed?'開放申請':state.event.registration_starts_at&&new Date(state.event.server_now||Date.now())<new Date(state.event.registration_starts_at)?'尚未開放':'申請已截止'}</span>${state.event.registration_starts_at?`<p>報名開始：${esc(new Date(state.event.registration_starts_at).toLocaleString('zh-TW',{timeZone:'Asia/Taipei',hour12:false}))}（台灣時間）<br>報名截止：${state.event.registration_ends_at?esc(new Date(state.event.registration_ends_at).toLocaleString('zh-TW',{timeZone:'Asia/Taipei',hour12:false})):'待公告'}</p>`:''}<div class="registration-guidance"><p class="registration-guidance-lead">送出後即完成登記，無須現場等候。</p><p class="registration-guidance-detail">如資料有需補充或確認之處，管理中心將另行聯繫。請留意登記截止前的戶別名單公告。</p></div></div><div class="application-notice">每戶依原有名額上限申請。同一人可使用自己戶別及經所有權人同意的其他戶別名額，請按戶別分別填寫；同戶請勿重複送件。</div>
 ${duplicate?duplicateNotice():''}
 ${receipt?`<div class="success" role="status"><h2>${esc(receipt.household)} · ${['pending','approved'].includes(receipt.status)?'已完成申請':receipt.status==='rejected'?'請洽管理中心確認':esc(statuses[receipt.status]||receipt.status)}</h2><p>${['pending','approved'].includes(receipt.status)?'已收到您的機車位登記申請，無須現場等候。如資料有需補充或確認之處，管理中心將另行聯繫。':''}</p><p>社區將於登記截止前公布已完成登記的戶別名單，請留意公告；如未列入您的戶別，請洽管理中心確認。</p><p>請保存修改碼，僅於需要修改或取消申請時使用。</p><div class="receipt-code"><label for="applicationReceiptCode">申請修改碼</label><input id="applicationReceiptCode" readonly aria-label="本次申請修改碼" value="${esc(draft.token)}"></div><div class="receipt-actions"><button class="receipt-primary" type="button" id="applicationCopy">複製修改碼</button><button class="receipt-secondary" type="button" id="applicationNext">申請其他戶別</button></div></div>`:''}
 <details class="application-lookup"><summary>查詢、修改或取消已送出的申請</summary><label class="field">原申請戶別<select id="applicationLookupHousehold">${options(hs,draft.household)}</select></label><label class="field">原申請修改碼<input id="applicationLookupToken" autocomplete="off" placeholder="貼上申請完成時取得的修改碼"></label><button type="button" id="applicationLookup">查詢申請</button><p class="note">修改碼不必事先領取，首次送出後會顯示。遺失請洽管理中心核對，勿重複登記。</p></details>
 <form id="applicationForm" ${duplicate?'hidden':''}><h2>${draft.editing?'修改申請':'填寫申請'}</h2><label class="field">登記戶別<select id="applicationHousehold" required ${draft.editing?'disabled':''}>${options(hs,draft.household)}</select></label><label class="field">申請抽籤名額<select id="applicationQuantity" required><option value="" ${!draft.quantity?'selected':''}>請選擇</option>${Array.from({length:quota},(_,i)=>i+1).map(n=>`<option value="${n}" ${draft.quantity===n?'selected':''}>${n} 個名額</option>`).join('')}</select></label><label class="field">申請人與登記戶別的關係<select id="applicationRelationship" required><option value="" ${!draft.relationship?'selected':''}>請選擇</option>${Object.entries(relationNames).filter(([k])=>k!=='legacy').map(([k,v])=>`<option value="${k}" ${draft.relationship===k?'selected':''}>${v}</option>`).join('')}</select></label>
 ${draft.relationship==='borrower'?`<label class="field">申請人實際居住戶別<select id="applicationResident">${options(hs.filter(h=>h.id!==draft.household),draft.resident)}</select></label>`:''}
 ${draft.relationship&&draft.relationship!=='owner'?`<label class="consent"><input type="checkbox" id="applicationAuthorized" ${draft.authorized?'checked':''}><span>${AUTHORIZATION}</span></label>`:''}
 ${renderTerms(state.event.rules_text,state.event.rules_version)}
 <label class="consent"><input type="checkbox" id="applicationConsent" ${draft.consent?'checked':''}><span>我已閱讀並同意《機車位抽籤、使用、繳費管理辦法》及下列申請聲明，確認所填資料正確。<span class="application-declaration">${APPLICATION_DECLARATION}</span></span></label>
 <p class="note">戶別、申請身分及授權聲明供管理中心核對本次申請使用，不會顯示於公開抽籤畫面。修改後的資料將由管理中心確認。</p><div class="application-actions"><button type="submit" class="primary" id="applicationSubmit" ${state.event.phase!=='registration'||state.event.intake_closed?'disabled':''}>${draft.editing?'儲存申請修改':'送出登記申請 →'}</button>${draft.editing?'<button type="button" class="danger" id="applicationCancel">取消這筆申請</button>':''}</div><p id="applicationMessage" role="status"></p></form></section></div>`;
}
export function mountApplication({state,rpc,redraw,notify}){
 const $=id=>document.getElementById(id),on=(id,type,fn)=>$(id)?.addEventListener(type,fn),hs=state.households||[];
 const updateBorrower=()=>{if(draft.relationship==='borrower'&&draft.resident===draft.household)draft.resident='';};
 on('applicationHousehold','change',e=>{draft.household=e.target.value;draft.quantity=0;draft.authorized=false;draft.consent=false;draft.token='';updateBorrower();redraw({pageLoading:false});});
 on('applicationQuantity','change',e=>{draft.quantity=Number(e.target.value);draft.consent=false;redraw({pageLoading:false});});
 on('applicationRelationship','change',e=>{draft.relationship=e.target.value;draft.authorized=false;draft.consent=false;updateBorrower();redraw({pageLoading:false});});
 on('applicationResident','change',e=>{draft.resident=e.target.value;draft.authorized=false;draft.consent=false;redraw({pageLoading:false});});
 on('applicationAuthorized','change',e=>draft.authorized=e.target.checked);on('applicationConsent','change',e=>draft.consent=e.target.checked);
 on('duplicateLookup','click',()=>{const panel=document.querySelector('.application-lookup');panel.open=true;panel.scrollIntoView({behavior:'smooth',block:'center'});$('applicationLookupToken')?.focus();});
 on('duplicateBack','click',()=>{duplicate=false;redraw({pageLoading:false});$('applicationHousehold')?.focus();});
 const submit=async quantity=>{
  if(submitting)return;if(state.event.phase!=='registration'||state.event.intake_closed){$('applicationMessage').textContent='申請已截止，如需協助請洽管理中心。';return;}submitting=true;const button=$('applicationSubmit');button.disabled=true;
  try{receipt=await rpc('application_submit',{p_event:state.event.id,p_household:draft.household,p_quantity:quantity,p_token:draft.token,p_relationship:draft.relationship,p_resident:draft.relationship==='borrower'?draft.resident:draft.household,p_owner_consent:draft.relationship==='owner'||draft.authorized,p_consent:draft.consent,p_version:state.event.rules_version});draft.editing=true;redraw();}
  catch(e){if(e.message.includes('NEXT1_DUPLICATE_APPLICATION')){duplicate=true;receipt=null;redraw({pageLoading:false});document.querySelector('.duplicate-notice')?.focus();}else{$('applicationMessage').textContent=e.message;button.disabled=state.event.phase!=='registration'||state.event.intake_closed;}}finally{submitting=false;}
 };
 on('applicationForm','submit',e=>{e.preventDefault();const error=validateApplication(draft,hs);if(error){$('applicationMessage').textContent=error;return;}if(!draft.token)draft.token=Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('');submit(draft.quantity);});
 on('applicationLookup','click',async()=>{try{if(!$('applicationLookupHousehold').value)throw Error('請選擇原申請戶別');const token=$('applicationLookupToken').value.trim();const a=await rpc('application_get',{p_event:state.event.id,p_household:$('applicationLookupHousehold').value,p_token:token});draft={household:a.household,quantity:a.quantity,relationship:a.relationship==='legacy'?'':a.relationship,resident:a.resident_household||a.household,authorized:false,consent:false,token,editing:true};receipt=a;duplicate=false;redraw();notify(['pending','approved'].includes(a.status)?'已完成申請':a.status==='rejected'?'請洽管理中心確認':'已取消');}catch(e){notify(e.message);}});
 on('applicationCancel','click',()=>{if(confirm('確定取消這筆申請？取消後將不列入本次抽籤。'))submit(0);});
 on('applicationCopy','click',()=>navigator.clipboard.writeText(draft.token).then(()=>{document.getElementById('applicationCopy').textContent='✓ 修改碼已複製';notify('修改碼已複製');}).catch(()=>notify('請選取並複製修改碼')));
 on('applicationNext','click',()=>{draft={...draft,household:'',resident:'',relationship:'',quantity:0,token:'',editing:false,consent:false,authorized:false};receipt=null;duplicate=false;redraw({pageLoading:false});});
}
export function renderReviewCards(rows,phase,hs=[]){
 if(!rows.length)return '<p class="note">目前沒有符合此篩選條件的申請。</p>';
 return rows.map(a=>`<article class="application-review-card"><div class="split"><h3>${esc(a.household)} <small>／ ${a.quantity} 個名額</small></h3><span class="pill">${statuses[a.status]}</span></div>${a.conflict_count>1?'<p class="application-conflict">此戶有多筆申請，請核對所有權人授權；只能通過一筆。</p>':''}<dl><div><dt>申請身分</dt><dd>${relationNames[a.relationship]}</dd></div><div><dt>實際居住戶別</dt><dd>${esc(a.resident_household||'待補資料')}</dd></div><div><dt>所有權人授權</dt><dd>${a.relationship==='owner'?'所有權人本人':a.owner_consent?'申請人已聲明取得同意':'待確認'}</dd></div></dl>${a.review_note?`<p class="note">核對備註：${esc(a.relationship==='legacy'?'既有登記，請申請人以原修改碼補齊身分與授權資料。':a.review_note)}</p>`:''}${phase==='registration'&&['pending','approved'].includes(a.status)?`<form data-review="${a.id}"><label class="field">核對備註（未通過時必填）<textarea name="note" maxlength="1000" rows="2"></textarea></label><label class="consent"><input type="checkbox" name="verified"><span>已核對申請人身分、所有權人授權及本戶名額，確認符合本次規則。</span></label><div class="toolbar"><button class="primary" name="decision" value="approved" ${a.relationship==='legacy'||a.approved_elsewhere?'disabled':''}>核對通過</button><button name="decision" value="rejected">未通過</button></div><p role="status" data-review-message></p></form>${assistPanel(a,hs)}`:''}</article>`).join('');
}
export function announcementHouseholds(rows){return [...new Set(rows.filter(a=>['pending','approved'].includes(a.status)).map(a=>a.household))].sort((a,b)=>a.localeCompare(b,'zh-Hant',{numeric:true}));}
export async function mountReview({state,rpc,refresh,ask}){
 const host=document.getElementById('applicationReview');if(!host)return;
 host.innerHTML='<h2>住戶申請核對</h2><p>正在載入申請資料…</p>';
 try{
  const rows=await rpc('application_list',{p_event:state.event.id},true);if(!host.isConnected)return;
  const intakeClosed=await rpc('application_intake',{p_event:state.event.id},true);
  const announced=announcementHouseholds(rows);
  const paint=filter=>{
   const shown=rows.filter(a=>filter==='all'||a.status===filter);
   host.innerHTML=`<style>.assist-panel{margin-top:24px;padding:20px;border:1px solid #b8cfca;border-radius:12px;background:#f3f8f6}.assist-panel summary{font-weight:700;color:#175e54;cursor:pointer}.assist-panel form{margin-top:16px}.assist-panel [hidden]{display:none!important}.assist-panel .field{margin:16px 0}.assist-actions{display:flex;gap:12px;margin-top:24px;flex-wrap:wrap}.assist-actions button{min-height:44px;flex:1}.assist-panel textarea{width:100%;box-sizing:border-box}@media(max-width:600px){.assist-actions{flex-direction:column}}</style>${state.event.phase==='registration'?`<section class="card" style="margin-bottom:20px"><h3>${intakeClosed?'已停止收件':'登記收件中'}</h3><p>停止收件後，住戶無法新增、修改或取消申請。請完成剩餘核對，再鎖定抽籤名單。</p><button type="button" id="toggleIntake" class="${intakeClosed?'':'primary'}">${intakeClosed?'重新開放收件':'停止收件，進行最後核對'}</button><p id="intakeMessage" role="status"></p></section>`:''}<details class="card" style="margin-bottom:20px"><summary>已完成登記戶別公告 · ${announced.length} 戶</summary><p>含已送出且尚待核對及已核對通過的戶別，同戶只列一次。此為登記收件名單，非最終抽籤資格名單。</p><div style="display:flex;flex-wrap:wrap;gap:10px">${announced.map(h=>`<span class="pill">${esc(h)}</span>`).join('')||'<p>目前尚無已完成登記戶別</p>'}</div><button type="button" id="exportAnnouncement" style="margin-top:16px">下載公告戶別名單</button></details><div class="split"><div><h2>住戶申請核對</h2><p class="note">待核對 ${rows.filter(a=>a.status==='pending').length} 筆 · 已通過 ${rows.filter(a=>a.status==='approved').length} 筆</p></div><label>顯示 <select id="reviewFilter"><option value="pending">待核對</option><option value="approved">已通過</option><option value="rejected">未通過</option><option value="cancelled">已取消</option><option value="all">全部申請</option></select></label></div><p class="note">同一人可申請不同戶別。僅核對通過的戶別列入抽籤；同戶多筆申請須逐筆處理。</p><div class="application-review-grid">${renderReviewCards(shown,state.event.phase,state.households||[])}</div>`;
   mountAssistance(host,rows,state,rpc,refresh,ask);
   const intakeButton=host.querySelector('#toggleIntake');
   if(intakeButton)intakeButton.onclick=async()=>{
    ask(intakeClosed?'重新開放收件':'停止收件，進行最後核對',intakeClosed?'重新開放後，住戶可以送出及修改申請。':'已送出申請會保留，您仍可繼續核對。停止收件後，住戶無法新增、修改或取消申請。',async()=>{
    intakeButton.disabled=true;
    try{await rpc('application_intake',{p_event:state.event.id,p_closed:!intakeClosed},true);await refresh();}
    catch(error){host.querySelector('#intakeMessage').textContent=error.message;intakeButton.disabled=false;}
    });
   };
   host.querySelector('#exportAnnouncement').onclick=()=>{const blob=new Blob(['\ufeff已完成登記戶別（非最終抽籤資格名單）\r\n'+announced.join('\r\n')],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='已完成登記戶別公告.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
   host.querySelector('#reviewFilter').value=filter;host.querySelector('#reviewFilter').onchange=e=>paint(e.target.value);
   host.querySelectorAll('[data-review]').forEach(form=>form.onsubmit=async e=>{
    e.preventDefault();const a=rows.find(r=>r.id===form.dataset.review),decision=e.submitter.value,note=form.elements.note.value,verified=form.elements.verified.checked;
    const msg=form.querySelector('[data-review-message]');if(decision==='approved'&&!verified){msg.textContent='請先完成身分、授權與名額核對';return;}if(decision==='rejected'&&!note.trim()){msg.textContent='請填寫未通過原因';return;}
    form.querySelectorAll('button').forEach(b=>b.disabled=true);
    try{await rpc('application_review',{p_id:a.id,p_revision:a.revision,p_decision:decision,p_note:note,p_verified:verified},true);await refresh();}
    catch(err){msg.textContent=err.message;form.querySelectorAll('button').forEach(b=>b.disabled=false);}
   });
  };paint('pending');
 }catch(e){if(host.isConnected){host.innerHTML='<h2>住戶申請核對</h2><p role="alert"></p>';host.querySelector('p').textContent='無法載入核對資料：'+e.message;}}
}


function assistPanel(a,hs){
 const quota=hs.find(h=>h.id===a.household)?.quota||1;
 return `<details class="assist-panel"><summary>管理中心代辦（住戶忘記修改碼）</summary><p class="note">先核對住戶身分及本人意願。變更後須重新核對；取消後將移出登記及抽籤名單。登記戶別不在此變更。</p><form data-assist="${esc(a.id)}"><label class="field">代辦項目<select name="action"><option value="change" ${a.relationship==='legacy'?'disabled':''}>變更申請資料</option><option value="cancel" ${a.relationship==='legacy'?'selected':''}>取消申請</option></select></label><div data-assist-fields ${a.relationship==='legacy'?'hidden':''}><label class="field">申請名額<select name="quantity">${Array.from({length:quota},(_,i)=>i+1).map(n=>`<option value="${n}" ${n===a.quantity?'selected':''}>${n} 個名額</option>`).join('')}</select></label><label class="field">申請人身分<select name="relationship">${Object.entries(relationNames).filter(([k])=>k!=='legacy').map(([k,v])=>`<option value="${k}" ${k===a.relationship?'selected':''}>${v}</option>`).join('')}</select></label><label class="field" data-assist-resident ${a.relationship!=='borrower'?'hidden':''}>實際居住戶別<select name="resident">${options(hs.filter(h=>h.id!==a.household),a.resident_household)}</select></label><label class="consent"><input type="checkbox" name="authorized"><span>已核對所有權人本人身分或已取得所有權人授權。</span></label></div><label class="field">代辦原因（必填）<textarea name="reason" rows="3" maxlength="1000" placeholder="例如：住戶遺失修改碼，經核對身分後要求取消申請。"></textarea></label><label class="consent"><input type="checkbox" name="identity"><span>已核對住戶身分，並確認本次變更或取消為住戶本人要求。</span></label><div class="assist-actions"><button type="submit" class="primary">確認代辦</button><button type="button" data-assist-close>返回</button></div><p role="status" data-assist-message></p></form></details>`;
}
export function validateAssistance(a,input,hs){
 if(!['change','cancel'].includes(input.action))return '請選擇代辦項目';
 if(!input.reason.trim()||input.reason.length>1000)return '請填寫代辦原因（1000字以內）';
 if(!input.identity)return '請先核對住戶身分及本次代辦意願';
 if(input.action==='cancel')return '';
 return validateApplication({household:a.household,quantity:input.quantity,relationship:input.relationship,resident:input.resident,authorized:input.authorized,consent:true},hs)||(!input.authorized?'請確認已核對所有權人授權':'');
}
function mountAssistance(host,rows,state,rpc,refresh,ask){
 host.querySelectorAll('[data-assist]').forEach(form=>{
  const a=rows.find(x=>x.id===form.dataset.assist),f=form.elements,msg=form.querySelector('[data-assist-message]');
  f.action.onchange=()=>{form.querySelector('[data-assist-fields]').hidden=f.action.value==='cancel';f.authorized.checked=false;f.identity.checked=false;};
  f.relationship.onchange=()=>{form.querySelector('[data-assist-resident]').hidden=f.relationship.value!=='borrower';f.authorized.checked=false;};
  form.querySelector('[data-assist-close]').onclick=()=>form.closest('details').open=false;
  form.onsubmit=e=>{
   e.preventDefault();if(form.dataset.busy==='true')return;
   const input={action:f.action.value,reason:f.reason.value.trim(),identity:f.identity.checked,quantity:Number(f.quantity.value),relationship:f.relationship.value,resident:f.relationship.value==='borrower'?f.resident.value:a.household,authorized:f.authorized.checked};
   const error=validateAssistance(a,input,state.households||[]);if(error){msg.textContent=error;return;}
   ask(input.action==='cancel'?'確認代辦取消':'確認代辦變更',`${a.household}：${input.action==='cancel'?'取消後不列入登記及抽籤名單。':`變更為 ${input.quantity} 個名額、${relationNames[input.relationship]}，並重新列為待核對。`}\n代辦原因：${input.reason}`,async()=>{
    if(form.dataset.busy==='true')return;form.dataset.busy='true';form.querySelectorAll('button').forEach(b=>b.disabled=true);msg.textContent='正在儲存代辦結果…';
    try{await rpc('application_assist',{p_id:a.id,p_revision:a.revision,p_action:input.action,p_note:input.reason,p_verified:input.identity,p_quantity:input.action==='change'?input.quantity:null,p_relationship:input.action==='change'?input.relationship:null,p_resident:input.action==='change'?input.resident:null,p_owner_consent:input.action==='change'?input.authorized:null},true);await refresh();}
    catch(err){msg.textContent=err.message;form.dataset.busy='false';form.querySelectorAll('button').forEach(b=>b.disabled=false);}
   });
  };
 });
}
