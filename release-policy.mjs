// Temporary production rollout policy. This is a UI gate, not database authorization.
// Enable modules only after database migration and permission verification.
const titles = Object.freeze({finance:'社區財務', vendors:'廠商與合約', renewals:'合約到期追蹤', rules:'規約查詢', accounts:'帳號與權限'});
export function preparationTitle(hash){return titles[new URLSearchParams(hash.split('?')[1]||'').get('view')] || '社區服務';}
export function isPreparationRoute(hash){return Object.hasOwn(titles,new URLSearchParams(hash.split('?')[1]||'').get('view'));}
export function allowsRpc(name){return ['snapshot','history'].includes(name);}
