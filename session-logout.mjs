// Revoke the refresh session; an expired access token alone is not proof of revocation.
export async function revokeSession(config, session, fetcher = fetch) {
 if (!session?.access_token) return;
 const logout=token=>fetcher(config.url+'/auth/v1/logout?scope=local',{
  method:'POST',headers:{apikey:config.key,Authorization:'Bearer '+token},
  signal:AbortSignal.timeout(15000),keepalive:true
 });
 let response=await logout(session.access_token);
 if(response.status===401&&session.refresh_token){
  const refreshed=await fetcher(config.url+'/auth/v1/token?grant_type=refresh_token',{
   method:'POST',headers:{apikey:config.key,'Content-Type':'application/json'},
   body:JSON.stringify({refresh_token:session.refresh_token}),signal:AbortSignal.timeout(15000)
  });
  const data=await refreshed.json();
  if(!refreshed.ok){
   if([400,401].includes(refreshed.status)&&['refresh_token_not_found','refresh_token_already_used','invalid_grant'].includes(data.error_code||data.code||data.error))return;
   throw Error('尚未完成安全登出，請確認網路後再按一次登出。');
  }
  if(!data.access_token||!data.refresh_token)throw Error('無法確認登入狀態，請重試登出。');
  Object.assign(session,data,{expires_at:Date.now()/1000+data.expires_in});
  response=await logout(session.access_token);
 }
 if(!response.ok){
  if(response.status===401&&!session.refresh_token)return;
  throw Error('尚未完成安全登出，請確認網路後再按一次登出。');
 }
}
