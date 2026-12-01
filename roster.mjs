const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function registrationMatrix(state){
 const households=state.households||[],valid=new Set(households.map(h=>h.id)),registered=new Map(state.registrations.map(r=>[r.household,r.quantity]));
 const buildings=[...new Set(households.map(h=>h.id.replace(/-\d+F$/,'')))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
 const floors=households.map(h=>Number(h.id.match(/-(\d+)F$/)?.[1]||0));
 const maxFloor=Math.max(0,...floors);
 return {buildings,rows:Array.from({length:maxFloor},(_,i)=>{const floor=maxFloor-i;return {floor,cells:buildings.map(building=>{const household=`${building}-${floor}F`;return {household,exists:valid.has(household),quantity:registered.get(household)||0};})};})};
}
const taipeiTime = new Intl.DateTimeFormat('zh-TW', {
 timeZone:'Asia/Taipei', year:'numeric',month:'2-digit',day:'2-digit',
 hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'
});
function registrationTime(record){
 if(record.sample) return '';
 if(!record.registered_at) return '無登記時間紀錄';
 return '<span class="registration-status-line">登記成功</span><time class="registration-date-line">'+esc(taipeiTime.format(new Date(record.registered_at)))+'</time>';
}
export function renderRegistrationBoard(state,{admin=false}={}){
 const records=new Map(state.registrations.map(r=>[r.household,r]));
 const {buildings,rows}=registrationMatrix(state),count=state.registrations.length,total=state.registrations.reduce((n,r)=>n+r.quantity,0);
 return `<style>.registration-matrix .registration-time{display:block;text-align:center;margin-top:6px;line-height:1.5}.registration-status-line{display:block;font-size:13px;font-weight:500}.registration-date-line{display:block;font-size:12px;color:#526b70;font-variant-numeric:tabular-nums;white-space:nowrap;margin-top:2px}.registration-matrix td.registered{padding-top:10px;padding-bottom:10px}</style><section class="registration-board"><div class="registration-topline"><h2>住戶登記一覽</h2><div class="registration-summary"><div><b>${count}</b><span>戶已登記</span></div><div><b>${total}</b><span>個抽籤名額</span></div><div><b>59</b><span>格開放車位</span></div></div><div class="registration-key"><span><i class="registered"></i>已登記</span><span><i></i>未登記</span><span><i class="absent"></i>無此戶別</span></div></div><div class="registration-matrix-scroll" tabindex="0" aria-label="門牌與樓層登記一覽，可橫向捲動"><table class="registration-matrix"><caption class="sr-only">住戶登記名單：門牌為欄、樓層為列，每格顯示申請名額</caption><thead><tr><th scope="col">樓層</th>${buildings.map(b=>`<th scope="col">${esc(b)} 號</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr><th scope="row">${row.floor}F</th>${row.cells.map(c=>`<td class="${!c.exists?'absent':c.quantity?(admin&&c.quantity===2?'registered double':'registered'):'unregistered'}" ${c.exists?`data-household="${esc(c.household)}"`:''} aria-label="${esc(c.household)} ${!c.exists?'無此戶別':c.quantity?'已登記 '+c.quantity+' 個名額':'未登記'}">${!c.exists?'<span aria-hidden="true">—</span>':c.quantity?`<b>${c.quantity}</b><span> 個名額</span> ${admin&&!records.get(c.household)?.sample?'<small class="registration-time">'+registrationTime(records.get(c.household))+'</small>':''}`:'<span>未登記</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="registration-board-note">每個登記名額各有一個抽籤順位。</p></section>`;
}
