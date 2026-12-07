const url = 'https://next1-community-testing.pages.dev/testing/#/home?activate=1';
const font = 'system-ui, sans-serif';

function drawNotice(canvas, qr, title, account, code, expiry) {
  canvas.width = 900;
  canvas.height = 830;
  const ctx = canvas.getContext('2d');
  function box(x,y,w,h,color) {
    ctx.fillStyle=color;
    ctx.fillRect(x,y,w,h);
  }
  function line(value,x,y,size=30,weight=500,color='#173c37') {
    ctx.font=weight+' '+size+'px '+font;
    ctx.fillStyle=color;
    ctx.fillText(value,x,y);
  }
  box(0,0,900,830,'white');
  box(0,0,900,82,'#105f53');
  line('勝輝 NEXT1 社區',40,54,36,700,'white');
  line('帳號啟用通知',40,151,46,700);
  line('測試用',355,148,26,600);
  line('請使用以下資料啟用帳號並設定密碼。',40,206);
  box(38,238,824,220,'#ebf5f1');
  box(278,383,210,57,'#fff2bf');
  for (const [index,[label,value]] of [['配發職務',title],['帳號',account],['啟用碼',code]].entries()) {
    const y=295+index*64;
    line(label,66,y,34);
    line(value,290,y,34,650);
  }
  line('有效期限　'+expiry+'（臺灣時間）',40,520);
  box(40,551,820,2,'#c8dad5');
  if(qr) ctx.drawImage(qr,32,577,168,168);
  const left=qr?215:40;
  line('啟用網址',left,609,30,650);
  line('next1-community-testing.pages.dev',left,656);
  line('/testing/#/home?activate=1',left,695);
  line('開啟連結 → 輸入帳號與啟用碼 → 設定密碼',left,747,27);
  line('僅供本人使用，請勿轉傳。',40,800,25);
}

export function showActivationNotice(root,title,account,code,expiry) {
  const dialog=document.createElement('dialog');
  dialog.style.cssText='width:min(34rem,94vw);box-sizing:border-box;max-height:94dvh;overflow:auto;border:1px solid #bfd1cb;border-radius:18px;padding:16px;color:#173c37';
  dialog.setAttribute('aria-label','核發成功');
  dialog.innerHTML='<header style="display:flex;align-items:center;justify-content:space-between"><h2>核發成功</h2><button type="button" aria-label="關閉">關閉</button></header><canvas style="width:100%;height:auto;border:1px solid #d4e1dd;box-sizing:border-box"></canvas><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="primary" type="button">下載通知圖</button><button type="button">複製 LINE 說明與連結</button></div><p role="status"></p>';
  const canvas=dialog.querySelector('canvas');
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',[title,account,'啟用碼',code,'有效期限',expiry,'臺灣時間'].join(' '));
  const [close,download,copy]=dialog.querySelectorAll('button');
  root.append(dialog);
  close.onclick=()=>dialog.close();
  dialog.onclose=()=>dialog.remove();
  drawNotice(canvas,null,title,account,code,expiry);
  const qr=new Image();
  qr.onload=()=>drawNotice(canvas,qr,title,account,code,expiry);
  qr.src=new URL('./activation-url.png',import.meta.url).href;
  download.onclick=()=>{
    const link=document.createElement('a');
    link.href=canvas.toDataURL('image/png');
    link.download='NEXT1-帳號啟用通知-'+account+'.png';
    link.click();
  };
  const message='請開啟以下連結，輸入通知圖上的固定帳號與六位啟用碼，再設定自己的密碼。請於 '+expiry+'（臺灣時間）前完成。\n'+url;
  copy.onclick=async()=>{
    const status=dialog.querySelector('[role=status]');
    try {await navigator.clipboard.writeText(message);status.textContent='已複製，可貼到 LINE 私訊。';}
    catch {status.textContent='請手動複製：'+message;}
  };
  dialog.showModal();
}
