import {available} from '../engine.mjs'
export function snapshot(s,revealed){
 const phase=s.event.phase
 const mode=phase==='drawn'&&!revealed?'drawing':['drawn','selecting','completed'].includes(phase)?phase:'waiting'
 const ordering=['waiting','drawing'].includes(mode)?null:s.lots.map(x=>s.registrations.findIndex(r=>r.household===x.household)+1)
 return {mode,ordering,position_no:['selecting','completed'].includes(mode)?s.event.current_rank:0,free_count:available(s).length}
}
export function mobileControl(root,rpc,send){
 const owner_key=crypto.randomUUID()
 let active=false,pin='',state,stamp='',chain=Promise.resolve(),notice='',busy=false
 let other=null,deadline=0,next=0,checking=false,unknown=true
 const seconds=()=>Math.max(0,Math.ceil((deadline-Date.now())/1000))
 const button=(cmd,label)=>'<button type="button" data-mobile="'+cmd+'" '+(busy?'disabled':'')+'>'+label+'</button>'
 function paint(){
  const panel=root.querySelector('.mobilePanel')
  if(!panel)return
  const left=seconds(),lost=other&&left<=40
  let title='尚未開放查詢',actions=button('open','開放手機查詢'),note='僅供演練，請勿轉傳。'
  if(active){
   title=pin?'已開放查詢':'同步中斷'
   actions=(pin?'<span>查詢驗證碼　<b>'+pin+'</b></span>'+button('rotate','更換查詢驗證碼'):'')+button('close','關閉查詢')
  }else if(unknown){
   title=checking?'確認狀態中…':'尚未確認狀態'
   actions=checking?'':button('status','重新確認')
  }else if(other){
   title=lost?'等待原操作台重新連線':'其他操作台正在使用中'
   note=other.matches&&state.mode!=='drawing'?'接手後原操作台會停止同步。':'進度不同或正在抽籤，請由原操作台繼續。'
   actions='<span>若未續連，<span data-left>'+left+'</span> 秒後釋放</span>'+
    (other.matches&&state.mode!=='drawing'?button('take','接手操作'):'')
  }
  panel.innerHTML='<strong>手機順位查詢</strong><span class="mobileState" data-tone="'+(pin?'live':other||unknown||active?'warn':'idle')+'">● '+title+'</span>'+actions+
   '<a href="/lottery" target="_blank" rel="noopener">預覽住戶查詢頁 ↗</a><small role="status"></small>'
  panel.querySelector('small').textContent=busy?'處理中，請稍候…':notice||note
  send(pin)
 }
 function run(cmd){
  chain=chain.then(async()=>{
   if(!state||(!root.open&&cmd!=='close')||(!active&&['close','sync','rotate'].includes(cmd)))return
   if(cmd==='open'&&active)return
   const status=cmd==='status'
   checking=true
   if(!status&&cmd!=='sync')busy=true
   if(busy||unknown)paint()
   try{
    const v=await rpc({...state,owner_key,cmd})
    pin='';other=null;unknown=false;active=false;notice=''
    if(v.expired){unknown=true;notice='操作權已變更或連線逾時，正在重新確認。'}
    else if(v.state==='busy'){other=v;deadline=Date.now()+v.seconds*1000}
    else if(/^\d{4}$/.test(v.pin)){active=true;pin=v.pin}
    else if(cmd!=='close'&&v.state!=='closed')throw Error()
   }catch(e){
    pin='';other=null
    if(cmd==='close')active=false
    unknown=!active
    notice=/登入|授權/.test(e.message)||[401,403].includes(e.status)?'請重新登入經理或系統管理員帳號。':
     /已有演練/.test(e.message)?'其他操作台已開放，正在確認狀態。':
     cmd==='close'?'關閉未確認，原操作台停止同步後最多 60 秒釋放。':'連線失敗，將自動重試。'
   }finally{
    next=Date.now()+(unknown?3000:active?15000:other?5000:10000)
    checking=busy=false
    paint()
   }
  })
  return chain
 }
 root.addEventListener('click',e=>{
  let cmd=e.target.dataset.mobile
  if(!cmd||busy||!root.open)return
  if(cmd==='take'){
   const generation=other?.generation
   if(!generation||!confirm('接手手機查詢？原操作台將停止同步，住戶須輸入新的查詢驗證碼。此操作不會移轉抽籤及選位紀錄。'))return
   cmd='take:'+generation
  }
  run(cmd)
 })
 const timer=setInterval(()=>{
  if(!root.open||checking||!state)return
  const left=seconds(),el=root.querySelector('[data-left]')
  if(el)el.textContent=left
  if(other&&left===40)paint()
  if(Date.now()>=next||(other&&!left))run(active?'sync':'status')
 },1000)
 root.addEventListener('close',()=>{clearInterval(timer);run('close')},{once:true})
 return {
  paint,close:()=>run('close'),
  update(s,revealed){
   state=snapshot(s,revealed)
   const value=JSON.stringify(state)
   if(!stamp||stamp!==value)run(active?'sync':'status')
   stamp=value
  }
 }
}
