// Revoke the current refresh session; access JWT expiry is enforced by Auth.
export async function revokeSession(config, session, fetcher = fetch) {
 if (!session?.access_token) return;
 const response = await fetcher(config.url + '/auth/v1/logout?scope=local', {
  method: 'POST', headers: {apikey: config.key, Authorization: 'Bearer ' + session.access_token},
  signal: AbortSignal.timeout(15000), keepalive: true
 });
 if (!response.ok) throw new Error('尚未完成安全登出，請確認網路後再按一次登出。');
}
