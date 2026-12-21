import {thirdTurn} from './practice-rule.mjs'
const pad=n=>String(n).padStart(2,'0')
const city=Array.from({length:42},(_,i)=>{
 const h=40+(i*83%119),x=i*40
 return '<path d="M'+x+' 208v-'+h+'h9v-9h17v9h9v'+h+'"/>'+Array.from({length:Math.floor(h/15)},(_,r)=>'<path stroke="#a3e6d7" opacity="'+((r+i)%3?'.26':'.72')+'" stroke-dasharray="4 6" d="M'+(x+6)+' '+(219-h+14*r)+'h24"/>').join('')
}).join('')
const ring=Array.from({length:48},(_,j)=>`<path transform="rotate(${7.5*j} 200 200)" d="M200 14v${j%4?6:18}" stroke="${j%4?'#8ddccc':'#ffcf88'}" stroke-width="${j%4?1:3}"/>`).join('')
const ceremony=`<div class="ceremony"><svg viewBox="0 0 400 400" fill="none"><circle cx="200" cy="200" r="193" stroke="#cae9df66"/>${ring}<g class="inner"><circle cx="200" cy="200" r="151" stroke="#71ecc8" stroke-width="2" stroke-dasharray="104 54"/><circle cx="200" cy="49" r="5" fill="#ffe8bd"/><circle cx="200" cy="351" r="5" fill="#ffe8bd"/></g></svg><strong>順位揭曉</strong></div><canvas class="draw" width="1600" height="900"></canvas>`
export function frame(s,page=0,reveal=false){
 const {phase,current_rank:n,pending_spot:p,pending_mode:method}=s.event
 const done=phase==='completed',list=phase==='drawn'||done, l=s.lots[n-1]
 const count=s.registrations.reduce((a,r)=>a+r.quantity,0),used=s.lots.filter(x=>x.spot).length
 const items=done?[...s.lots].sort((a,b)=>(b.waitlist_rank>0?1:0)-(a.waitlist_rank>0?1:0)):s.lots
 const pages=Math.ceil(items.length/12),idx=page%pages||0
 const who=x=>x.household+' · '+x.slot
 const badge=x=>x.waitlist_rank?'備 '+pad(x.waitlist_rank):x.spot?pad(x.spot)+' 號':x.status==='waived'?'放棄':''
 const remaining=59-s.lots.filter(x=>x.spot>=4).length
 const focus=phase==='selecting'
 const confirmed=l?.spot, skip=l?.status==='waived'
 const title=list?(done?'選位結果與備取':'抽籤順位揭曉'):focus?(skip?'本次放棄':confirmed?(l.status==='delegated'?'代排已確認':'選位已確認'):p?(method==='delegated'?'代排待確認':'選位待確認'):'請上前選位'):phase==='locked'?'名單鎖定':'機車位公開抽籤'
 return `<section class="stage"><div class="sky"></div><svg class="town" viewBox="0 0 1640 208" preserveAspectRatio="none" fill="#0b3f46">${city}</svg>
 <header><strong>NEXT<span>1</span>　<small>社區　/　2027 年度機車位</small></strong><b>演練結果・不得公告</b></header>
 ${list?`${reveal?ceremony:""}<main ${reveal?"hidden":""} class="results${reveal?" revealing":""}"><h1>${title}<small>${done?'已選 '+used+' 格　備取 '+s.lots.filter(x=>x.waitlist_rank).length+' 名':'共 '+count+' 個名額'}　 /　${idx+1} 頁，共 ${pages} 頁</small></h1><div class="cards">${items.slice(idx*12,idx*12+12).map(x=>`<div><i>${pad(x.rank)}</i><strong>${who(x)}</strong><em>${badge(x)}</em></div>`).join('')}</div></main>`:
 focus?`<main class="focus"><div><small>第 ${pad(n)} 順位　 /　共 ${count} 位</small><h1>${l.household}</h1><p>第 ${l.slot} 名額</p></div><section class="${confirmed?'ok':''}"><small>${title}</small><strong>${skip?'—':confirmed||p?pad(confirmed||p):'···'}</strong><p>${skip?'不列入備取':confirmed||p?'號車位':'等待選號'}</p></section></main>`:
 `<main class="intro"><small>2027　 /　NEXT1 社區 區分所有權人會議</small><h1>${title}</h1><p>${s.registrations.length} 戶登記　　 ${count} 個名額　　 59 格開放選位</p></main>`}
 <footer><span>${focus?'下一順位　'+(s.lots[n]&&remaining>0?who(s.lots[n]):'—'):list?'順位　 /　戶別 · 名額'+(done?'　 /　結果（備取優先顯示）':''):'依抽籤順位選位　 ·　 請留意叫號'}</span><span>${done?'選位結束':'一般車位剩餘　'+remaining+' 格'}</span></footer></section>`
}

