import {demoSeed,demoAction,available} from '../engine.mjs'
import {frame,animateDraw,selection,previous} from './rehearsal-stage.mjs'
const key='next1.practice.2027.v1'
export function seed(a,b){
 if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||b>8||a+b<1||a+b>93)throw Error('請確認戶數，雙名額最多 8 戶，合計 1 至 93 戶。')
 return {...demoSeed(),registrations:Array.from({length:a+b},(_,i)=>({household:'T'+String(i+1).padStart(3,'0'),quantity:i<a?1:2})),log:[]}
}
export function step(state,cmd,n){
 const s=demoAction(state,cmd,n)
 if(s.event.phase==='completed'){
  let j=0
  for(const x of s.lots)if(x.status==='unallocated'){x.status='waitlisted';x.waitlist_rank=++j}
 }
 return s
}
const names={sample:'建立虛擬名單',lock:'鎖定名單',draw:'抽出順位',start:'開始選位',pending:'暫選',clear:'取消暫選',delegate:'未到代排',confirm:'確認選位',next:'下一位',waive:'放棄',reset:'重置',create:'載入',load:'匯入'}
export function openPractice(getRole,getPlan){
 const root=document.createElement('dialog')
 root.id='practice';document.body.append(root)
 let area=0,plan,delay,win,page=0,s,admin,busy=false,raw
 const shut=()=>{win?.close();root.close();root.remove()}
 function sync(ev){if(ev.key===key&&root.open){page=0;render();show()}}
 addEventListener('storage',sync)
 root.onclose=()=>{clearTimeout(delay);removeEventListener('storage',sync);win?.close();root.remove();removeEventListener('hashchange',shut);removeEventListener('pagehide',shut)}
 addEventListener('hashchange',shut);addEventListener('pagehide',shut)
 root.showModal()
 const btn=(cmd,name=names[cmd])=>`<button data-do="${cmd}">${name}</button>`
 function show(reveal=false){
  if(!win||win.closed)return
  if(!s){win.close();return}
  win.document.body.innerHTML=frame(s,page,reveal)
  if(s.event.phase==='selecting'&&plan){
   const main=win.document.querySelector('main')
   main.className='choice';main.innerHTML=selection(s,plan,area)
  }
  if(reveal)animateDraw(win.document.body,s)
 }
 function render(){
  raw=localStorage.getItem(key);s=JSON.parse(raw,(k,v)=>{
   if(typeof v==='string'&&/[<>]/.test(v))throw Error('演練資料格式異常')
   return v
  })
  const e=s?.event,ph=e?.phase,l=s?.lots[e.current_rank-1],free=s?available(s):[]
  const tools=ph==='selecting'&&plan?['全圖','上區','中區','下區',...(e.pending_spot?['放大位置']:[])].map((v,k)=>btn('view'+k,v)).join(''):''
  const quick=ph==='selecting'&&l.status==='waiting'&&!e.pending_spot?(previous(s)||[]).filter(n=>free.includes(n)).map(n=>`<button class="quick" data-do="pending" data-n="${n}">暫選原車位 ${n} 號</button>`).join(''):''
  const menu=!s?admin?`<p>只載入名額分布，系統會自動建立 T 開頭的虛擬戶別。</p><label>單名額戶數 <input id="one" type="number" value="61" min="0"></label> <label>雙名額戶數 <input id="two" type="number" value="6" min="0" max="8"></label>${btn('create','建立演練名單')}<p>或匯入僅含 single、double 兩欄數量的 JSON 檔。</p><input type="file" accept=".json" id="file">${btn('load','匯入名額統計')}`:btn('sample','建立虛擬演練名單'):
  `<h3>${s.registrations.length} 戶　${s.registrations.reduce((n,x)=>n+x.quantity,0)} 個名額　剩餘 ${free.length} 格</h3>
  ${btn('screen','開啟住戶投影 ↗')}${['drawn','completed'].includes(ph)?btn('prev','上一頁')+btn('more','下一頁')+' 投影 '+(page+1)+' / '+Math.ceil(s.lots.length/12):''}<hr>
  ${ph==='registration'?btn('lock'):ph==='locked'?btn('draw'):ph==='drawn'?btn('start'):ph==='completed'?'選位結束　備取 '+s.lots.filter(x=>x.waitlist_rank).length+' 名'+btn('export','下載演練結果'):
  `<h3>第 ${l.rank} 順位　${l.household}　第 ${l.slot} 名額</h3>${tools}<br>${quick}`+(l.status!=='waiting'?btn('next',free.length&&s.lots[e.current_rank]?'下一位':'完成並公布結果'):e.pending_spot?`<b>${e.pending_mode==='delegated'?'未到代排':'暫選'} ${e.pending_spot} 號</b>`+btn('confirm')+btn('clear'):btn('delegate','未到代排 '+free[0]+' 號')+btn('waive')+'<div class="spots">'+Array.from({length:59},(_,i)=>`<button data-do="pending" data-n="${i+4}" ${free.includes(i+4)?'':'disabled'}>${i+4}</button>`).join('')+'</div>')}
  <details><summary>名單與順位</summary>${s.lots.length?s.lots.map(line).join('<br>'):s.registrations.map(r=>r.household+' × '+r.quantity).join('　')}</details>
  <details><summary>演練紀錄</summary>${s.log.slice().reverse().join('<br>')}</details><hr>${btn('reset','重新演練，保留名單')}${admin?btn('erase','清除此機演練資料'):''}`
  root.innerHTML=`<header>${btn('exit','離開')}測試站限定　 /　抽籤演練管理</header><p>限此瀏覽器・名單與原車位均為模擬資料・不得公告。投影視窗可雙擊全螢幕。</p>${menu}`
 }
 function line(x){return [x.rank,x.household,x.slot,({waiting:'待選',selected:'已選',delegated:'代排',waived:'放棄',waitlisted:'備取'})[x.status],x.spot||'—',x.waitlist_rank||'—'].join('　')}
 async function check(){
  const role=await getRole()
  if(!root.open||!['manager','system_admin'].includes(role)){shut();throw Error('限已登入的經理及系統管理員操作')}
  admin=role==='system_admin'
 }
 check().then(async()=>{
   try{plan=await getPlan()}catch{alert('無法載入授權平面圖，暫用編號清單。請重新登入後再開啟演練。')}
   if(root.open)render()
 }).catch(e=>{shut();alert(e.message)})
 root.onclick=async ev=>{
  const b=ev.target.closest('[data-do]');if(!b||busy)return
  const cmd=b.dataset.do
  if(['prev','more','start','screen'].includes(cmd)&&win&&!win.closed&&win.document.querySelector('.draw'))return alert('請等投影揭曉完成。')
  if(cmd==='exit')return shut()
  if(delay)return
  if(cmd.startsWith('view')){area=Number(cmd.slice(4));show();return}
  if(cmd==='screen'){
   win?.close();win=window.open('','_blank')
   if(!win)return alert('請允許開啟投影視窗')
   win.opener=null;win.document.title='NEXT1｜演練結果，不得公告'
   const target=win
   try{
    const response=await fetch(new URL('rehearsal-stage.css',import.meta.url))
    if(!response.ok)throw Error()
    const css=await response.text()
    if(target.closed||target!==win)return
    const sheet=new target.CSSStyleSheet()
    sheet.replaceSync(css)
    target.document.adoptedStyleSheets=[sheet]
   }catch{target.close();return alert('投影樣式載入失敗，請重新開啟。')}
   win.document.ondblclick=()=>win.document.documentElement.requestFullscreen()
   show();return
  }
  busy=true
  try{
   if(['erase','load','create','reset','draw','export'].includes(cmd))await check()
   if(['erase','load','create'].includes(cmd)&&!admin)throw Error('限系統管理員操作')
   if(['draw','waive','reset','erase'].includes(cmd)&&!confirm(({draw:'鎖定本輪演練順位？',waive:'確定放棄目前一個名額？',reset:'清除本輪順位及選位，保留演練名單與操作紀錄？',erase:'刪除此機演練名單、進度和紀錄？已下載的檔案請另行清除。'})[cmd]))return
   let next
   if(cmd==='sample')next=seed(61,6)
   if(cmd==='create')next=seed(root.querySelector('#one').valueAsNumber,root.querySelector('#two').valueAsNumber)
   if(cmd==='load'){
    const f=root.querySelector('#file').files[0]
    if(!f||f.size>256)throw Error('請選擇小於 256 位元組的名額統計檔')
    const data=JSON.parse(await f.text())
    if(Object.keys(data).sort().join()!=='double,single')throw Error('僅接受單、雙名額統計')
    next=seed(data.single,data.double)
   }
   if(!root.open)return
   if(raw!==localStorage.getItem(key)){page=0;render();show();throw Error('其他分頁已更新，請再核對')}
   if(cmd==='erase'){localStorage.removeItem(key);page=0}
   else if(cmd==='more'||cmd==='prev'){const n=Math.ceil(s.lots.length/12);page=(page+n+(cmd==='more'?1:-1))%n}
   else if(cmd==='export'){
    const a=document.createElement('a');a.download='演練結果_不得公告.csv';a.href=URL.createObjectURL(new Blob(['\ufeff演練結果，不得公告,順位,虛擬戶別,名額,狀態,車位,備取順位\r\n'+s.lots.map(x=>'演練結果，不得公告,'+line(x).replaceAll('　',',')).join('\r\n')],{type:'text/csv'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);return
   }else{
    if(cmd==='reset')next={...demoSeed(),registrations:s.registrations,log:s.log}
    if(!next)next=step(s,cmd,cmd==='delegate'?available(s)[0]:Number(b.dataset.n))
    next.log.push(new Date().toLocaleString('zh-TW')+'　'+names[cmd]+'　'+(s?.lots[s.event.current_rank-1]?.household||''))
    localStorage.setItem(key,JSON.stringify(next));page=0
   }
   area=0;render()
   if(cmd==='start'&&win&&!win.closed){
    win.document.body.innerHTML=frame({...s,event:{...s.event,phase:'locked'}})
    win.document.querySelector('h1').textContent='即將開始現場選位'
    win.document.querySelector('main p').textContent='請第 01 順位　'+s.lots[0].household+'　上前選位'
    delay=setTimeout(()=>{delay=null;show()},2400)
   }else show(cmd==='draw')
  }catch(e){alert(e instanceof SyntaxError?'請核對 JSON 格式':e.message)}finally{busy=false}
 }
}
