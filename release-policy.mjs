// Temporary production rollout policy. This is a UI gate, not database authorization.
// Enable modules only after database migration and permission verification.
const titles = Object.freeze({finance:'社區財務', accounts:'帳號與權限'});
export function preparationTitle(hash){return titles[new URLSearchParams(hash.split('?')[1]||'').get('view')] || '社區服務';}
export function isPreparationRoute(hash){return Object.hasOwn(titles,new URLSearchParams(hash.split('?')[1]||'').get('view'));}
export function allowsRpc(name){return ['people_read','people_bindings','people_bind','people_change','guard_lookup','confirm_spot','tenancy_read','tenancy_change','snapshot','history','registration_info','application_intake','application_submit','application_get','application_list','application_review','application_assist','release_history'].includes(name);}