export function animateDraw(host,s){
 const w=host.ownerDocument.defaultView,cv=host.querySelector('.draw'),c=cv.getContext('2d')
 const finish=()=>{
  host.querySelector('.results').hidden=false
  host.querySelector('.results').classList.remove('revealing')
  cv.remove()
 }
 if(w.matchMedia('(prefers-reduced-motion:reduce)').matches)return finish()
 const N=s.lots.length,K=Math.min(3,N),r=Math.min(32,175/Math.sqrt(N)),R=264
 const balls=s.lots.map((lot,i)=>{
  const a=i*2.39996,d=235*Math.sqrt(((i+Math.floor(N*.53))%N+.5)/N)
  return {x:d*Math.cos(a),y:d*Math.sin(a),u:0,v:0,lot}
 })
 const disc=(x,y,r,fill)=>{
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill()
 }
 const label=(str,x,y,size,color='#effffc')=>{
  c.fillStyle=color;c.font='bold '+size+'px system-ui';c.fillText(str,x,y)
 }
 const gold='#ffd493',mint='#8defd9'
 const clamp=x=>Math.max(0,Math.min(1,x))
 function ball(x,y,b,hot){
  if(!b)return
  const g=c.createRadialGradient(x-b*.35,y-b*.42,0,x,y,b)
  g.addColorStop(0,'white');g.addColorStop(.52,hot?'#ffda86':'#88e5d9')
  g.addColorStop(.91,hot?'#b56324':'#17727b');g.addColorStop(1,hot?gold:mint)
  disc(x,y,b,g);disc(x-b*.35,y-b*.43,b*.13,'#ffffffbc')
 }
 function move(active,h,t){
  for(const [i,b] of active.entries()){
   b.u+=(630*Math.sin(i+4*t)-b.u*.45-b.x*1.5)*h
   b.v+=(1050-3400*smooth((t-2.55)/.7)*Math.exp(-((b.x-90*Math.sin(t*4))**2)/8500)+480*Math.cos(i*7+t*5)-b.v*.41)*h
   b.x+=b.u*h;b.y+=b.v*h
   for(let j=0;j<i;j++){
    const a=active[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.sqrt(dx*dx+dy*dy)||.001
    if(d>=2*r)continue
    const nx=dx/d,ny=dy/d,q=r-d/2,k=.93*Math.min(0,(b.u-a.u)*nx+(b.v-a.v)*ny)
    b.x+=q*nx;b.y+=q*ny;a.x-=q*nx;a.y-=q*ny
    b.u-=k*nx;b.v-=k*ny;a.u+=k*nx;a.v+=k*ny
   }
   const d=Math.hypot(b.x,b.y)
   if(d>R-r){
    const nx=b.x/d,ny=b.y/d,k=1.89*Math.max(0,b.u*nx+b.v*ny)
    b.x=nx*(R-r);b.y=ny*(R-r);b.u-=k*nx;b.v-=k*ny
   }
  }
 }
 const smooth=a=>{a=clamp(a);return a*a*(3-2*a)}
 const box=(x,y,width,height,fill,stroke)=>{
  c.beginPath();c.roundRect(x,y,width,height,height*.28);c.fillStyle=fill;c.fill()
  c.strokeStyle=stroke;c.lineWidth=2;c.stroke()
 }
 const arc=(radius,a,b,width,col)=>{
  c.beginPath();c.arc(0,0,radius,a,b);c.lineWidth=width;c.strokeStyle=col;c.stroke()
 }
 const start=w.performance.now()
 let last=0
 balls.forEach((b,i)=>{
  b.x=(i%3-1)*44;b.y=-235;b.u=120*Math.sin(9*i);b.v=440
 })
 function tick(now){
  if(w.closed||!cv.isConnected)return
  const t=(now-start)/1000-2.3
  if(t>=6+K*4.65+1.25)return finish()
  w.requestAnimationFrame(tick)
  if(t<0)return
  c.clearRect(0,0,1600,900);c.globalAlpha=clamp(t*3)
  const phase=t-6,drawn=Math.min(K,Math.max(0,1+Math.floor(phase/4.65)))
  const entered=Math.min(N,Math.ceil(t*N/3.35)),active=balls.slice(drawn,entered)
  for(let dt=Math.min(.075,t-last);dt>0;dt-=.008)move(active,Math.min(dt,.008),t)
  last=t
  c.save();c.translate(408,453)
  const metal=c.createLinearGradient(-200,0,200,0)
  ;['#895622','#ffeaad','#c0813e','#fff0bd','#895622'].forEach((v,i)=>metal.addColorStop(i/4,v))
  box(-190,232,380,49,'#06212d',metal)
  box(-213,273,426,12,metal,'#ffcf8855')
  for(let j=-5;j<=5;j++)disc(j*29,259,3.5,mint)
  const glass=c.createRadialGradient(-85,-140,10,0,0,269)
  glass.addColorStop(0,'#25606b');glass.addColorStop(.8,'#041827');glass.addColorStop(.96,'#144850');glass.addColorStop(1,'#9df8ed')
  disc(0,0,269,glass)
  arc(273,0,7,4,'#84c7c4')
  arc(279,.36,2.78,6,metal)
  c.save();c.beginPath();c.arc(0,0,263,0,7);c.clip()
  for(let j=0;j<64;j++){
   const p=(j*.618+t*.68)%1
   disc((j%7-3)*36+60*Math.sin(j+5*p),241-480*p,1.7,'#87fff977')
  }
  active.forEach((b,i)=>ball(b.x,b.y,r,phase>=0&&i===0&&drawn<K&&phase%4.65>4.24||i===0&&t>5.6&&t<6))
  c.restore()
  c.lineCap='round';arc(246,3.64,4.29,12,'#e3ffff40');arc(223,3.93,4.21,4,'#e3ffff70')
  arc(252,.14,.95,7,'#bafff849')
  box(-57,-325,114,82,'#8ae4e425','#9bcfce')
  box(-72,-272,144,17,metal,'#fff7db')
  box(-68,-333,136,12,metal,'#ffeacc')
  c.restore()
  c.textBaseline='middle'
  const landed=Math.min(K,Math.max(0,1+Math.floor((phase-4.05)/4.65)))
  label(t<3.35?'籤球進場':t<6?'籤球混合中':landed===K?(K===3?'前三順位揭曉':'順位揭曉'):'抽出第 '+pad(landed+1)+' 順位',814,192,53)
  label('共 '+N+' 個名額　每個名額一顆籤球',816,254,28,mint)
  for(let i=0;i<K;i++){
   const y=355+i*149,b=balls[i],u=phase-i*4.65
   box(805,y-61,680,122,'#062131dc',u>=4.05?gold:'#80e9db55')
   if(u<4.05)label('第 '+pad(i+1)+' 順位',965,y,36,'#a5c5c9')
   else{
    ball(873,y,43,true);label(pad(i+1),850,y,36,'#392512')
    label(b.lot.household,962,y,Math.min(64,450/b.lot.household.length));label('第 '+b.lot.slot+' 名額',1260,y,35,mint)
   }
  }
  if(drawn){
   const i=drawn-1,b=balls[i],u=phase-i*4.65
   if(u>=0&&u<4.05){
    const a=smooth(u/.83),f=smooth((u-1.08)/.91),d=smooth((u-3.22)/.83)
    const x=408+b.x*(1-a)+392*f+73*d
    const y=453+b.y*(1-a)-302*a+276*f-102*Math.sin(f*Math.PI)+(355+i*149-427)*d
    const size=r+5*a+(171-r-5)*f-128*d
    c.save();c.globalAlpha=f*(1-d)*.85;c.fillStyle='#031323';c.fillRect(0,110,1600,653)
    c.restore();c.save();c.translate(x,y)
    c.shadowColor='#ffd482';c.shadowBlur=26;ball(0,0,size,true);c.shadowBlur=0
    c.globalAlpha=smooth((u-1.84)/.31)*(1-d);c.textAlign='center'
    arc(195,0,7,2,'#ffe2ad99');arc(206,u,u+1,4,gold);arc(206,u+Math.PI,u+Math.PI+1,4,gold)
    label('第 '+pad(i+1)+' 順位',0,-250,46,gold)
    label(b.lot.household,0,-21,Math.min(97,440/b.lot.household.length),'#192e35');label('第 '+b.lot.slot+' 名額',0,61,38,'#402b1c')
    c.restore()
   }
  }
 }
 w.requestAnimationFrame(tick)
}

export function previous(s){
 const recorded=s.registrations.find(r=>r.household===s.lots[s.event.current_rank-1].household)?.old
 return recorded??null
}
export function selection(s,plan,area){
 const order=s.lots,i=s.event.current_rank-1,l=order[i],pending=s.event.pending_spot,n=pending||l.spot
 const {points,bays}=plan,zoom=area===4
 const prior=()=>previous(s)
function historyBox(){
 const list=prior()
 return '<section class="prior">◇　2026 原車位'+(list?.length?list.map(n=>{
 const owner=order.find(l=>l.spot===n)
 const [kind,msg]=n<4&&!thirdTurn(s)?['no','不開放']:owner?owner.household===order[i].household?['yes','本戶已選']:['no','其他順位已選']:pending===n?['hold','暫選中']:['yes','目前可選']
 return `<div><b>${pad(n)} 號</b><span class="${kind}">${msg}</span></div>`
 }).join(''):'<div class="empty">'+(list?'前一年度無使用車位':'原車位資料待確認')+'</div>')+'</section>'
}
function pins(){
 return (prior()||[]).map(n=>{
 const {w,h,angle}=bays[n], [x,y]=points[n]
 return `<g class="oldmark" transform="translate(${x} ${y})"><rect transform="rotate(${angle})" x="${-w/2}" y="${-h/2}" width="${w}" height="${h}"/><g transform="translate(${w/2+2} 0)"><path d="M0 0 Q11 -20 22 -10 A11 11 0 0 1 22 10 Q11 20 0 0Z" fill="#7327d3" stroke="white" stroke-width="2"/><circle cx="16" cy="0" r="4" fill="white" stroke="none"/></g></g>`
 }).join('')
}
function laneContext(state){
 const used=new Set(state.lots.filter(l=>l.spot).map(l=>l.spot));
 const stallLines=Object.entries(bays).map(([id,b])=>{
 const n=+id,[x,y]=points[n],kind=n<4&&!(n===3&&(thirdTurn(s)||used.has(3)))?'closed':used.has(n)?'taken':pending===n?'pending':'free'
 return `<g class="bay ${kind}" data-n="${n}" transform="translate(${x} ${y})"><rect transform="rotate(${b.angle})" x="${-b.w/2}" y="${-b.h/2}" width="${b.w}" height="${b.h}"/><text y="5.6" transform="scale(.85 1)">${pad(n)}</text></g>`
 }).join('')
 const view=zoom&&pending?[Math.max(105,Math.min(405,points[pending][0]-310)),Math.max(0,Math.min(539,points[pending][1]-200)),630,410].join(' '):['105 0 935 945','110 0 800 435','245 305 725 445','420 565 620 376'][area]
 return plan.svg.replace(/viewBox="[^"]+"/,'viewBox="'+view+'"').replace(/ preserveAspectRatio="[^"]+"/,'').replace('<svg ','<svg preserveAspectRatio="none" ').replace('</svg>',stallLines+pins()+'</svg>')
 }
 return `<aside><small>第 ${pad(i+1)} 順位　/　${order.length}</small><h1>${l.household}</h1><p>第 ${l.slot} 名額</p>
 ${historyBox()}<div class="choiceBox ${l.spot?'done':''}">${l.status==='waived'?'本次放棄':pending&&l.spot?(s.event.pending_mode==='delegated'?'代排待確認':'更改待確認'):l.spot?(l.status==='delegated'?'代排完成':'✓ 選位成功'):pending?(s.event.pending_mode==='delegated'?'代排待確認':'請確認車位'):'請上前選位'}<strong>${n?pad(n)+' 號':l.status==='waived'?'—':'等待選號'}</strong></div>
 <div class="legend"><span class="key0">◇ 原車位僅供參考，不保留</span><br>● 可選　 <span class="key1">■ 暫選</span>　<span class="key2">■ 已選</span>　 <span class="key3">■ 不開放</span></div></aside>
 <div class="plan">${laneContext({lots:order})}</div>`
}
