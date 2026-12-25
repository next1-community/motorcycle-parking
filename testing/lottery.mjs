import {config} from './config.js'
const $=s=>document.querySelector(s)
let stage=0,home='',rank=0,data=[],free=59,pass=null,done=false
const ram=`<svg viewBox="0 0 176 180" aria-hidden="true"><defs>
<linearGradient id="gold" x2="1" y2="1"><stop stop-color="#fff1bc"/><stop offset=".48" stop-color="#f5bc60"/><stop offset="1" stop-color="#b76524"/></linearGradient>
<g id="flower"><g fill="#fad488">${[0,72,144,216,288].map(v=>'<ellipse rx="3.7" ry="5.4" cy="-5" transform="rotate('+v+')"/>').join('')}</g><circle r="2.7" fill="#ad2322"/></g>
<g id="horn"><path d="M66 64C62 4 0 39 16 83C27 116 60 98 54 78C49 59 29 68 36 81Q44 87 43 77C51 86 37 97 28 83C15 58 47 40 50 68Z" fill="url(#gold)" stroke="#ffe4a2" stroke-width="2"/><path d="M23 49L34 57M35 38L39 52M18 62L25 66M16 75L25 74M23 92L31 86M36 99L36 91" fill="none" stroke="#af5b24" stroke-width="2"/></g>
</defs>
<circle cx="88" cy="88" r="76" fill="#8d1321" stroke="#f7c377" stroke-width="1.5"/><circle cx="88" cy="88" r="70" fill="none" stroke="#e6ac59" stroke-dasharray="1 5" stroke-width="2"/>
<path d="M45 141Q40 121 60 107H116Q136 121 131 141Q90 176 45 141" fill="#fff1cd"/>
<use href="#horn"/><use href="#horn" transform="translate(176) scale(-1 1)"/>
<path d="M58 89Q26 88 28 107Q50 114 58 97L68 122L88 134L108 122L118 97Q126 114 148 107Q150 88 118 89" fill="#ffe4b0"/>
<path d="M51 79Q88 56 125 79L117 112Q90 145 59 112Z" fill="#f4c583"/>
<path d="M49 84C33 76 40 53 53 51C49 32 66 28 74 32C83 15 106 22 108 34C126 29 133 47 128 54C147 64 139 89 121 86Q108 95 97 83Q84 100 71 84Q54 94 49 84" fill="#fff4d7" stroke="#f1bc6e" stroke-width="2"/>
<path d="M58 68C47 61 60 50 67 58S61 76 52 71M91 63C71 66 74 42 90 43S109 67 95 73M115 65C128 66 126 51 116 55" fill="none" stroke="#ecc382" stroke-width="3" stroke-linecap="round"/>
<g stroke="#5a2921" fill="none" stroke-width="3" stroke-linecap="round"><path d="M64 101q5-8 10 0M102 101q5-8 10 0M88 111v6m-7-2q3 6 7 2q4 4 7-2"/></g>
<path d="M83 109Q88 105 93 109L88 114Z" fill="#703328"/><g fill="#e8815d"><ellipse cx="66" cy="109" rx="6" ry="3"/><ellipse cx="110" cy="109" rx="6" ry="3"/></g>
<path d="M55 128Q88 147 121 128L125 139Q88 159 51 139Z" fill="#c12e22"/><circle cx="88" cy="146" r="10" fill="url(#gold)" stroke="#ffefbc"/><path d="M83 146h10m-5 0v7" stroke="#9c5123" stroke-width="2"/>
<use href="#flower" x="143" y="27"/><use href="#flower" x="22" y="128"/><use href="#flower" transform="translate(154 123) scale(.65)"/><path fill="#fff0ab" d="M35 11l2 7 6 2-6 2-2 7-2-7-6-2 6-2zM159 65l2 6 5 2-5 2-2 6-2-6-5-2 5-2z"/></svg>`
const icon=path=>'<div class="icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg></div>'
const clock=icon('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>')
const lock=icon('<rect x="4" y="10" width="16" height="11" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 5v2"/>')
const card=x=>'<div class="card center">'+x+'</div>'
function full(){return (stage===5||done)&&free===0&&rank>0&&rank<=data.length}
function reserve(n){return full()&&n>rank?'<span class="reserve">備取 '+(n-rank)+'</span>':''}
function content(){
 if(!stage||stage===6)return card(clock+'<h2>'+(stage?'本次活動已結束':'服務暫未開放')+'</h2><p>'+(stage?'本次順位與選位結果已停止公開查詢。<br>如需核對，請洽社區管理中心。':'年度機車位抽籤期間才開放查詢。<br>開放時間請留意社區公告。')+'</p>')+'<div class="note">祝您新春愉快・闔家平安</div>'
 if(stage===1)return card(lock+'<h2>輸入查詢驗證碼</h2><p>請查看現場投影上的 4 碼數字</p><form id="verify"><div class="pin"><b></b><b></b><b></b><b></b><input aria-label="查詢驗證碼" maxlength="4" inputmode="numeric" autocomplete="one-time-code"></div><div class="error" role="alert"></div><button class="primary">驗證並進入　→</button></form>')+'<div class="note">找不到查詢驗證碼？請洽現場工作人員</div>'
 if(stage<4)return card((stage===2?clock:'<div class="balls"><i></i><i></i><i></i></div>')+'<h2>'+(stage===2?'驗證成功，等待抽籤':'籤球混合中')+'</h2><p>請留意現場大螢幕<br>順位揭曉後，這裡會顯示查詢結果。</p><hr><div class="row"><span>登記名額　<b>73</b></span><span>一般車位　<b>59</b></span></div>')
 const live=stage===5&&!full()
 return '<div class="card live">'+(live?'<div class="row"><span class="pill">●　現場選位中</span><small>演練中</small></div><div class="row"><div>目前第 <b class="big">'+rank+'</b> 順位</div><div class="stat">一般車位剩餘<br><strong>'+free+'</strong> / 59</div></div><progress max="59" value="'+(59-free)+'"></progress>':'<div class="row"><h2>'+(full()?'一般車位已選完':done?'本輪選位已完成':'抽籤順位已揭曉')+'</h2><span class="pill">共 73 名額</span></div><p>'+(full()?(rank<data.length?'第 '+(rank+1)+' 順位起依序備取，共 '+(data.length-rank)+' 個名額。':'本輪無備取名額。'):done?'僅供演練，請以主任紀錄為準。':'現場選位即將開始，請先確認順位。')+'</p>')+'</div><div class="card"><h2>查詢我的順位</h2><form class="search"><input aria-label="戶別" placeholder="例如 225-8F" maxlength="14" value="'+home+'"><button class="primary">查詢</button></form><div id="results"></div></div><button class="outline" id="list">查看完整順位　›</button><div class="note">請以現場叫號為準</div>'
}
function results(){
 const a=data.flatMap((x,i)=>x===home?[i+1]:[])
 $('#results').innerHTML=a.length?a.map((n,i)=>{const d=n-rank;return '<div class="result"><div class="row"><small>第 '+(i+1)+' 名額</small><strong>第 '+n+' 順位</strong></div>'+(reserve(n)||((stage===4||full())?'':d<0?'<small>已叫號，請洽工作人員核對結果</small>':d<=5?'<div class="warm">'+(d?'前方還有 '+d+' 位，請準備上前':'輪到您了，請至服務台選位')+'</div>':'<div class="row"><small>等候中</small><span>前方還有 '+d+' 位</span></div>'))+'</div>'}).join(''):'<div class="result">查無此戶別，請確認後再試。</div>'
}
function list(){
 const d=$('dialog'),live=stage===5&&!full(),previous=d.querySelector('.rankScroll')?.scrollTop
 const focused=d.contains(document.activeElement)?document.activeElement:null
 const jumpRank=focused?.dataset.jump
 const wasCurrent=focused?.classList.contains('now')
 const mine=data.flatMap((x,i)=>x===home?[i+1]:[])
 const jumps=mine.map(n=>'<button data-jump="'+n+'">我的第 '+n+' 順位</button>').join('')
 d.setAttribute('aria-label','抽籤順位')
 d.innerHTML='<div class="rankHead"><div><strong>抽籤順位</strong><span>共 '+data.length+' 個名額</span></div><button id="close" aria-label="關閉順位清單">×</button></div>'+
 (live||jumps?'<div class="rankNav">'+(live?'<button class="now" data-jump="'+rank+'">● 叫號中　'+rank+'</button>':'')+jumps+'</div>':'')+
 '<div class="rankLine rankLabels"><span>順位</span><span>戶別</span><span>狀態</span></div>'+
 '<div class="rankScroll" tabindex="0">'+data.map((x,i)=>{
  const current=live&&i+1===rank,own=x===home
  return '<div class="rankLine '+(current?'called':own?'mine':'')+'"><b>'+String(i+1).padStart(2,'0')+'</b><span>'+x+(own?' <em>我</em>':'')+'</span><span>'+(reserve(i+1)||(current?'<strong>叫號中</strong>':full()?'已叫號':done?'已結束':!live?'待開始':i+1<rank?'已叫號':'等待中'))+'</span></div>'
 }).join('')+'</div><div class="rankFoot">請以現場叫號為準</div>'
 if(!d.open)d.showModal()
 notice()
 const box=d.querySelector('.rankScroll')
 const jump=n=>{box.scrollTop=box.children[0].offsetHeight*Math.max(0,n-3)}
 for(const b of d.querySelectorAll('[data-jump]'))b.onclick=()=>jump(+b.dataset.jump)
 if(previous!=null)box.scrollTop=previous
 else jump(live?rank:mine[0]||(full()?rank+1:1))
 $('#close').onclick=()=>d.close()
 if(focused){
  const target=focused.id==='close'?$('#close'):wasCurrent?d.querySelector('.now'):
   jumpRank?Array.from(d.querySelectorAll('[data-jump]:not(.now)')).find(b=>b.dataset.jump===jumpRank):box
  ;(target||box).focus({preventScroll:true})
 }
}
function render(){
 $('article').innerHTML='<header class="'+([4,5].includes(stage)?'short':'')+'"><div class="brand"><div><strong>NEXT1</strong>　社區</div><em>迎 春 納 福</em></div><div class="hero"><div class="label">'+(stage?'2027 年度':'年度服務')+'</div><h1>機車位抽籤'+([4,5].includes(stage)?'':'<br>')+'順位查詢</h1>'+(stage?'<time>01 月 09 日　星期六</time>':'')+ram+'</div></header><main>'+content()+'</main><footer>NEXT1 社區管理中心　｜　測試站演練</footer>'
 if(stage===1){let el=$('.pin input');el.oninput=()=>{el.value=el.value.replace(/\D/g,'');$('.error').textContent='';document.querySelectorAll('.pin b').forEach((b,i)=>{b.textContent=el.value[i]||'';b.classList.toggle('active',i===el.value.length)})};el.onfocus=el.oninput;$('#verify').onsubmit=e=>{e.preventDefault();refresh(el.value)}}
 if($('#results')){if(home)results();$('.search').onsubmit=e=>{e.preventDefault();home=$('.search input').value.trim().toUpperCase().replace(/[^0-9F-]/g,'');$('.search input').value=home;results();notice()}}
}
let misses=0
function notice(){
 const delayed=misses>1
 for(const el of document.querySelectorAll('.live')){
  let tag=el.querySelector('.syncHint')
  if(!misses){tag?.remove();el.classList.remove('syncing');continue}
  if(!tag){
   tag=document.createElement('div')
   tag.className='syncHint'
   tag.setAttribute('role','status')
   el.prepend(tag)
  }
  el.classList.add('syncing')
  tag.textContent=delayed?'連線異常，請以現場叫號為準':'順位更新中，暫示上次順位'
 }
 const big=$('.live .big')
 if(big)big.previousSibling.nodeValue=misses?'上次第 ':'目前第 '
 const foot=$('dialog .rankFoot')
 if(foot){
  foot.setAttribute('role','status')
  foot.textContent=misses?(delayed?'連線異常，請以現場叫號為準':'順位更新中，暫示上次順位'):'請以現場叫號為準'
 }
 for(const el of document.querySelectorAll('.now,.called strong,.result .warm')){
  if(misses){
   if(!el.dataset.original)el.dataset.original=el.textContent
   el.textContent=el.classList.contains('now')?'上次叫號　'+rank:'更新中'
  }else if(el.dataset.original){
   el.textContent=el.dataset.original
   delete el.dataset.original
  }
 }
 document.body.classList.toggle('syncPending',!!misses)
}
function hold(){
 if(!pass||stage!==5||!data.length)return false
 if(++misses>=3)return false
 notice()
 return true
}
let timer,version=0,last=''
let stalled=false
function clear(){
 stalled=false
 misses=0;notice();rank=0;free=59;done=false
 $('dialog').close();$('dialog').replaceChildren()
 home='';data=[];last=''
}
async function refresh(code=null){
 const id=++version
 clearTimeout(timer)
 if(document.hidden)return
 try{
  const r=await fetch(config.url+'/rest/v1/rpc/next1_test_lottery_read',{
   method:'POST',headers:{apikey:config.key,'Content-Type':'application/json'},
   body:JSON.stringify({pass,code}),cache:'no-store',signal:AbortSignal.timeout(8000)})
  if([401,403].includes(r.status)){clear();pass=null;stage=1;render();return}
  if(!r.ok)throw Error()
  const v=await r.json()
  if(id!==version)return
  const next={closed:0,verify:1,wrong:1,limited:1,waiting:2,drawing:3,drawn:4,selecting:5,completed:4}[v.state]
  if(next===undefined)throw Error()
  if(next>=4&&(!v.pass||!Array.isArray(v.homes)||!v.homes.length||!Number.isInteger(v.rank)||v.rank<0||v.rank>v.homes.length||!Number.isInteger(v.free)||v.free<0||v.free>59))throw Error()
  if(next===2&&pass&&v.pass===pass&&stage===5&&(data.length||stalled)){
   if(hold())return
   clear();stalled=true
   $('article').innerHTML=card(clock+'<h2>進度更新中</h2><p>請以現場叫號為準。</p>')
   return
  }
  if(next<2||!v.pass||pass&&v.pass!==pass&&stage>=4)clear()
  stalled=false;misses=0;notice()
  pass=v.pass||null

  const stamp=JSON.stringify([next,v.rank,v.free,v.state==='completed',v.homes])
  if(stamp!==last){
   const input=$('.search input'),keep=input&&document.activeElement===input
   stage=next;rank=v.state==='completed'&&!v.rank&&full()?rank:v.rank;free=v.free;data=v.homes||[];done=v.state==='completed'
   if(!data.every(x=>/^[a-z0-9-]+$/i.test(x)))throw Error()
   render()
   if($('#list')){
    $('#list').onclick=list
    if(input)$('.search input').value=input.value
    if(keep)$('.search input').focus({preventScroll:true})
    if($('dialog').open)list()
   }
   last=stamp
  }
  if(code!==null&&next===1){
   $('.error').textContent=v.state==='limited'?'嘗試次數過多，請稍後再試或洽主任。':'查詢驗證碼不正確，請重新輸入。'
   $('.pin input').select()
  }
 }catch{
  if(id!==version)return
  if(hold())return
  clear();stalled=stage===5
  $('article').innerHTML=card(clock+'<h2>連線中斷，正在重新連線</h2><p>請先留意投影叫號。</p>')
 }finally{
  if(id===version)timer=setTimeout(()=>refresh(),stage===3?1800:4500)
 }
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){version++;clearTimeout(timer);clear();$('article').textContent='重新確認進度中…'}
 else refresh()
})
refresh()
