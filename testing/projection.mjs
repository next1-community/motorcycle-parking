import {frame,selection,animateDraw} from './rehearsal-stage.mjs?v=20261218-mobile2'
import {validatePlan} from './private-assets.mjs'
const id=location.hash.slice(1)
if(!/^[a-f0-9-]{36}$/.test(id))document.body.textContent='請從測試站的抽籤演練管理開啟投影。'
else {
 const bus=new BroadcastChannel('practice-'+id)
 let seen=Date.now(),connected=false
 const ping=()=>bus.postMessage(connected?'live':'ready')
 const timer=setInterval(()=>{
  if(Date.now()-seen>12000){
   connected=false
   document.body.textContent='未連上演練操作台，請回到原視窗重新開啟住戶投影，並使用同一瀏覽器。'
  }
  ping()
 },3000)
 const finish=()=>{
  clearInterval(timer)
  document.body.textContent='投影已結束'
  bus.close()
 }
 bus.onmessage=({data})=>{
  seen=Date.now()
  if(typeof data?.pin==='string'){
   document.querySelector('.phoneQR')?.remove()
   if(/^\d{4}$/.test(data.pin)&&document.querySelector('.stage')){
    document.body.insertAdjacentHTML('beforeend','<aside class="phoneQR">掃碼查順位<img alt="演練順位查詢" src="./lottery.svg">查詢驗證碼<strong>'+data.pin+'</strong><small>演練限定<br>請勿轉傳</small></aside>')
   }
   return
  }
  if(data==='stop'){finish();window.close();return}
  if(data==='ok')return
  const {s,plan,page,area,reveal,transition}=data
  if(!s||/[<>]/.test(JSON.stringify(s)))return
  connected=true
  document.body.innerHTML=frame(s,page,reveal)
  if(transition){
   document.querySelector('h1').textContent='即將開始現場選位'
   document.querySelector('main p').textContent='請第 01 順位　'+s.lots[0].household+'　上前選位'
  }else if(s.event.phase==='selecting'&&plan){
   const main=document.querySelector('main')
   main.className='choice'
   main.innerHTML=selection(s,validatePlan(plan),area)
  }
  if(!reveal&&s.event.phase==='drawn')bus.postMessage('displayed')
  if(reveal){
   animateDraw(document.body,s)
   const wait=()=>document.querySelector('.draw')?setTimeout(wait,200):bus.postMessage('finished')
   wait()
  }
 }
 window.ondblclick=()=>document.documentElement.requestFullscreen?.()
 window.addEventListener('pagehide',()=>{if(connected)try{bus.postMessage('left')}catch{};finish()})
 ping()
}
