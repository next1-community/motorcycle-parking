import {thirdFree,thirdTurn} from './meeting-rule.mjs'
import {mobileControl} from './mobile-control.mjs?v=1218-4'
import {renderMap} from './meeting-map.mjs?v=1218-03'
import {applyLayout} from './layout.mjs?v=bayfix2'
import {available} from './engine.mjs?v=1218-03'
import {previous} from './stage.mjs?v=20261218-mobile3'

const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const statusName={waiting:'待選',selected:'已選',delegated:'代排',waived:'放棄',waitlisted:'備取'}
function stats(state){const n=state.registrations.reduce((a,r)=>a+r.quantity,0),used=state.lots.filter(l=>l.spot).length;return `<div class="stats"><div class="stat"><small>核對通過戶別</small><strong>${state.registrations.length}<small> 戶</small></strong></div><div class="stat"><small>抽籤名額</small><strong>${n}<small> 個</small></strong></div><div class="stat"><small>已選車位</small><strong>${used}<small> 格</small></strong></div><div class="stat green"><small>一般車位剩餘</small><strong>${59-state.lots.filter(x=>x.spot>=4).length}<small> 格</small></strong></div></div>`;}
function phaseFlow(state){
 const steps=[['registration','確認登記名單'],['locked','鎖定名單'],['drawn','公布抽籤順位'],['selecting','依序選位'],['completed','確認選位結果']];
 const action={registration:['lock','截止登記並鎖定名單'],locked:['draw','抽出選位順位'],drawn:['start','開始依序選位']}[state.event.phase];
 const current=steps.findIndex(([key])=>key===state.event.phase);
 return `<section class="admin-progress" aria-label="抽籤作業進度"><div class="progress-title"><strong>抽籤作業進度</strong><small>第 ${current+1} 步，共 5 步</small></div><ol>${steps.map(([key,label],i)=>`<li class="${i<current?'done':i===current?'active':'future'}" ${i===current?'aria-current="step"':''}><i>${i<current?'✓':i+1}</i><b>${label}</b>${i===current?'<small>目前階段</small>':''}</li>`).join('')}</ol>${action?`<div class="flow-action">${state.event.phase==='locked'&&!state.lots.length?'<button data-action="reopen">重新開放登記</button>':''}<span>下一步：${steps[current+1][1]}</span><button class="primary" data-action="${action[0]}">${action[1]} →</button></div>`:''}</section>`;
}
function changeControls(event, lot, editingRank, lots) {
 if (!lot?.spot) return '';
 if (event.pending_spot) return `<div class="pending" aria-live="polite"><small>${esc(lot.household)} · 請核對車號</small><b>${event.pending_mode==='delegated'?'未到場代排 · ':''}${lot.spot===event.pending_spot?'保留 '+lot.spot+' 號':lot.spot+' 號改為 '+event.pending_spot+' 號'}</b><div class="toolbar"><button class="primary" data-action="change_confirm">確認更改</button><button data-action="change_cancel">取消更改</button></div></div>`;
 if (editingRank === lot.rank) {
  const occupied=new Set(lots.filter(x=>x.rank!==lot.rank).map(x=>x.spot))
  const min=Array.from({length:59},(_,i)=>i+4).find(n=>!occupied.has(n))
  const auto=min && (min!==lot.spot || lot.status!=='delegated')
    ? `<button class="primary" data-action="change_delegate" data-n="${min}">未到場，依最小號代排（${min} 號）</button>`
    : min ? '已代排最小號。' : '目前沒有可代排的一般車位。'
  return `<p>確認前保留 ${lot.spot} 號。請輸入新車號、點選車格或代排。</p><div class="spot-input"><input id="spotNumber" type="number" inputmode="numeric" min="4" max="62" placeholder="新車位號碼" aria-label="新車位號碼"><button type="button" class="primary" id="propose">顯示待確認</button></div><div class="toolbar">${auto}<button id="cancelEdit">取消更改</button></div>`
 }
 return '<button id="editSpot">更改車位</button>';
}
function annualStage(state,editingRank,mapHTML,upcoming,hint=""){const e=state.event,l=state.lots[e.current_rank-1],isSelecting=e.phase==='selecting';return `<div class="pagehead"><div><div class="eyebrow">COMMUNITY MANAGEMENT</div><h1>本年度抽籤作業</h1><p class="muted">名單確認、公開抽籤、依序選位與本年度結果查詢。</p></div><div></div></div>${phaseFlow(state)}${isSelecting?`<div class="admin-grid"><div class="card admin-stage"><div class="rank-label">現在輪到 · CURRENT TURN</div><div class="rank-number">${String(e.current_rank).padStart(2,'0')}</div><div class="house">${esc(l?.household||'—')}</div><span class="pill">名額 ${l?.slot||1}</span>${hint}<p class="note">請點選車格或輸入號碼，再核對戶別與車位。</p>${l?.status==='waiting'?`<div class="spot-input" style="margin-top:20px"><input id="spotNumber" type="number" min="4" max="62" placeholder="車位號碼" aria-label="車位號碼"><button class="primary" id="propose">顯示待確認</button></div>${e.pending_spot?`<div class="pending"><small>${e.pending_mode==='delegated'?'未到代排':'住戶選擇'} · 請覆誦並確認</small><b>${esc(l.household)} → ${e.pending_spot} 號</b><div class="toolbar"><button class="primary" data-action="confirm">確認選位</button><button data-action="clear">重新選擇</button></div></div>`:''}<div class="toolbar"><button class="small" id="delegate">未到場，建議最小可用號碼</button><button class="small danger" data-action="waive">記錄本名額放棄</button></div>`:`<div class="success"><h3>${l?.spot?l.spot+' 號車位已選定':statusName[l?.status]||''}</h3>${changeControls(e,l,editingRank,state.lots)}<button class="primary" ${e.pending_spot || editingRank===l?.rank?'disabled':''} data-action="next">${!available(state).length?'完成選位並公布備取':'叫下一位 →'}</button></div>`}<h3 style="margin-top:25px">接下來請準備</h3>${upcoming()}</div><div class="card">${mapHTML(l?.status==='waiting' || editingRank===l?.rank || !!e.pending_spot)}</div></div>`:''}${stats(state)}`}

