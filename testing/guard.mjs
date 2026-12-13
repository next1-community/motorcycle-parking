import {fetchPrivateAsset,validatePlan} from './private-assets.mjs?v=20261203-export1';
const sheet=document.createElement('link');
sheet.rel='stylesheet';sheet.href=new URL('guard.css',import.meta.url);document.head.append(sheet);
const icons={
 rules:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 lookup:'M8 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0m14 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0M3 12h6l3 5h2l3-5-2-8h-3m4 3h4M4 9h5',
 finance:'M3 9h18L12 3 3 9ZM6 12v6m6-6v6m6 0v-6M3 21h18',
 vendors:'M4 3h12l4 4v14H4ZM14 3v6h6M8 13h8M8 17h5',
 arrow:'M5 12h14m-6-6 6 6-6 6'};
const svg=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[k]+'"/></svg>';
export function tile(key,title){
 const hint={rules:'查閱規約與管理辦法',lookup:'依車位、車牌或戶別查詢',finance:'查看財務報表',vendors:'查閱廠商及合約資料'};
 return '<a class="gx '+key+'" href="'+location.pathname+location.search+'#/home?view='+key+'"><i>'+svg(key)+'</i><span>'+title+'<small>'+hint[key]+'</small></span>'+svg('arrow')+'</a>';
}
export const shell='<section id="gx"><a href="#/home">← 管理首頁</a><h1>機車位查詢</h1><form><select aria-label="查詢方式"><option value="spot">車位編號</option><option value="house">戶別</option><option value="plate">車牌號碼</option></select><input aria-label="查詢內容" placeholder="例如 025" inputmode="numeric" required maxlength="16"><button>查詢</button></form><div class="gbar"><h2>當期車位</h2><button aria-pressed="true">平面圖</button><button aria-pressed="false">編號</button></div><p class="legend">載入中…</p><div class="gpan"></div><dialog aria-label="查詢結果"><button class="gc" aria-label="關閉">×</button><div role="status"></div></dialog></section>';
export async function mountGuard(root,rpc,config,token,manager){
 const $=s=>root.querySelector(s),dlg=$('dialog'),out=$('[role=status]'),panel=$('.gpan'),tabs=root.querySelectorAll('.gbar button');
 const api=(kind,q='')=>rpc('guard_lookup',{kind,q},true);
 let seq=0,plan,spots,selected,timer;
 const hide=()=>{seq++;clearTimeout(timer);out.replaceChildren();dlg.close()};
 $('.gc').onclick=hide;dlg.onclose=()=>{if(!dlg.open)hide()};
 const line=(tag,s)=>{const el=document.createElement(tag);el.textContent=s;out.append(el);return el};
 const button=(label,fn)=>{const b=line('button',label);b.onclick=fn};
 const labels={assigned:'已配發',vacant:'空位',unavailable:'不開放',not_recorded:'待核對'};
 function draw(map){
  map=!!(map&&plan);panel.replaceChildren();panel.classList.toggle('diagram',map);
  tabs[0].disabled=!plan;tabs[0].setAttribute('aria-pressed',String(map));tabs[1].setAttribute('aria-pressed',String(!map));
  const grid=document.createElement('div');panel.append(grid);
  if(map){
   grid.innerHTML=plan.svg;
   const svg=grid.querySelector('svg');
   const layer=document.createElementNS(svg.namespaceURI,'g');
   layer.setAttribute('class','motorcycle-bays');
   for(const [n,bay] of Object.entries(plan.bays)){
    const rect=document.createElementNS(svg.namespaceURI,'rect');
    for(const [attr,value] of Object.entries({x:bay.x,y:bay.y,width:bay.w,height:bay.h}))rect.setAttribute(attr,value);
    if(bay.angle)rect.setAttribute('transform','rotate('+bay.angle+' '+plan.points[n].join(' ')+')');
    rect.setAttribute('class','stall s-'+(spots[n]||'not_recorded'));
    rect.dataset.bay=n;
    rect.classList.toggle('chosen',selected===n);
    rect.onclick=()=>find('spot',n);
    layer.append(rect);
   }
   svg.append(layer);
  }
  for(const [n,status] of Object.entries(spots)){
   if(!/^\d+$/.test(n))continue;
   const b=document.createElement('button');b.textContent=n.padStart(2,'0');b.className='s-'+status;b.setAttribute('aria-label',n+' 號 '+(labels[status]||'待核對'));b.setAttribute('aria-pressed',String(n===selected));
   if(map){
    const [x,y]=plan.points[n],bay=plan.bays[n];
    const a=bay.angle*Math.PI/180,dx=bay.x+bay.w/2-x,dy=bay.y+bay.h/2-y;
    b.style.left=(x+dx*Math.cos(a)-dy*Math.sin(a))/1043*100+'%';
    b.style.top=(y+dx*Math.sin(a)+dy*Math.cos(a))/960*100+'%';
    b.style.width=bay.w/1043*100+'%';b.style.height=bay.h/960*100+'%';
    b.style.transform='translate(-50%,-50%) rotate('+bay.angle+'deg)';
    const num=document.createElement('span');num.textContent=b.textContent;
    num.style.transform='rotate('+(-bay.angle)+'deg)';b.replaceChildren(num);
   }
   b.onclick=()=>find('spot',n);grid.append(b)
  }
 }
 async function find(k,v){
  const id=++seq;clearTimeout(timer);if(!dlg.open)dlg.showModal();out.textContent='查詢中…';
  timer=setTimeout(hide,45000);
  try{
   const data=await api(k,v);if(id!==seq||!root.isConnected)return;
   out.replaceChildren();
   if(data.slow)return line('p','查詢次數已達上限，請稍後再試。');
   if(data.choices){line('h2','請選擇車位');for(const n of data.choices)button(n+' 號',()=>find('spot',String(n)));return}
   if(k==='call'){
    if(!/^09\d{8}$/.test(data.phone))return line('p','目前無可用電話，請洽管理中心。');
    const a=line('a','撥打電話');a.href='tel:'+data.phone;a.className='dial';line('p','手機可能保留通話紀錄。');return
   }
   if(!data.spot)return line('p',k==='spot'&&spots?.[v]&&spots[v]!=='assigned'?v+' 號 · '+labels[spots[v]]:'查無可用的當期資料，請洽管理中心。');
   selected=String(data.spot);panel.querySelectorAll("[data-bay]").forEach(r=>r.classList.toggle("chosen",r.dataset.bay===selected));panel.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.textContent===data.spot)));
   line('h2',selected.padStart(3,'0')+' 號機車位');line('p','戶別　'+data.house);
   if(data.plate)line('p','車牌　'+data.plate);
   if(!data.mask)line('p','聯絡資料待確認，請洽管理中心。');
   else{line('p',data.name+'　'+data.mask);button('聯繫住戶',()=>find('call',data.ref))}
   if(manager)button(data.mask?'重新確認聯絡資料':'確認聯絡資料',()=>{
    clearTimeout(timer);timer=setTimeout(hide,180000);
    const form=document.createElement('form');
    form.innerHTML='<label>車牌號碼<input name="vehicle" required pattern="[A-Za-z0-9]{2,4}\x2d[A-Za-z0-9]{2,4}" placeholder="ABC-1234"></label><label>聯絡人<input name="person" maxlength="30" required></label><label>手機<input name="mobile" inputmode="tel" required pattern="09[0-9]{8}"></label><label><input type="checkbox" required> 已核對車位、戶別及聯絡資料</label><button>確認儲存</button><small role="alert"></small>';
    form.onsubmit=async e=>{
     e.preventDefault();const f=new FormData(form);form.querySelector('button').disabled=true;
     try{await rpc('confirm_spot',{n:data.spot,yr:data.yr,rev:data.rev,unit_id:data.house,vehicle:f.get('vehicle'),person:f.get('person'),mobile:f.get('mobile')},true);if(seq===id)find('spot',selected)}
     catch{form.querySelector('small').textContent='儲存失敗，請重新核對配發與權限。';form.querySelector('button').disabled=false}
    };
    out.lastElementChild.replaceWith(form);form.querySelector('input').focus()
   })
  }catch{if(id===seq)out.textContent='無法查詢，請確認登入狀態與權限。'}
 }
 $('select').onchange=e=>{const k=e.target.value;$('input').value='';$('input').inputMode=k==='spot'?'numeric':'text';$('input').placeholder={spot:'例如 025',house:'例如 225-8F',plate:'例如 ABC-1234'}[k]};
 $('form').onsubmit=e=>{e.preventDefault();const k=$('select').value,v=$('input').value.trim().toUpperCase();if(v)find(k,k==='spot'?v.replace(/^0+/,''):v)};
 tabs[0].onclick=()=>draw(true);tabs[1].onclick=()=>draw(false);
 try{
  spots=await api('map');if(!spots)throw Error();
  $('.legend').textContent='● 已配發　○ 空位　灰色 不開放　藍色 已選取';draw(false);
  try{plan=validatePlan(await fetchPrivateAsset(config,token,'parking-layout.json'));draw(true)}catch{$('.legend').append('　平面圖暫不可用')}
 }catch{$('.legend').textContent='無法載入當期車位，請確認登入狀態。'}
}
