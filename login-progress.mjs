// Visible immediately, before the first network request. No artificial delay.
export function beginLoginProgress(form,markup) {
  const controls=[...form.elements], disabled=controls.map(el=>el.disabled);
  controls.forEach(el=>{el.disabled=true;});
  form.setAttribute('aria-busy','true');
  const panel=document.createElement('div');
  panel.className='login-progress-overlay';
  panel.innerHTML=markup;
  document.body.append(panel);
  const app=document.getElementById('app'), previousInert=app?.inert;
  if(app)app.inert=true;
  return ()=>{
    if(!panel.isConnected)return;
    panel.remove();
    controls.forEach((el,i)=>{el.disabled=disabled[i];});
    form.removeAttribute('aria-busy');
    if(app)app.inert=previousInert;
  };
}
