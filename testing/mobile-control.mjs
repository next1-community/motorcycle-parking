import {available} from '../engine.mjs'
export function snapshot(s,revealed){
 const phase=s.event.phase
 const mode=phase==='drawn'&&!revealed?'drawing':['drawn','selecting','completed'].includes(phase)?phase:'waiting'
 const ordering=['waiting','drawing'].includes(mode)?null:s.lots.map(x=>s.registrations.findIndex(r=>r.household===x.household)+1)
 return {mode,ordering,position_no:mode==='selecting'?s.event.current_rank:0,free_count:available(s).length}
}
export function mobileControl(root,rpc,send){
 const owner_key=crypto.randomUUID()
 let pin='',active=false,message='',chain=Promise.resolve(),state,stamp='',timer
 function paint(){
  const panel=root.querySelector('.mobilePanel')
  if(panel)panel.innerHTML='<strong>手機順位查詢</strong> '+(active?
   '<span>查詢驗證碼　<b>'+pin+'</b></span><button data-mobile="rotate">更換查詢驗證碼</button><button data-mobile="close">關閉查詢</button>':
   '<button data-mobile="open">開放手機查詢</button>')+
   '<a href="/lottery" target="_blank" rel="noopener">預覽查詢頁 ↗</a><small></small>'
  if(panel)panel.querySelector('small').textContent=message
  send(pin)
 }
 function run(cmd){
  chain=chain.then(async()=>{
   if(cmd!=='open'&&!active)return
   if(cmd==='open'&&(!root.open||active))return
   if(!root.open&&cmd!=='close')return
   try{
    const v=await rpc({...state,owner_key,cmd})
    if(v.expired||cmd==='close'){
     pin='';active=false;message=v.expired?'連線逾時，請重新開放。':'已關閉'
    }else{
     active=true;pin=v.pin;message='僅供演練，請勿轉傳。'
    }
   }catch(e){
    pin=''
    message=cmd==='open'?'無法開放，請確認登入及其他操作台是否正在演練。':'同步中斷，請檢查連線。'
    if(cmd==='close'){active=false;message='未確認關閉，停止同步後 60 秒內自動關閉。'}
   }
   paint()
  })
  return chain
 }
 root.addEventListener('click',e=>{
  const cmd=e.target.dataset.mobile
  if(cmd)run(cmd)
 })
 timer=setInterval(()=>{if(active)run('sync')},15000)
 root.addEventListener('close',()=>{clearInterval(timer);run('close')},{once:true})
 return {
  paint, close:()=>run('close'),
  update(s,revealed){
   state=snapshot(s,revealed)
   const next=JSON.stringify(state)
   if(active&&stamp!==next)run('sync')
   stamp=next
  }
 }
}
