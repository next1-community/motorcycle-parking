const roles = {
  system_admin: '系統管理員', manager: '社區經理',
  security: '社區保全', committee: '社區委員'
};

export async function mountAccounts(root, rpc) {
  const role = await rpc('my_role', {});
  if (!['manager','system_admin'].includes(role) || !root.isConnected) return;
  root.innerHTML = '<h2 class="home-section-heading">系統管理</h2><div class="home-grid"><button type="button" aria-haspopup="dialog" class="home-module module-entry"><span class="module-label"><svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 2 3 6v5c0 5 4 9 9 11 5-2 9-6 9-11V6z"/><path d="m8 12 3 3 5-6"/></svg>帳號與權限</span><span aria-hidden="true">→</span></button></div>';
  const peopleLink=document.createElement('a');peopleLink.href=location.pathname+location.search+'#/home?view=people';peopleLink.className='home-module module-entry';peopleLink.innerHTML='<span class="module-label"><svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5v2"/></svg>人員名冊</span><span aria-hidden="true">→</span>';const loginLink=peopleLink.cloneNode(true);
  loginLink.href=peopleLink.href+'&panel=accounts';
  loginLink.querySelector('.module-label').lastChild.textContent='登入帳號管理';
  root.querySelector('.home-grid').append(peopleLink,loginLink);
  if (role === 'manager') {
    root.querySelector('button').remove();
    return;
  }
  const historyLink=document.createElement('a');historyLink.href=location.pathname+location.search+'#/home?view=releases';historyLink.className='home-module module-entry';historyLink.innerHTML='<span class="module-label"><svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 4h16v16H4zM8 8h8M8 12h8M8 16h5"/></svg>版本更新紀錄</span><span aria-hidden="true">→</span>';root.querySelector('.home-grid').append(historyLink);
  root.querySelector('button').onclick = async () => {
    const dialog = document.createElement('dialog');
    dialog.className='accounts-dialog';
    dialog.setAttribute('aria-label','帳號與權限');
    dialog.style.cssText='width:min(42rem,92vw);max-height:85vh;overflow:auto;padding:clamp(18px,3vw,32px);border:1px solid #bfd5ce;border-radius:18px;color:#173934';
    dialog.innerHTML = '<div class="account-heading"><h2>帳號與權限</h2><button data-close>關閉</button></div><button data-add>新增帳號權限</button><div data-list></div><form hidden><p data-note></p><label class="field">電子郵件<input type="email" required></label><label class="field">角色<select></select></label><label class="account-enabled"><input type="checkbox">啟用帳號</label><div class="account-actions"><button class="primary">儲存</button></div></form><p role="status"></p>';
    document.body.append(dialog);
    dialog.onclose = () => dialog.remove();
    dialog.querySelector('[data-close]').onclick = () => dialog.close();
    const form = dialog.querySelector('form');
    const email = form.querySelector('[type=email]');
    const enabled = form.querySelector('[type=checkbox]');
    const role = form.querySelector('select');
    const status = dialog.querySelector('[role=status]');
    for (const [key,label] of Object.entries(roles)) role.add(new Option(label,key));
    function edit(account) {
      form.hidden = false;
      email.readOnly = Boolean(account);
      form.querySelector('[data-note]').textContent=account?'編輯角色與啟用狀態':'請先在 Supabase 建立登入帳號並設定密碼，再於此輸入相同信箱、指派角色。';
      email.value = account?.email || '';
      role.value = account?.role || 'security';
      enabled.checked = account?.enabled ?? true;
      status.textContent = '';
      (account ? role : email).focus();
    }
    async function refresh() {
      const accounts = await rpc('accounts',{});
      const list = dialog.querySelector('[data-list]');
      list.replaceChildren();
      for (const account of accounts) {
        const row = document.createElement('p');
        const editButton = document.createElement('button');
        editButton.type = 'button';
        editButton.textContent = '編輯';
        editButton.onclick = () => edit(account);
        row.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid #d6e4df;padding:12px 0;overflow-wrap:anywhere';
        const details = document.createElement('span');
        const meta = document.createElement('small');
        meta.textContent = (roles[account.role] || '未知角色（請重新選擇）') + ' · ' + (account.enabled?'啟用':'停用');
        details.append(account.email, meta);
        row.append(details, editButton);
        list.append(row);
      }
    }
    dialog.querySelector('[data-add]').onclick = () => edit(null);
    form.onsubmit = async event => {
      event.preventDefault();
      const save = form.querySelector('button');
      save.disabled = true;
      try {
        if(!Object.hasOwn(roles,role.value))throw Error('請選擇有效角色');
        await rpc('save_account',{p_email:email.value.trim(),p_role:role.value,p_enabled:enabled.checked,p_create:!email.readOnly});
        form.hidden = true;
        await refresh();
        status.textContent = '已儲存';
      } catch (error) { status.textContent = error.message; }
      finally { save.disabled = false; }
    };
    dialog.showModal();
    try { await refresh(); } catch (error) { status.textContent = error.message; }
  };
}
