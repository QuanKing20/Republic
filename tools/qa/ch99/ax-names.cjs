"use strict";
// Chromium computed names, not an approximation of the accessible name algorithm.
// Preserve the atlas geometric visibility criteria and scope. No DOM mutation.
const CONTROL_SELECTOR='main.view :is(button,a[href],[role="button"],input,select,textarea)';
async function measure(page,cdp){
 const start=performance.now();
 const candidates=await page.evaluate(selector=>{
  const bar=document.querySelector('.cmd')?.getBoundingClientRect().top??innerHeight;
  const visible=e=>{if(!e.getClientRects().length)return false;const s=getComputedStyle(e),r=e.getBoundingClientRect();return s.display!=='none'&&s.visibility==='visible'&&r.bottom>0&&r.top<bar&&r.right>0&&r.left<innerWidth};
  const closedDetails=e=>{for(let a=e.parentElement;a;a=a.parentElement)if(a.tagName==='DETAILS'&&!a.open){const summary=[...a.children].find(c=>c.tagName==='SUMMARY');if(!summary?.contains(e))return true}return false};
  return [...document.querySelectorAll(selector)].map((e,i)=>({i,tag:e.tagName,visible:visible(e),closedDetails:closedDetails(e),cls:e.className?.toString(),html:e.outerHTML.slice(0,180),legacy:!!(e.getAttribute('aria-label')||e.getAttribute('aria-labelledby')||e.innerText||e.getAttribute('title')||e.getAttribute('placeholder')||e.labels?.[0]?.innerText)?.trim()}))
 },CONTROL_SELECTOR);
 const {root}=await cdp.send('DOM.getDocument',{depth:-1,pierce:false});
 const {nodeIds}=await cdp.send('DOM.querySelectorAll',{nodeId:root.nodeId,selector:CONTROL_SELECTOR});
 if(nodeIds.length!==candidates.length)throw Error('AX candidate inventory drift');
 const backend=new Map();
 function walk(n){backend.set(n.nodeId,n);for(const c of n.children||[])walk(c)}
 walk(root);
 const {nodes}=await cdp.send('Accessibility.getFullAXTree');
 const byBackend=new Map();
 for(const n of nodes){if(n.backendDOMNodeId==null)continue;const list=byBackend.get(n.backendDOMNodeId)||[];list.push(n);byBackend.set(n.backendDOMNodeId,list)}
 const findings=[],records=[],legacyFalsePositive=[],legacyFalseNegative=[];
 let named=0,unnamed=0,missing=0,ignored=0,partialQueries=0;
 for(const d of candidates.filter(x=>x.visible&&!x.closedDetails)){
  const node=backend.get(nodeIds[d.i]);if(!node||node.nodeName!==d.tag)throw Error('AX DOM candidate mapping drift');
  let ax=byBackend.get(node.backendNodeId)||[], source='full';
  if(!ax.length){partialQueries++;source='partial';const partial=await cdp.send('Accessibility.getPartialAXTree',{backendNodeId:node.backendNodeId,fetchRelatives:false});ax=partial.nodes.filter(x=>x.backendDOMNodeId===node.backendNodeId)}
  const exposed=ax.filter(x=>!x.ignored);
  if(exposed.length>1)throw Error('ambiguous exposed AX nodes');
  let status,name='',role='';
  if(exposed.length){const x=exposed[0];if(x.name!==undefined&&typeof x.name.value!=='string')throw Error('invalid AX name type');name=x.name?.value||'';role=x.role?.value||'';status=name.trim()?'named':'unnamed'}
  else status=ax.length?'ignored':'missing';
  if(status==='named')named++; else if(status==='unnamed')unnamed++;else if(status==='ignored')ignored++;else missing++;
  const record={index:d.i,tag:d.tag,cls:d.cls,html:d.html,status,role,source,name:name.slice(0,160),legacyNamed:d.legacy};records.push(record);
  if(status!=='named')findings.push(record);
  if(status==='named'&&!d.legacy)legacyFalsePositive.push(record);
  if(status==='unnamed'&&d.legacy)legacyFalseNegative.push(record);
 }
 return {method:'chromium-ax-tree-v3',candidateCount:candidates.length,geometricVisible:candidates.filter(x=>x.visible).length,excludedClosedDetails:candidates.filter(x=>x.visible&&x.closedDetails).length,geometricLegacyUnnamed:candidates.filter(x=>x.visible&&!x.legacy).length,partialQueries,visible:records.length,named,unnamed,ignored,missing,legacyUnnamed:records.filter(x=>!x.legacyNamed).length,legacyFalsePositive:legacyFalsePositive.length,legacyFalseNegative:legacyFalseNegative.length,records,findings,elapsedMs:Math.round((performance.now()-start)*100)/100};
}
module.exports={measure,CONTROL_SELECTOR};
