// Planning-only validation. Server authorization and constraints remain authoritative.
function localTime(value) {
 if (!/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2})?)?$/.test(value || '')) return NaN;
 const input = value.length === 10 ? value + 'T00:00:00' : value.length === 16 ? value + ':00' : value;
 const time = Date.parse(input + '+08:00');
 if (!Number.isFinite(time)) return NaN;
 // Reject normalization such as February 30.
 return new Date(time + 8*3600000).toISOString().slice(0,19) === input ? time : NaN;
}
export function termEndExclusive(day) {
 const time=localTime(day);
 return Number.isFinite(time) ? new Date(time + 86400000 + 8*3600000).toISOString().slice(0,19) : '';
}
export function assignmentStatus(a,now=Date.now()) {
 const start=Date.parse(a.starts),end=a.ends?Date.parse(a.ends):Infinity;
 if(!Number.isFinite(start)||(a.ends&&!Number.isFinite(end)))return '日期待確認';
 if(now<start)return '尚未開始';
 if(now>=end)return '配發期間已結束';
 return '配發期間內';
}
export function validatePeriod(action,fields,context) {
 if(!['term','assign','close'].includes(action))return '';
 const start=action==='close'?Date.parse(context?.starts):localTime(fields.starts);
 const end=fields.ends?localTime(fields.ends):null;
 if(!Number.isFinite(start)||(end!==null&&!Number.isFinite(end)))return '請輸入有效的日期與時間。';
 if(action==='term')return end!==null&&end<start?'任職結束日不得早於開始日。':'';
 if(end!==null&&end<=start)return '配發結束時間必須晚於開始時間。';
 if(action==='close') {
  if(end===null)return '請填寫配發結束時間。';
  return context?.ends&&end>Date.parse(context.ends)?'結束時間不得晚於原訂配發結束時間。':'';
 }
 if(!context)return '找不到對應任職紀錄，請重新載入。';
 if(start<localTime(context.starts))return '配發開始時間不得早於任職開始日。';
 if(context.ends) {
  const limit=localTime(termEndExclusive(context.ends));
  if(end===null||end>limit||start>=limit)return '配發期間必須在任職期間內。';
 }
 return '';
}
