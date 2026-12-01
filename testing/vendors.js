export async function showVendors(root, reminders, config, getToken) {
 root.textContent='正在讀取合約資料…';
 const hash=location.hash;
 const active=()=>root.isConnected&&location.hash===hash;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 async function read(name,json=false){
  if(!/^(catalog\.json|[a-z-]+\.pdf)$/.test(name))throw Error('檔案名稱無效');
  const token=await getToken();if(!token)throw Error('請登入後查看合約');
  const r=await fetch(config.url+'/storage/v1/object/authenticated/community-contracts/'+name,{headers:{apikey:config.key,Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(json?30000:90000)});
  if(!r.ok)throw Error('無法讀取合約，請確認登入狀態及使用權限。');
  return json?r.json():r.blob();
 }
 let data;try{data=await read('catalog.json',true);}catch(e){if(active())root.textContent=e.message;return;}
 if(!active())return;
 if(data.version!==1||!Array.isArray(data.records)){root.textContent='合約資料格式錯誤';return;}
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
 const part=k=>parts.find(p=>p.type===k).value;
 const today=part('year')+'-'+part('month')+'-'+part('day');
 const records=data.records.map(r=>({...r,price:typeof r.amount==='number'?r.amount.toLocaleString('zh-TW')+' 元／'+r.unit:'待核對',effective:r.start||'待核對',expiry:r.end||'待核對',days:Number.isFinite(Date.parse(r.end))?Math.round((Date.parse(r.end)-Date.parse(today))/86400000):null}));
  const home = location.pathname + location.search;
  root.innerHTML = `<style>
    #vendors h1{color:#123860} #vendors nav{margin:1rem 0 1.5rem}
    #vendors nav a{color:#174578;background:#e8f2ff;border:1px solid #97bce5}
    #vendors nav a[aria-current]{background:#185da7;color:white;border-color:#185da7}
    #vendors .contract-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:16px}
    #vendors .contract-card{background:white;border:1px solid #cbdad9;border-radius:16px;padding:clamp(16px,2vw,26px);color:#173d42}
    #vendors .contract-head{display:flex;align-items:start;justify-content:space-between;gap:12px}
    #vendors .contract-card h3{font-size:1.25rem;margin:.25rem 0 1rem}
    #vendors .contract-card small,#vendors dt{color:#49676a}
    #vendors dl{display:flex;flex-wrap:wrap;gap:12px 28px;border-top:1px solid #deebe9;padding-top:14px;margin:0}
    #vendors dd{margin:3px 0 0;font-weight:650} #vendors dl div:last-child{flex-basis:100%}
    body:has(#vendors) .property-footer{min-height:0;height:auto;padding-block:6px;margin-block-start:20px}
    body:has(#vendors) .property-footer button{min-height:32px;padding:4px 10px}
    #vendors .expiry{display:inline-block;padding:.15rem .65rem;border-radius:1rem;background:#e2f3ec;color:#075f49;white-space:nowrap}
    #vendors .soon{background:#ffe5bd;color:#874000} #vendors .unknown{background:#eeeaf9;color:#584882}
    
    #vendors dialog.contract-reader{box-sizing:border-box;width:calc(100vw - 48px);max-width:1100px;height:90vh;height:90dvh;max-height:calc(100dvh - 32px);margin:auto;padding:0;border:1px solid #cbdad9;border-radius:18px;overflow:hidden;background:#fff}
    #vendors dialog.contract-reader[open]{display:flex;flex-direction:column}
    #vendors .contract-reader-bar{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:16px 20px;border-bottom:1px solid #dce6e4;flex-shrink:0}
    #vendors .contract-reader-close{width:auto;min-height:44px;margin:0;padding:10px 18px;flex-shrink:0;background:#17635d;color:#fff;border:1px solid #17635d;border-radius:10px;font-size:1rem;line-height:1.4}
    #vendors .contract-reader-close:focus-visible{outline:3px solid #69a8ff;outline-offset:2px}
    #vendors .contract-reader iframe{display:block;width:100%;flex:1;min-height:0;border:0}
    @media(max-width:600px){#vendors dialog.contract-reader{width:calc(100vw - 16px);height:94dvh;max-height:calc(100dvh - 16px);border-radius:12px}#vendors .contract-reader-bar{padding:12px;gap:8px}#vendors .contract-reader-bar strong{font-size:.9rem}#vendors .contract-reader-close{padding:8px 12px}}
    </style><a href="${home}#/home">管理首頁</a> ／ 社區營運<div class="community-cover"><h1>廠商與合約</h1><p>掌握合約期限與服務費用，提前安排續約。</p><a class="cover-action" href="${home}#/home?view=renewals">查看近期到期 →</a></div>
    <p>依已簽約掃描檔整理 · 金額依各合約計費週期呈現</p>
    <nav class="toolbar"><a class="button" href="${home}#/home?view=vendors">簽約廠商</a>
    <a class="button" href="${home}#/home?view=renewals">合約到期追蹤</a></nav>
    <section class="panel"><h2>${reminders?'合約到期追蹤':'簽約廠商'}</h2>
    <label>${reminders?'到期範圍<select><option value="30">30 天內</option><option value="60">60 天內</option><option value="expired">已到期</option><option value="pending">日期待核對</option></select>':'搜尋廠商或服務<input type="search" placeholder="例如：機電">'}</label>
    <p role="status"></p><div class="contract-grid"></div></section>`;
  root.querySelectorAll('nav a')[reminders?1:0].setAttribute('aria-current','page');
  function render(){
    const value=root.querySelector('input,select').value.trim();
    const rows=records.filter(r=>reminders
      ? value==='pending' ? r.days===null : value==='expired' ? r.days!==null&&r.days<0 : r.days!==null && r.days>=0 && r.days<=Number(value)
      : (r.vendor+r.service).includes(value));
    if(reminders)rows.sort((a,b)=>a.days-b.days);
    root.querySelector('[role=status]').textContent=rows.length?'共 '+rows.length+' 筆合約':'沒有符合條件的合約';
    root.querySelector('.contract-grid').innerHTML=rows.map(r=>`<article class="contract-card"><div class="contract-head"><div><small>${esc(r.service)}</small><h3>${esc(r.vendor)}</h3></div><span class="expiry ${r.days===null?'unknown':r.days<=30?'soon':''}">${r.days===null?'到期日待核對':r.days<0?'已到期 '+Math.abs(r.days)+' 天':r.days===0?'今日到期':'距到期 '+r.days+' 天'}</span></div><dl><div><dt>合約金額</dt><dd>${esc(r.price)}</dd></div><div><dt>年限</dt><dd>${esc(r.term)}</dd></div><div><dt>合約期間</dt><dd>${esc(r.effective)} 至 ${esc(r.expiry)}</dd></div></dl><p>${esc(r.tax)}</p><p>${esc(r.note)}</p><button type="button" class="primary" data-contract="${esc(r.id)}">查看合約 PDF</button></article>`).join('');
  }
  root.querySelector('input,select').oninput=render;
  root.querySelector('.contract-grid').onclick=async event=>{
 const button=event.target.closest('button[data-contract]');if(!button)return;
 const record=records.find(r=>r.id===button.dataset.contract);if(!record)return;
 button.disabled=true;button.textContent='讀取中…';
 try{
  const blob=await read(record.pdf);if(!active())return;
  const url=URL.createObjectURL(new Blob([blob],{type:'application/pdf'}));
  const dialog=document.createElement('dialog');
  dialog.className='contract-reader';dialog.setAttribute('aria-label','合約閱讀');
  dialog.innerHTML='<div class="contract-reader-bar"><strong>合約原始掃描檔</strong><button type="button" class="contract-reader-close">關閉合約 ×</button></div><iframe title="合約原始掃描檔"></iframe>';
  dialog.querySelector('iframe').src=url;
  const close=()=>{dialog.close();dialog.remove();URL.revokeObjectURL(url);window.removeEventListener('hashchange',close);};
  dialog.querySelector('button').onclick=close;dialog.oncancel=e=>{e.preventDefault();close();};
  window.addEventListener('hashchange',close,{once:true});root.append(dialog);dialog.showModal();
 }catch(e){if(active())root.querySelector('[role=status]').textContent=['TimeoutError','AbortError'].includes(e.name)?'合約讀取逾時，請確認網路後再次點選「查看合約 PDF」。':e.message;}
 finally{button.disabled=false;button.textContent='查看合約 PDF';}
 };
 render();
}

