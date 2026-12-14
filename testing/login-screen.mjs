const stylesheet = document.createElement('link');
stylesheet.rel = 'stylesheet';
stylesheet.href = new URL('./login-screen.css',import.meta.url).href;
document.head.append(stylesheet);

export function loginView() {
  return `<div class="access-screen"><div class="layout">
    <div class="art"><strong>NEXT1<span>勝輝社區 · 測試版</span></strong>
      <div><h1>社區管理系統</h1><small>勝輝 NEXT1 公寓大廈管理委員會</small></div>
    </div>
    <div class="panel"><div class="fields">
      <h2></h2><p></p>
      <div class="tabs"><button type="button">帳號登入</button><button type="button">首次啟用</button></div>
      <form id="loginForm">
        <label for="email">帳號</label><input id="email" placeholder="電子郵件或固定帳號" autocomplete="username" autocapitalize="none" required>
        <label for="password">密碼</label><div><input class="password" type="password" id="password" placeholder="請輸入密碼" autocomplete="current-password" required><button type="button">顯示</button></div>
        <button class="submit" type="submit">登入管理後台</button>
        <address>帳號或密碼有問題？請聯絡管理中心。</address>
      </form>
      <form hidden id="reliefActivate">
        <label for="fixedAccount">固定帳號</label><input id="fixedAccount" name="account" placeholder="例如 GUARD01 或 NEXT01" maxlength="7" autocomplete="username" autocapitalize="characters" required>
        <label for="digit0">六位啟用碼</label>
        <div id="digits">${Array.from({length:6},(_,i)=>`<input id="digit${i}" aria-label="啟用碼第 ${i+1} 位" autocomplete="${i?'off':'one-time-code'}" maxlength="6" required>`).join('')}</div>
        <input type="hidden" name="code">
        <label for="newPass">設定新密碼</label><div><input class="password" id="newPass" type="password" name="newPassword" minlength="8" maxlength="64" pattern="(?=.*[A-Za-z])(?=.*[0-9]).{8,64}" placeholder="請設定登入密碼" autocomplete="new-password" required><button type="button">顯示</button></div>
        <div class="checks" style="flex-wrap:wrap;gap:6px 12px"><i>8～64 位</i><i>含英文字母</i><i>含數字</i><i>僅限半形英數、符號或空格</i><i>不含完整帳號</i></div>
        <button class="submit" type="submit">啟用帳號</button><p role="status"></p>
        <address>啟用碼已過期？請聯絡社區經理重新核發。</address>
      </form><p id="status" role="status"></p>
    </div><div class="copyright">© ${new Date().getFullYear()} 勝輝 NEXT1 公寓大廈管理委員會</div></div>
  </div></div>`;
}

export function bindAccess() {
  const root=document.querySelector('.access-screen');
  if (!root) return;
  const login=root.querySelector('#loginForm');
  const form=root.querySelector('#reliefActivate');
  const tabs=[...root.querySelectorAll('.tabs button')];
  const pass=form.elements.newPassword;
  const digits=[...form.querySelectorAll('#digits input')];
  const feedback=root.querySelector('#status');
  function show(active) {
    login.hidden=active;
    form.hidden=!active;
    root.querySelector('h2').textContent=active?'啟用管理帳號':'管理中心登入';
    root.querySelector('.fields > p').textContent=active?'請依通知圖輸入固定帳號與啟用碼。':'請使用電子郵件或已啟用的固定帳號登入。';
    tabs.forEach((tab,i)=>{
      tab.classList.toggle('on',i===Number(active));
      tab.setAttribute('aria-pressed',String(i===Number(active)));
    });
    feedback.textContent='';
    root.querySelectorAll('.password').forEach(input=>{
      input.type='password';
      input.nextElementSibling.textContent='顯示';
    });
  }
  tabs.forEach((tab,i)=>tab.onclick=()=>{
    const active=Boolean(i);
    if(active===!form.hidden)return;
    if(!active){
      digits.forEach(d=>{d.value='';d.setCustomValidity('');});
      form.elements.code.value='';
      pass.value='';
      pass.oninput();
    }else{
      login.querySelector('#password').value='';
    }
    show(active);
  });
  show(new URLSearchParams(location.hash.split('?')[1]).get('activate')==='1');
  for(const input of root.querySelectorAll('.password')) {
    const toggle=input.nextElementSibling;
    toggle.onclick=()=>{
      input.type=input.type==='password'?'text':'password';
      toggle.textContent=input.type==='password'?'顯示':'隱藏';
    };
  }
  function syncActivationCode(){
    const code=digits.map(item=>item.value).join('');
    form.elements.code.value=digits.every(d=>/^[A-Z0-9]$/.test(d.value))?code:'';
  }
  digits.forEach((input,i)=>{
    input.onfocus=()=>input.select();
    input.onkeydown=e=>{
      if(e.key==='Backspace'&&!input.value&&i) digits[i-1].focus();
    };
    function applyCode(raw){
      const value=raw.trim();
      const whole=/^[A-Za-z0-9]{6}$/.test(value);
      const one=/^[A-Za-z0-9]$/.test(value);
      input.setCustomValidity('');
      if(whole) digits.forEach((d,j)=>{d.value=value[j].toUpperCase();d.setCustomValidity('');});
      else input.value=one?value.toUpperCase():'';
      syncActivationCode();
      if(whole||one) (whole?pass:digits[i+1]||pass).focus();
      else if(raw) input.setCustomValidity('請輸入一位英數字，或一次貼上完整六位啟用碼。');
    }
    input.oninput=e=>{if(!e?.isComposing)applyCode(input.value);};
    input.onpaste=e=>{
      if(!e.clipboardData)return;
      e.preventDefault();
      applyCode(e.clipboardData.getData('text'));
    };
  });
  form.elements.account.oninput=pass.oninput=()=>{
    const id=form.elements.account.value.trim().toUpperCase();
    const printable=/^[\x20-\x7e]+$/.test(pass.value);
    const distinct=!!id&&!!pass.value&&!pass.value.toUpperCase().includes(id);
    pass.setCustomValidity(!pass.value?'':!printable?'請使用半形英文、數字、符號或空格。':id&&!distinct?'密碼不可包含完整帳號，英文大小寫視為相同。':'');
    form.querySelector('[role="status"]').textContent=pass.validity.customError?pass.validationMessage:'';
    const checks=[pass.value.length>=8&&pass.value.length<=64,/[a-z]/i.test(pass.value),/[0-9]/.test(pass.value),printable,distinct];
    form.querySelectorAll('i').forEach((el,i)=>el.classList.toggle('ok',checks[i]));
  };
  form.addEventListener('submit',e=>{
    syncActivationCode();
    if(!form.elements.code.value){e.preventDefault();e.stopImmediatePropagation();form.querySelector('[role="status"]').textContent='請確認六位啟用碼。';return;}
    pass.oninput();
    if(!pass.validity.valid){e.preventDefault();e.stopImmediatePropagation();pass.reportValidity();}
  },true);
  form.addEventListener('activated',()=>{
    login.querySelector('#email').value=form.elements.account.value.trim().toUpperCase();
    form.reset();
    form.elements.code.value='';
    pass.oninput();
    show(false);
    feedback.textContent='已完成啟用，請使用新密碼登入。';
    login.querySelector('#password').focus();
  });
}
