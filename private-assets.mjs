// Private bytes stay in memory; never put bearer tokens or signed URLs in links.
export async function fetchPrivateAsset(config, token, name) {
  if(!token)throw Error('請登入後查看社區內部資料。');
  if(!['parking-layout.json','parking-plan.jpg','original-parking-rules.pdf','roster-template.jpg'].includes(name))throw Error('不支援的檔案');
  const response=await fetch(config.url+'/storage/v1/object/authenticated/community-private/'+name,{
    headers:{apikey:config.key,Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(15000)
  });
  if(!response.ok)throw Error('無法讀取內部資料，請確認登入及使用權限。');
  return name.endsWith('.json')?response.json():response.blob();
}
export function validatePlan(data) {
  if(data?.version!==1||typeof data.svg!=='string'||data.svg.length>100000)throw Error('平面圖資料格式錯誤');
  const points={},bays={};
  for(let n=1;n<=62;n++){
    const point=data.points?.[n],bay=data.bays?.[n];
    if(!Array.isArray(point)||point.length!==2||!point.every(v=>Number.isFinite(v)&&Math.abs(v)<=2000)||!bay||!['x','y','w','h','angle'].every(k=>Number.isFinite(bay[k])&&Math.abs(bay[k])<=2000))throw Error('車位座標格式錯誤');
    points[n]=[...point];bays[n]=Object.fromEntries(['x','y','w','h','angle'].map(k=>[k,bay[k]]));
  }
  const doc=new DOMParser().parseFromString(data.svg.includes('xmlns=')?data.svg:data.svg.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '),'image/svg+xml');
  if(doc.querySelector('parsererror')||doc.documentElement.localName!=='svg')throw Error('平面圖格式錯誤');
  const walker=doc.createTreeWalker(doc,0xFFFFFFFF);
  while(walker.nextNode()){
    if(![1,3].includes(walker.currentNode.nodeType))throw Error('平面圖包含不支援的節點');
  }
  const tags=new Set(['svg','g','path','rect','defs','pattern','text','polygon']);
  const attributes=new Set(['class','viewBox','role','aria-label','id','width','height','patternUnits','d','stroke','stroke-width','x','y','transform','points']);
  for(const node of [doc.documentElement,...doc.documentElement.querySelectorAll('*')]){
    if(!tags.has(node.localName)||node.namespaceURI!=='http://www.w3.org/2000/svg')throw Error('平面圖包含不支援的元素');
    for(const attr of [...node.attributes]){
      if(attr.name==='xmlns'&&attr.value==='http://www.w3.org/2000/svg')continue;
      if(!attributes.has(attr.name)||/url\s*\(|javascript:|data:/i.test(attr.value))throw Error('平面圖包含不支援的屬性');
    }
  }
  return {version:1,points,bays,svg:new XMLSerializer().serializeToString(doc.documentElement)};
}
