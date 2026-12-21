import {thirdFree,thirdTurn} from './practice-rule.mjs'
import {mobileControl} from './mobile-control.mjs?v=1218-4'
import {renderMap} from '../private-map.mjs?v=1218-03'
import {applyLayout} from './layout.mjs?v=bayfix2'
import {demoSeed,demoAction,available} from '../engine.mjs?v=1218-03'
import {previous} from './rehearsal-stage.mjs?v=change1'
const key='next1.practice.2027.1215.home4'
export function fromSnapshot(rows){
 const state=demoSeed(),seen=new Set(),spots=new Set()
 if(!Array.isArray(rows)||rows.length!==67)throw Error('未取得演練快照，請確認帳號權限及使用期限')
 state.registrations=rows.map(([household,quantity,old])=>{
  const home=state.households.find(x=>x.id===household)
  if(!home||seen.has(household)||![1,2].includes(quantity)||quantity>home.quota||!Array.isArray(old))throw Error('戶別或名額異常')
  seen.add(household)
  for(const n of old){
   if(!Number.isInteger(n)||n<3||n>62||spots.has(n))throw Error('原車位資料異常')
   spots.add(n)
  }
  return {household,quantity,old}
 })
 state.log=[]
 return state
}
export function seed(a,b){
 if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||b>8||a+b<1||a+b>93)throw Error('請確認戶數，雙名額最多 8 戶，合計 1 至 93 戶。')
 return {...demoSeed(),registrations:Array.from({length:a+b},(_,i)=>({household:'T'+String(i+1).padStart(3,'0'),quantity:i<a?1:2})),log:[]}
}
export function step(state,cmd,n){
 if(cmd==='reopen'&&state.event.phase==='locked')return {...state,event:{...state.event,phase:'registration'}}
 if(cmd.startsWith('change_')){
  const s=structuredClone(state),e=s.event,l=s.lots[e.current_rank-1]
  if(e.phase!=='selecting'||!l?.spot)throw Error('尚未選位')
  const choices=available(s);if(l.status!=='delegated'&&thirdFree(s))choices.push(3)
  const min=available({...s,lots:s.lots.filter(x=>x.rank!==l.rank)})[0]
  if(cmd==='change_delegate'&&min&&n===min){
   e.pending_spot=min;e.pending_mode='delegated'
  }else if(cmd==='change_pending'&&choices.includes(n)){
   e.pending_spot=n;e.pending_mode='selected'
  }else if(cmd==='change_confirm'&&(e.pending_mode==='delegated'?min&&min===e.pending_spot:choices.includes(e.pending_spot))){
   l.spot=e.pending_spot
   if(e.pending_mode==='delegated')l.status='delegated'
   e.pending_spot=null
  }else if(cmd==='change_cancel'){e.pending_spot=null;e.pending_mode=l.status}
  else throw Error('車位無法選取')
  return s
 }
 const s=demoAction(state,cmd,n,thirdFree(state)?3:null)
 if(s.event.phase==='completed'){
  let j=0
  for(const x of s.lots)if(x.status==='unallocated'){x.status='waitlisted';x.waitlist_rank=++j}
 }
 return s
}
const names={change_delegate:"更改為未到場代排",reopen:"重新開放登記",change_pending:"暫選更改",change_confirm:"確認更改",change_cancel:"取消更改",sample:'建立虛擬名單',lock:'鎖定名單',draw:'抽出順位',start:'開始選位',pending:'暫選',clear:'取消暫選',delegate:'未到代排',confirm:'確認選位',next:'下一位',waive:'放棄',reset:'重置',create:'載入',load:'匯入'}
export function openPractice(getRole,getPlan,annualStage,getSample,mobileRpc){
 const root=document.createElement('dialog')
 root.id='practice';document.body.append(root)
 let source,editing=null,zoom=1,style="plan",last=0,area=0,plan,delay,page=0,s,admin,busy=false,raw
 const shut=()=>{disconnect();root.close();root.remove()}
 function sync(ev){if(source&&ev.key===key&&root.open){page=0;render();show()}}
 addEventListener('storage',sync)
 root.onclose=()=>{clearTimeout(delay);removeEventListener('storage',sync);disconnect();root.remove();removeEventListener('hashchange',shut);removeEventListener('pagehide',shut)}
 addEventListener('hashchange',shut);addEventListener('pagehide',shut)
 root.showModal()
 const btn=(cmd,name=names[cmd])=>`<button data-do="${cmd}">${name}</button>`
 let bus,waiting=false,drawing=false,timeout
 let revealed=false
 const mobile=mobileControl(root,mobileRpc,pin=>bus?.postMessage({pin}))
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
  raw=localStorage.getItem(key);s=JSON.parse(raw,(k,v)=>{
   if(typeof v==='string'&&/[<>]/.test(v))throw Error('演練資料格式異常')
   return k==='household'?source.registrations[v].household:v
  })
  if(!s)s=structuredClone(source)
  const e=s.event,ph=e.phase,free=available(s)
  if(thirdFree(s))free.push(3)
  s.registrations=structuredClone(source.registrations)
  const lot=s.lots[s.event.current_rank-1],prior=lot?previous(s):null
  const hint=lot?`<div class="prevSpot">2026 原車位<br>${prior?.length?prior.map(n=>free.includes(n)&&lot.status==='waiting'&&!e.pending_spot?`<button class="quick" data-do="pending" data-n="${n}">暫選原車位 ${n} 號</button>`:`<b>${n} 號 · ${n<4&&!thirdTurn(s)?'不開放':lot.spot===n?'已選定':e.pending_spot===n?'待確認':free.includes(n)?'可選':'已選'}</b>`).join('　'):prior?'無原車位':'資料待確認'}</div>`:''
  const map=interactive=>renderMap(s,{interactive,mapStyle:style,zoom,plan,showThird:thirdTurn(s)||s.lots.some(x=>x.spot===3)})
  const upcoming=()=>'<ul class="nextlist">'+(s.lots.slice(e.current_rank,e.current_rank+3).map(x=>`<li><small>${x.rank} 順位</small><b>${x.household}</b><small>名額 ${x.slot}</small></li>`).join('')||'<li>已是最後一位</li>')+'</ul>'
  const special=thirdFree(s)&&lot.status==='waiting'&&!e.pending_spot&&!prior?.includes(3)?'<button class="quick" data-do="pending" data-n="3">本戶可另選 03 號</button>':''
  const html=annualStage(s,editing,map,upcoming,hint+special,true)
  root.innerHTML=`<div class="ops"><b>演練 · 實際戶別 · 不得公告</b><span class="health"></span>${btn('screen','開啟住戶投影 ↗')}${['drawn','completed'].includes(ph)?btn('prev','上一頁')+btn('more','下一頁')+' '+(page+1)+' / '+Math.ceil(s.lots.length/12):''}${btn('reset','重置演練')}${btn('exit','離開')}</div><div class="mobilePanel"></div>${html}
  <section class="card"><div class="toolbar">${btn('export','匯出目前清冊')}<input type="search" placeholder="查詢戶別" aria-label="查詢戶別"></div>
  <h2>${lot?'抽籤順位與選位結果':'住戶登記名單'}</h2><table><tbody>${(lot?s.lots:s.registrations).map(x=>'<tr><td>'+(lot?line(x):x.household+'　'+x.quantity+' 個名額　'+(x.old.length?'原車位 '+x.old.join('、')+' 號':'無原車位'))+'</td></tr>').join('')}</tbody></table></section>`
  root.querySelector('input[type=search]').oninput=ev=>root.querySelectorAll('tr').forEach(tr=>tr.hidden=!tr.textContent.toUpperCase().includes(ev.target.value.trim().toUpperCase()))
  root.querySelectorAll('[data-action],[data-spot],button[id]').forEach(b=>{
   b.dataset.do=b.dataset.action||(b.dataset.spot?(lot?.spot?'change_pending':'pending'):b.id)
   if(b.dataset.spot){b.dataset.n=b.dataset.spot;if(prior?.includes(+b.dataset.spot))b.classList.add('oldBay')}
   if(b.id)b.id='practice-'+b.id
   b.removeAttribute('data-action');b.removeAttribute('data-spot')
  })
  const input=root.querySelector('#spotNumber')
  if(input&&thirdFree(s))input.min='3'
  if(input)input.onkeydown=ev=>{if(ev.key==='Enter')root.querySelector('#practice-propose').click()}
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
 check().then(async()=>{
   const rows=await getSample()
   if(Array.isArray(rows)&&rows.length&&rows.every(r=>Array.isArray(r)&&r.length===2&&Array.isArray(r[1]))){
    shut()
    if(confirm('此分頁仍在使用舊版代號名單。重新載入新版後，請再點「抽籤演練管理」。原進度會保留。')){
     const url=new URL(location.href)
     url.searchParams.set('v','20261215-card5')
     location.replace(url.href)
    }
    return
   }
   source=fromSnapshot(rows)
   try{plan=await getPlan()}catch{alert('無法載入授權平面圖，暫用編號清單。請重新登入後再開啟演練。')}
   if(root.open)render()
 }).catch(e=>{shut();alert(e.message)})
 root.onclick=async ev=>{
  const b=ev.target.closest('[data-do]');if(!b||busy)return
  let cmd=b.dataset.do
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
   if(!confirm('投影會顯示實際戶別及原車位，請確認僅供授權人員演練。'))return
   disconnect()
   const id=crypto.randomUUID()
   bus=new BroadcastChannel('practice-'+id)
   waiting=true
   timeout=setTimeout(()=>{if(waiting){disconnect();alert('投影尚未連線。請允許彈出視窗，或使用 Chrome 開啟測試站。')}},12000)
   bus.onmessage=({data})=>{last=data==="left"?0:Date.now();
    if(data==='ready'){waiting=false;clearTimeout(timeout);show(drawing,!!delay)}
    if((data==='finished'&&drawing)||(data==='displayed'&&!drawing&&s.event.phase==='drawn')){drawing=false;revealed=true;mobile.update(s,true)}
    if(data==='left')drawing=false
    if(data==='live')bus.postMessage('ok')
   }
   window.open(new URL('projection.html?v=change1#'+id,import.meta.url),'_blank','noopener,noreferrer')
   return
  }
  busy=true
  try{
   if(['reset','draw','export','lock'].includes(cmd))await check()

   if(cmd==='lock'&&!confirm('截止登記並鎖定本輪演練名單？'))return
   if(['draw','waive','reset','erase'].includes(cmd)&&!confirm(({draw:'鎖定本輪演練順位？',waive:'確定放棄目前一個名額？',reset:'清除本輪順位及選位，保留演練名單與操作紀錄？',erase:'刪除此機演練名單、進度和紀錄？已下載的檔案請另行清除。'})[cmd]))return
   if(cmd==='reset'){await mobile.close();revealed=false}
   if(cmd==='draw')revealed=false
   let next


   if(!root.open)return
   if(raw!==localStorage.getItem(key)){page=0;render();show();throw Error('其他分頁已更新，請再核對')}
   if(cmd==='more'||cmd==='prev'){const n=Math.ceil(s.lots.length/12);page=(page+n+(cmd==='more'?1:-1))%n}
   else if(cmd==='export'){
    const a=document.createElement('a');a.download='演練結果_不得公告.csv';a.href=URL.createObjectURL(new Blob(['\ufeff演練結果，不得公告,順位,戶別,名額,狀態,車位,備取順位\r\n'+(s.lots.length?s.lots:s.registrations.map(r=>({...r,slot:r.quantity}))).map(x=>'演練結果，不得公告,'+line(x).replaceAll('　',',')).join('\r\n')],{type:'text/csv'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);return
   }else{
    if(cmd==='reset'){next=structuredClone(source);next.log=s.log;zoom=1;style='plan'}
    if(!next)next=step(s,cmd,cmd==='delegate'?available(s)[0]:Number(b.dataset.n))
    next.log.push(new Date().toLocaleString('zh-TW')+'　'+names[cmd]+'　'+(s?.lots[s.event.current_rank-1]?.rank||'')+(cmd.startsWith('change_')?'　'+s.lots[s.event.current_rank-1].spot+' 號 → '+(next.event.pending_spot||next.lots[next.event.current_rank-1].spot)+' 號':''))
    localStorage.setItem(key,JSON.stringify(next,(k,v)=>k==='old'||k==='households'?undefined:k==='household'?source.registrations.findIndex(r=>r.household===v):v));page=0
   }
   editing=null;area=0;render()
   if(cmd==='start'&&bus){
    show(false,true)
    delay=setTimeout(()=>{delay=null;show()},2400)
   }else show(cmd==='draw')
  }catch(e){alert(e instanceof SyntaxError?'請核對 JSON 格式':e.message)}finally{busy=false}
 }
}
