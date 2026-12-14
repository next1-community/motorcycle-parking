import {applyLayout} from './layout.mjs';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const actionNames={terminate:'退租',rent:'新租',transfer:'變更戶別'};
export const statusNames={assigned:'使用中',vacant:'空位',not_recorded:'待核對',unavailable:'不開放'};
export const allowedActions=row=>row.spot<=3||row.status==='unavailable'?[]:row.status==='assigned'?['transfer','terminate']:['rent'];
export function filterRows(rows,q){q=q.trim().toUpperCase();return rows.filter(r=>!q||String(r.spot)===q||String(r.household||'').toUpperCase().includes(q));}
export function tenancyShell(){return '<section class="tenancy-page" id="tenancyPage"><a href="#/parking">← 機車位管理</a><p class="eyebrow">PARKING MANAGEMENT</p><h1>本年度車位異動</h1><div class="tenancy-content" role="status">正在讀取年度車位…</div></section>';}
export async function mountTenancy(root,rpc,{renderPlan}={}){
 const content=root.querySelector('.tenancy-content');let data,query='',year=null,busy=false,selected=null,requestId=0;
 const dateLabel=v=>v?.replaceAll('-','/')||'—';
 async function refresh(){
  const ticket=++requestId;
  content.setAttribute('aria-busy','true');
  try{const next=await rpc('tenancy_read',{p_year:year},true);if(ticket!==requestId||!root.isConnected)return;data=next;render();}
  catch(e){if(ticket===requestId&&root.isConnected){content.innerHTML='<p role="alert"></p><button type="button">重新讀取</button>';content.querySelector('p').textContent=e.message||'無法載入';content.querySelector('button').onclick=refresh;}}
  finally{if(ticket===requestId)content.removeAttribute('aria-busy');}
 }
 function render(){
  const s=data.season,active=s&&data.today>=s.use_start&&data.today<=s.use_end,rows=filterRows(data.rows,query);
  content.innerHTML=`<div class="tenancy-toolbar"><label>使用年度<select id="tenancyYear"><option value="">請選擇</option>${data.seasons.map(v=>`<option value="${v.year}" ${v.year===s?.year?'selected':''}>${v.year} 年度</option>`).join('')}</select></label><label>查詢車位或戶別<input id="tenancySearch" type="search" placeholder="例如 38 或 215-8F" value="${esc(query)}"></label><button id="tenancyRefresh" type="button">重新整理</button></div>${s?`<p class="muted">使用期間 ${dateLabel(s.use_start)} — ${dateLabel(s.use_end)}${active?'':' · 非使用期間，僅供查詢'}</p>`:'<p>目前沒有使用期間內的年度，請選擇年度查閱。</p>'}<div class="tenancy-stats"><div><span>使用中</span><strong>${data.rows.filter(r=>r.status==='assigned').length}<small> 格</small></strong></div><div><span>空位</span><strong>${data.rows.filter(r=>r.status==='vacant').length}<small> 格</small></strong></div><div><span>待核對</span><strong>${data.rows.filter(r=>r.status==='not_recorded').length}<small> 格</small></strong></div></div><p class="tenancy-note">原始分配結果永久保留。退租、新租與戶別變更會更新目前使用狀態，並留下異動紀錄。待核對不代表已確認空位，辦理新租前請先確認。</p><h2>點選車格，辦理異動</h2><p class="muted">選擇平面圖上的車格，查看目前戶別，再選擇需要的操作。</p><div class="tenancy-legend"><span class="assigned">使用中</span><span class="vacant">空位</span><span class="not_recorded">待核對</span><span class="unavailable">不開放／指定使用</span></div><label class="tenancy-picker">快速定位車位<select id="tenancyPick"><option value="">請選擇車位</option>${rows.map(r=>`<option value="${r.spot}" ${r.spot===selected?'selected':''}>${r.spot} 號 · ${esc(r.household||statusNames[r.status])}</option>`).join('')}</select></label><div class="tenancy-map-layout"><div class="tenancy-map-column"><div class="tenancy-map-tools"><button type="button" id="tenancyZoom">放大平面圖</button><span>手機可放大後左右滑動</span></div><div class="tenancy-map-scroll">${renderPlan?renderPlan(data.rows):'<p role="alert">無法載入平面圖，請重新整理。</p>'}</div></div><aside class="tenancy-selection" aria-live="polite"></aside></div><section class="tenancy-log"><h2>異動紀錄</h2><p class="muted">依登錄時間由新到舊，顯示最近 500 筆；完整紀錄持續保留。</p>${data.changes.length?data.changes.filter(c=>!query||String(c.spot)===query.trim()||[c.before_household,c.after_household].some(h=>(h||'').toUpperCase().includes(query.trim().toUpperCase()))).map(c=>`<article><div class="tenancy-card-head"><strong>${c.spot} 號車位 · ${actionNames[c.action]}</strong><time>${dateLabel(c.effective_date)} 生效</time></div><p>${esc(c.before_household||'未指定')} → ${esc(c.after_household||'空位')}</p><p>${esc(c.reason)}</p><small>操作人：${c.actor_role==='manager'?'社區經理':'系統管理員'} · 帳號識別 ${esc(c.actor_id)}<br>登錄時間：${esc(new Date(c.created_at).toLocaleString('zh-TW',{timeZone:'Asia/Taipei',hour12:false}))}</small></article>`).join('')||'<p>沒有符合條件的異動紀錄。</p>':'<div class="tenancy-empty">尚無異動紀錄</div>'}</section>`;
  content.querySelector('#tenancyYear').onchange=e=>{year=Number(e.target.value)||null;query='';selected=null;refresh();};
  content.querySelector('#tenancySearch').onchange=e=>{query=e.target.value;render();};
  content.querySelector('#tenancyRefresh').onclick=refresh;
  const map=content.querySelector('.tenancy-map-scroll');applyLayout(map);
  for(const b of map.querySelectorAll('[data-spot]')){
   const n=Number(b.dataset.spot),r=data.rows.find(r=>r.spot===n);b.removeAttribute('data-spot');b.dataset.tenancySelect=n;b.disabled=!r;
   b.classList.remove('available','allocated','unavailable','proposed');b.classList.add('tenancy-tile',r?.status||'unavailable');if(n<=3)b.classList.add('reserved');
   b.setAttribute('aria-label',`${n} 號車位 · ${r?.household||statusNames[r?.status]||'無資料'}，查看及辦理異動`);b.title=b.getAttribute('aria-label');
   b.onclick=()=>selectSpot(n);
  }
  content.querySelector('#tenancyPick').onchange=e=>selectSpot(Number(e.target.value)||null);
  content.querySelector('#tenancyZoom').onclick=e=>{const zoomed=map.classList.toggle('zoomed');e.target.textContent=zoomed?'顯示全圖':'放大平面圖';};
  function selectSpot(n){selected=n;content.querySelector('#tenancyPick').value=n||'';showSelection();}
  function showSelection(){
   map.querySelectorAll('[data-tenancy-select]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.tenancySelect)===selected)));
   const panel=content.querySelector('.tenancy-selection'),r=data.rows.find(r=>r.spot===selected);
   if(!r){panel.innerHTML='<div class="tenancy-selection-empty"><span aria-hidden="true">↖</span><h3>先選擇一格車位</h3><p>點選車格或使用上方選單，即可查看戶別及可辦理的異動。</p></div>';return;}
   const changes=data.changes.filter(c=>c.spot===r.spot);
   panel.innerHTML=`<div class="tenancy-card-head"><strong>${r.spot}<small> 號車位</small></strong><span class="tenancy-badge ${r.status}">${r.spot<=3?'不開放／指定使用':statusNames[r.status]}</span></div><p class="muted">目前使用戶別</p><h3>${esc(r.household||'未指定戶別')}</h3><p class="muted">原始分配：${esc(r.original_household||'未登載')}<br>最近生效日：${dateLabel(r.effective_date)}</p>${active&&allowedActions(r).length?`<div class="tenancy-actions">${allowedActions(r).map(a=>`<button type="button" data-tenancy-action="${a}" class="${a==='terminate'?'tenancy-danger':'primary'}">${actionNames[a]}</button>`).join('')}</div>`:'<p class="tenancy-note">此車位或年度僅供查看。</p>'}<h4>此車位近期異動</h4>${changes.length?changes.slice(0,5).map(c=>`<div class="tenancy-spot-log"><b>${actionNames[c.action]}</b><time>${dateLabel(c.effective_date)}</time><p>${esc(c.before_household||'未指定')} → ${esc(c.after_household||'空位')}</p><small>${esc(c.reason)}</small></div>`).join(''):'<p class="muted">尚無異動紀錄</p>'}`;
   panel.querySelectorAll('[data-tenancy-action]').forEach(b=>b.onclick=()=>openDialog(r,b.dataset.tenancyAction));
  }
  showSelection();
 }
 function openDialog(row,action){
  const dialog=document.createElement('dialog');dialog.className='tenancy-dialog';dialog.setAttribute('aria-labelledby','tenancyDialogTitle');
  dialog.innerHTML=`<form><div class="tenancy-card-head"><h2 id="tenancyDialogTitle">${actionNames[action]} · ${row.spot} 號車位</h2><button type="button" data-close aria-label="關閉異動視窗">✕</button></div><p>目前戶別：<strong>${esc(row.household||'未指定')}</strong></p>${action!=='terminate'?`<label>新使用戶別<select name="household" required><option value="">請選擇</option>${data.households.filter(h=>h!==row.household).map(h=>`<option value="${esc(h)}">${esc(h)}</option>`).join('')}</select></label>`:'<p class="tenancy-note">確認後將設為空位，保留原戶別的異動紀錄。</p>'}<label>生效日期<input name="effective" type="date" required min="${[row.effective_date||'',data.season.use_start].sort().at(-1)}" max="${data.today<data.season.use_end?data.today:data.season.use_end}" value="${data.today}"></label><p class="muted">可補登已發生的異動，不能早於此車位上次生效日；不提供未來日期預約。</p><label>異動原因<textarea name="reason" required maxlength="300" rows="3" placeholder="請填寫退租、新租或變更戶別的原因，勿填入姓名或電話"></textarea></label><p role="alert" class="tenancy-error"></p><div class="tenancy-dialog-actions"><button type="button" data-close>返回</button><button type="submit" class="primary">確認${actionNames[action]}</button></div></form>`;
  document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});dialog.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>{if(!busy)dialog.close();});
  dialog.querySelector('form').onsubmit=async e=>{e.preventDefault();if(busy)return;const form=e.currentTarget,values=new FormData(form),error=dialog.querySelector('[role=alert]');busy=true;form.querySelectorAll('button').forEach(b=>b.disabled=true);error.textContent='正在儲存，請稍候…';
   try{await rpc('tenancy_change',{p_year:data.season.year,p_spot:row.spot,p_action:action,p_household:action==='terminate'?null:values.get('household'),p_effective:values.get('effective'),p_reason:values.get('reason'),p_revision:row.revision},true);dialog.close();await refresh();if(root.isConnected){const notice=document.createElement('p');notice.className='tenancy-note';notice.setAttribute('role','status');notice.textContent=`${row.spot} 號車位${actionNames[action]}已完成，異動紀錄已保存。`;content.prepend(notice);}}
   catch(err){error.textContent=(err.message||'儲存未完成')+'；若連線中斷，請返回並重新整理確認結果，避免重複送出。';}
   finally{busy=false;form.querySelectorAll('button').forEach(b=>b.disabled=false);}
  };dialog.showModal();
 }
 await refresh();
}
