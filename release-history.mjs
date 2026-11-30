export const APP_VERSION='1.0.0';
export const canViewReleaseHistory=role=>role==='system_admin';
export function releaseShell(){return '<section class="release-page"><a href="#/home">← 管理首頁</a><header><p class="eyebrow">SYSTEM UPDATES</p><h1>版本更新紀錄</h1><p>查看平台版本、更版內容及驗證摘要。</p></header><div data-release-content role="status">正在確認權限與讀取紀錄…</div></section>';}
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
   const card=document.createElement('article');card.className='release-card';
   const meta=document.createElement('div');meta.className='release-meta';
   const version=document.createElement('strong');version.textContent='v'+release.version;
   const badge=document.createElement('span');badge.textContent=release.status==='published'?'正式發布':'測試候選版';
   const date=document.createElement('time');date.textContent=(release.status==='published'?'發布日期：':'建立日期：')+release.date;
   meta.append(version,badge,date);
   const title=document.createElement('h2');title.textContent=release.title;
   const list=document.createElement('ul');for(const change of release.changes){const item=document.createElement('li');item.textContent=change;list.append(item);}
   const verification=document.createElement('p');verification.className='release-verification';verification.textContent='驗證摘要：'+release.verification;
   card.append(meta,title,list,verification);content.append(card);
  }
 }catch(error){if(root.isConnected){content.textContent=error.message||'無法讀取更版紀錄，請稍後再試。';content.setAttribute('role','alert');}}
}

export async function mountReleaseEntry(root,rpc){
 if(await rpc('my_role',{},true)!=='system_admin'||!root.isConnected)return;
 const grid=root.querySelector('.home-grid');if(!grid)return;
 const link=document.createElement('a');link.className='home-module module-entry';link.href=location.pathname+location.search+'#/home?view=releases';
 link.innerHTML='<span class="module-label"><svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 4h16v16H4zM8 8h8M8 12h8M8 16h5"/></svg>版本更新紀錄</span><span aria-hidden="true">→</span>';grid.append(link);
}
