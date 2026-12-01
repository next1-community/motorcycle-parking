// Visible immediately, before the first network request. No artificial delay.
export function beginLoginProgress(form) {
  const controls=[...form.elements], disabled=controls.map(el=>el.disabled);
  controls.forEach(el=>{el.disabled=true;});
  form.setAttribute('aria-busy','true');
  const panel=document.createElement('div');
  panel.className='login-progress-overlay';
  panel.innerHTML=`<style>
    .login-progress-overlay{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;padding:24px;background:rgba(14,40,46,.42);backdrop-filter:blur(5px)}
    .login-progress-panel{width:min(100%,380px);box-sizing:border-box;padding:36px 28px;border:1px solid #d8e7e3;border-radius:24px;background:#fff;box-shadow:0 24px 70px #123b4430;text-align:center;color:#173f44}
    .login-progress-panel h2{margin:20px 0 10px;font:700 24px/1.4 system-ui,sans-serif}
    .login-progress-panel p{margin:0;font:400 16px/1.8 system-ui,sans-serif;color:#52696b}
    .login-progress-panel small{display:block;margin-top:18px;font:400 13px/1.6 system-ui,sans-serif;color:#64777a}
    .login-progress-ring{display:block;width:42px;height:42px;margin:auto;border:4px solid #dfefeb;border-top-color:#126b60;border-radius:50%;animation:login-progress-turn .9s linear infinite}
    @keyframes login-progress-turn{to{transform:rotate(360deg)}}
    @media(prefers-reduced-motion:reduce){.login-progress-ring{animation:none;border-top-color:#126b60;border-right-color:#126b60}}
  </style><section class="login-progress-panel" role="status" aria-live="polite" aria-atomic="true"><span class="login-progress-ring" aria-hidden="true"></span><h2>正在登入，請稍候</h2><p>正在確認帳號並載入管理首頁</p><small>網路較慢時可能需要幾秒鐘，請勿重複送出。</small></section>`;
  document.body.append(panel);
  const app=document.getElementById('app'), previousInert=app?.inert;
  if(app)app.inert=true;
  return ()=>{
    panel.remove();
    controls.forEach((el,i)=>{el.disabled=disabled[i];});
    form.removeAttribute('aria-busy');
    if(app)app.inert=previousInert;
  };
}
