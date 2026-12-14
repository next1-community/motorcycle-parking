export async function mountReleaseEntry(root,rpc){
 if(await rpc('my_role',{},true)!=='system_admin'||!root.isConnected)return;
 const grid=root.querySelector('.home-grid');if(!grid)return;
 const link=document.createElement('a');link.className='home-module module-entry';link.href=location.pathname+location.search+'#/home?view=releases';
 link.innerHTML='<span class="module-label"><svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 4h16v16H4zM8 8h8M8 12h8M8 16h5"/></svg>版本更新紀錄</span><span aria-hidden="true">→</span>';grid.append(link);
}

export const APP_VERSION='1.2.0';
export const canViewReleaseHistory=role=>role==='system_admin';
const categories={
 new:{label:'新增功能',path:'M12 8v8M8 12h8',circle:true},
 improved:{label:'體驗改善',path:'m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z'},
 fixed:{label:'問題修正',path:'M14 6a5 5 0 0 0-6 6L3 17a3 3 0 0 0 4 4l5-5a5 5 0 0 0 6-6l-3 3-4-4Z'},
 security:{label:'安全更新',path:'m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6Zm-4 9 3 3 5-6'},
 other:{label:'更新內容',path:'M5 7h14M5 12h14M5 17h14'}
};
export function changeCategory(change){
 if(change && typeof change==='object' && categories[change.category])return change.category;
 const text=typeof change==='string'?change:change?.text||'';
 if(/權限|驗證|安全|登入|角色|回傳|核對資訊|高權限/.test(text))return 'security';
 if(/修正|修復|跑版|錯誤/.test(text))return 'fixed';
 if(/新增|可協助|首次/.test(text))return 'new';
 if(/改善|優化|間距|手機|載入|體驗/.test(text))return 'improved';
 return 'other';
}
function element(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;}
function label(type){
 const data=categories[type],badge=element('span','release-label release-label--'+type);
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 for(const [key,value] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))svg.setAttribute(key,value);
 if(data.circle){const circle=document.createElementNS(svg.namespaceURI,'circle');circle.setAttribute('cx','12');circle.setAttribute('cy','12');circle.setAttribute('r','9');svg.append(circle);}
 const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',data.path);svg.append(path);
 badge.append(svg,document.createTextNode(data.label));return badge;
}
export function releaseShell(){return '<section class="release-page"><a href="#/home">← 管理首頁</a><header><p class="eyebrow">SYSTEM UPDATES</p><h1>版本更新紀錄</h1></header><div data-release-content role="status">正在確認權限與讀取紀錄…</div></section>';}
export async function mountReleaseHistory(root,rpc){
 const back=root.querySelector('a');if(back)back.href=location.pathname+location.search+'#/home';
 const content=root.querySelector('[data-release-content]');
 try{
  if(!canViewReleaseHistory(await rpc('my_role',{},true)))throw Error('此功能僅供系統管理員使用。');
  const releases=await rpc('release_history',{},true);
  if(!root.isConnected)return;
  content.replaceChildren();content.removeAttribute('role');
  if(!releases.length){content.textContent='尚無版本更新紀錄。';return;}
  for(const release of releases){
   const card=element('article','release-card'),meta=element('div','release-meta');
   meta.append(element('strong','release-version','v'+release.version),element('span','release-status',release.status==='published'?'正式發布':'測試候選版'),element('time','',release.date));
   const title=element('h2','',release.title),list=element('ul','release-changes');
   for(const change of release.changes){
    const item=element('li','release-change');
    const text=(typeof change==='string'?change:change?.text||'').replace(/^\d{4}[\/-]\d{1,2}[\/-]\d{1,2}\s+/,'');
    const body=element('div','release-change-body');
    if(release.version==='1.2.0' && text.includes('：')){const split=text.indexOf('：');body.append(element('strong','',text.slice(0,split)),element('p','',text.slice(split+1)));}else if(text.startsWith('資料庫權限補強：')){
     body.append(element('strong','','資料庫權限補強'));
     for(const line of text.slice('資料庫權限補強：'.length).split('；'))body.append(element('p','',line));
    }else body.append(element('p','',text));
    item.append(label(changeCategory(change)),body);list.append(item);
   }
   card.append(meta,title,list);content.append(card);
  }
 }catch(error){if(root.isConnected){content.textContent=error.message||'無法讀取更版紀錄，請稍後再試。';content.setAttribute('role','alert');}}
}