function validate(s){
 if(!s?.event?.id||!['registration','locked','drawn','selecting','completed'].includes(s.event.phase)||(/[<>]/.test(JSON.stringify(s))))throw Error('場次異常')
 if(!s?.event||!Number.isInteger(s.event.revision)||!Array.isArray(s.lots)||!Array.isArray(s.registrations))throw Error('無法核對場次')
 for(const r of [...s.registrations,...s.lots])if(!/^[0-9A-Z-]+$/.test(r.household))throw Error('戶別異常')
 for(const r of s.registrations)if(!Array.isArray(r.old)||!r.old.every(n=>Number.isInteger(n)&&n>0&&n<=62))throw Error('原車位異常')
 if(s.lots.some((x,i)=>x.rank!==i+1||x.spot!=null&&(!Number.isInteger(x.spot)||x.spot>62||x.spot<3||x.spot===3&&(x.household!=='225-14F'||x.status!=='selected'))))throw Error('車位或順位異常')
 const spots=s.lots.map(x=>x.spot).filter(Boolean)
 if(new Set(spots).size!==spots.length)throw Error('車位重複')
 return s
}
export function openMeeting(getRole,getPlan,request,mobileRpc){
 const root=document.createElement('dialog')
 root.id='meeting';document.body.append(root)
 let editing=null,zoom=1,style="plan",last=0,area=0,plan,delay,page=0,s,admin,busy=false
 const shut=()=>{disconnect();root.close();root.remove()}
 root.onclose=()=>{clearTimeout(delay);disconnect();root.remove();removeEventListener('hashchange',shut);removeEventListener('pagehide',shut)}
 addEventListener('hashchange',shut);addEventListener('pagehide',shut)
 root.showModal()
 const btn=(cmd,name=cmd)=>`<button data-do="${cmd}">${name}</button>`
 let bus,waiting=false,drawing=false,timeout
 let revealed=false
 const mobile=mobileControl(root,data=>mobileRpc({...data,owner_key:device_id,generation}),pin=>bus?.postMessage({pin}))
 function disconnect(){
  clearTimeout(timeout)
  bus?.postMessage('stop');bus?.close();bus=null
  waiting=drawing=false
 }
 function show(reveal=false,transition=false){
  if(s)mobile.update(s,revealed)
  if(!bus)return
  if(!s)return disconnect()
  const event=transition?{...s.event,phase:'locked'}:s.event
  drawing=reveal
  bus.postMessage({s:{event,lots:s.lots,registrations:s.registrations},plan:event.phase==='selecting'?plan:null,page,area,reveal,transition})
  mobile.paint()
 }
 function health(){
  const el=root.querySelector('.health')
  if(el)el.textContent=waiting?'連線中':!bus?'尚未投影':Date.now()-last<10000?'● 投影已連線':'投影中斷'
 }
 const interval=setInterval(health,2000)
 root.addEventListener('close',()=>clearInterval(interval))
 function render(){
  const e=s.event,ph=e.phase,free=available(s)
  if(thirdFree(s))free.push(3)
  const lot=s.lots[s.event.current_rank-1],prior=lot?previous(s):null
  const hint=lot?`<div class="prevSpot">2026 原車位<br>${prior?.length?prior.map(n=>free.includes(n)&&lot.status==='waiting'&&!e.pending_spot?`<button class="quick" data-do="pending" data-n="${n}">暫選原車位 ${n} 號</button>`:`<b>${n} 號 · ${n<4&&!thirdTurn(s)?'不開放':lot.spot===n?'已選定':e.pending_spot===n?'待確認':free.includes(n)?'可選':'已選'}</b>`).join('　'):prior?'無原車位':'資料待確認'}</div>`:''
  const map=interactive=>renderMap(s,{interactive,mapStyle:style,zoom,plan,showThird:thirdTurn(s)||s.lots.some(x=>x.spot===3)})
  const upcoming=()=>'<ul class="nextlist">'+(s.lots.slice(e.current_rank,e.current_rank+3).map(x=>`<li><small>${x.rank} 順位</small><b>${x.household}</b><small>名額 ${x.slot}</small></li>`).join('')||'<li>已是最後一位</li>')+'</ul>'
  const special=thirdFree(s)&&lot.status==='waiting'&&!e.pending_spot&&!prior?.includes(3)?'<button class="quick" data-do="pending" data-n="3">本戶可另選 03 號</button>':''
  const html=annualStage(s,editing,map,upcoming,hint+special)
  root.innerHTML=`<div class="ops"><b>大會選位管理 · 主控</b><span class="health"></span>${btn('screen','開啟住戶投影 ↗')}${['drawn','completed'].includes(ph)?btn('prev','上一頁')+btn('more','下一頁')+' '+(page+1)+' / '+Math.ceil(s.lots.length/12):''}${btn('release','交還主控權')}${btn('exit','離開')}</div><div class="mobilePanel"></div>${html}
  <section class="card"><div class="toolbar">${btn('export','匯出目前清冊')}<input type="search" placeholder="查詢戶別" aria-label="查詢戶別"></div>
  <h2>${lot?'抽籤順位與選位結果':'住戶登記名單'}</h2><table><tbody>${(lot?s.lots:s.registrations).map(x=>'<tr><td>'+(lot?line(x):x.household+'　'+x.quantity+' 個名額　'+(x.old.length?'原車位 '+x.old.join('、')+' 號':'無原車位'))+'</td></tr>').join('')}</tbody></table></section>`
  root.querySelector('input[type=search]').oninput=ev=>root.querySelectorAll('tr').forEach(tr=>tr.hidden=!tr.textContent.toUpperCase().includes(ev.target.value.trim().toUpperCase()))
  root.querySelectorAll('[data-action],[data-spot],button[id]').forEach(b=>{
   b.dataset.do=b.dataset.action||(b.dataset.spot?(lot?.spot?'change_pending':'pending'):b.id)
   if(b.dataset.spot){b.dataset.n=b.dataset.spot;if(prior?.includes(+b.dataset.spot))b.classList.add('oldBay')}
   if(b.id)b.id='meeting-'+b.id
   b.removeAttribute('data-action');b.removeAttribute('data-spot')
  })
  const input=root.querySelector('#spotNumber')
  if(input&&thirdFree(s))input.min='3'
  if(input)input.onkeydown=ev=>{if(ev.key==='Enter')root.querySelector('#meeting-propose').click()}
  applyLayout(root);health()
  mobile.update(s,revealed);mobile.paint()
  if(ph==='selecting'&&root.querySelector('.admin-grid'))root.querySelector('.admin-grid').scrollIntoView({block:'start'})
  else root.scrollTop=0
 }
 function line(x){return [x.rank,x.household,x.slot,({waiting:'待選',selected:'已選',delegated:'代排',waived:'放棄',waitlisted:'備取'})[x.status],x.spot||'—',x.waitlist_rank||'—'].join('　')}
 async function check(){
  const role=await getRole()
  if(!root.open||!['manager','system_admin'].includes(role)){shut();throw Error('限已登入的經理及系統管理員操作')}
  admin=role==='system_admin'
 }

 const device_id=crypto.randomUUID()
 let generation=null,renewing=false
 const send=(cmd,fields={})=>request({cmd,device_id,generation,event_id:s?.event.id,expected_revision:s?.event.revision,...fields})
 const release=()=>{
  if(!generation)return
  const done=send('release').catch(()=>null)
  generation=null
  return done
 }
 const lose=()=>{if(root.open){generation=null;shut();alert('主控權已中斷。請重新開啟操作台，核對最新順位後再繼續。')}}
 const renewal=setInterval(async()=>{
  if(!root.open||renewing||!generation)return
  renewing=true
  try{if((await send('heartbeat')).control!=='owned')lose()}catch{lose()}finally{renewing=false}
 },15000)
 root.addEventListener('close',()=>{clearInterval(renewal);release()},{once:true})
 async function enter(first){
  await check()
  s=validate(await send('read'))
  if(!root.open)return
  if(s.control==='busy'||!first){
   if(s.control==='busy'||!confirm('確認接手大會操作？將載入最新已儲存的順位與選位結果。')){
    root.innerHTML='<section class="backupPanel"><h2>備援待命</h2><p>原操作台交還主控權或中斷連線滿 60 秒後，請重新確認。</p>'+btn('claim','重新確認並接手')+btn('exit','離開')+'</section>'
    return
   }
  }
  const claimed=await send('claim')
  if(claimed.control!=='owned'||!claimed.generation)throw Error('請重新確認主控權')
  generation=claimed.generation
  if(!root.open){release();return}
  s=validate(claimed)
  try{plan=await getPlan()}catch{style='grid';alert('無法載入平面圖，請核對授權。')}
  if(root.open)render()
 }
 enter(true).catch(()=>{shut();alert('大會尚未開放或無操作權限。')})
 root.onclick=async ev=>{
  const b=ev.target.closest('[data-do]');if(!b||busy)return
  let cmd=b.dataset.do
  if(cmd==='claim'){
   busy=true
   try{await enter(false)}catch{shut();alert('請重新確認主控權及登入狀態。')}finally{busy=false}
   return
  }
  if(cmd==='release'){
   if(!confirm('交還主控權並結束本機投影？請先確認備援機已就緒。'))return
   busy=true
   try{await mobile.close();if((await release())?.control!=='released')alert('交還未確認，請等候 60 秒再確認。')}finally{shut()}
   return
  }
  if(cmd==='propose'){
   const input=root.querySelector('#spotNumber')
   if(!input?.value||!input.checkValidity()){alert('請輸入可選的車位號碼');input?.focus();return}
   cmd=editing===s.event.current_rank?'change_pending':'pending'
   b.dataset.n=input.value
  }
  if(['editSpot','cancelEdit','mapStyle','zoomIn','zoomOut','mapFit'].includes(cmd)){
   if(cmd==='editSpot')editing=s.event.current_rank
   if(cmd==='cancelEdit')editing=null
   if(cmd==='mapStyle')style=style==='plan'?'grid':'plan'
   if(cmd.startsWith('zoom')||cmd==='mapFit')zoom=cmd==='mapFit'?1:Math.max(.5,Math.min(2.4,zoom+(cmd==='zoomIn'?.2:-.2)))
   render();return
  }
  if(cmd==='delegate'&&!confirm('未到場代排，建議安排 '+available(s)[0]+' 號，請再確認選位。'))return
  if(['prev','more','start','draw'].includes(cmd)&&(drawing||waiting))return alert('請等投影揭曉完成。')
  if(cmd==='exit')return shut()
  if(delay)return

  if(cmd==='screen'){
   if(!confirm('投影會顯示實際戶別及原車位，請確認僅供授權人員現場操作。'))return
   disconnect()
   const id=crypto.randomUUID()
   bus=new BroadcastChannel('meeting-'+id)
   waiting=true
   timeout=setTimeout(()=>{if(waiting){disconnect();alert('投影尚未連線。請允許彈出視窗，或使用 Chrome 開啟大會頁面。')}},12000)
   bus.onmessage=({data})=>{last=data==="left"?0:Date.now();
    if(data==='ready'){waiting=false;clearTimeout(timeout);show(drawing,!!delay)}
    if((data==='finished'&&drawing)||(data==='displayed'&&!drawing&&s.event.phase==='drawn')){drawing=false;revealed=true;mobile.update(s,true)}
    if(data==='left')drawing=false
    if(data==='live')bus.postMessage('ok')
   }
   window.open(new URL('projection.html?v=20261218-mobile3#'+id,import.meta.url),'_blank','noopener,noreferrer')
   return
  }
  busy=true
  try{

   await check()
   if(!root.open)return
   if(['lock','draw','waive','reopen'].includes(cmd)&&!confirm(({lock:'截止登記並鎖定名單？',draw:'確認執行正式抽籤？',waive:'確定放棄本名額？',reopen:'重新開放登記？'})[cmd]))return
   if(cmd==='draw')revealed=false
   if(cmd==='more'||cmd==='prev'){const n=Math.ceil(s.lots.length/12);page=(page+n+(cmd==='more'?1:-1))%n}
   else if(cmd==='export'){
    const a=document.createElement('a');a.download='大會選位結果.csv';a.href=URL.createObjectURL(new Blob(['\ufeff順位,戶別,名額,狀態,車位,備取順位\r\n'+(s.lots.length?s.lots:s.registrations.map(r=>({...r,slot:r.quantity}))).map(x=>line(x).replaceAll('　',',')).join('\r\n')],{type:'text/csv'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);return
   }else{

    const n=cmd==='delegate'?available(s)[0]:Number(b.dataset.n)||null
    if(['pending','change_pending','delegate'].includes(cmd)&&!(available(s).includes(n)||(cmd!=='delegate'&&n===3&&thirdFree(s))))throw Error('此車位不開放')
    const before=s.event
    const reply=await send(cmd,{spot:n,request_id:crypto.randomUUID()})
    if(reply.control!=='owned')return lose()
    if(!root.open)return
    const next=validate(reply)
    if(next.event.id!==before.id||next.event.revision<=before.revision)throw Error('場次已更新，請重新開啟')
    s=next
   }
   editing=null;area=0;render()
   if(cmd==='draw'&&!bus)revealed=true
   if(cmd==='start'&&bus){
    show(false,true)
    delay=setTimeout(()=>{delay=null;show()},2400)
   }else show(cmd==='draw')
  }catch(e){alert(e instanceof SyntaxError?'請核對 JSON 格式':e.message)}finally{busy=false}
 }
}
