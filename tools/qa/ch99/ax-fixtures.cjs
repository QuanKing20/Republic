"use strict";
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict'),{measure}=require('./ax-names.cjs');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||'/tmp/chromium',args:['--no-sandbox']});const p=await b.newPage({viewport:{width:1280,height:720}});const cdp=await p.context().newCDPSession(p);
await p.setContent(`<main class="view">
<button id="plain">Plain</button>
<button id="unlabelled"></button>
<button id="badref" aria-labelledby="missing"></button>
<button id="emptyref" aria-labelledby="empty"></button><span id="empty"></span>
<button id="goodref" aria-labelledby="real"></button><span id="real">Linked label</span>
<button id="hiddenref" aria-labelledby="offscreen"></button><span id="offscreen" hidden>Hidden label</span>
<button id="img"><img alt="Image action"></button>
<button id="space" aria-label=" ">Visible text</button>
<button id="title" title="Tooltip"></button>
<label for="field">Field label</label><input id="field">
<input id="placeholder" placeholder="Placeholder">
<input id="emptyfield">
<button id="ariahidden" aria-hidden="true">Hidden to AT</button>
<button id="displaynone" style="display:none">Invisible</button>
<button id="explicit" aria-label="Override">Other</button>
<a id="anchor" href="#">Link</a>
<div id="rolebutton" role="button" tabindex="0">Role button</div>
<select id="select"><option>First</option></select>
<textarea id="textarea" aria-label="Notes"></textarea>
<details><summary><button id="summarybtn">Summary action</button></summary><button id="closedchild">Collapsed action</button></details>
 <details open><summary>Open</summary><button id="openchild">Expanded action</button></details>
 </main>`);
 const r=await measure(p,cdp), byId=Object.fromEntries(r.records.map(x=>[x.html.match(/id="([^"]+)"/)?.[1],x]));
 const expected={plain:'Plain',unlabelled:'',badref:'',emptyref:'',goodref:'Linked label',hiddenref:'Hidden label',img:'Image action',space:'Visible text',title:'Tooltip',field:'Field label',placeholder:'Placeholder',emptyfield:'',ariahidden:null,explicit:'Override',anchor:'Link',rolebutton:'Role button',select:'',textarea:'Notes',summarybtn:'Summary action',openchild:'Expanded action'};
 const cases=Object.entries(expected).map(([id,name])=>{let a=byId[id];let pass=name===null?['ignored','missing'].includes(a?.status):a?.name===name&&a?.status===(name?'named':'unnamed');return{id,expected:name,actual:a?.name,status:a?.status,pass}});
 cases.push({id:'closedchild',expected:'not measured',pass:!byId.closedchild});
 cases.push({id:'displaynone',expected:'not measured',pass:!byId.displaynone});
 // Exercise actual CDP partial lookup by omitting a known node from the bulk response only.
 const {root}=await cdp.send('DOM.getDocument',{depth:1});const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'#img'});const {node}=await cdp.send('DOM.describeNode',{nodeId});
 const omitted={send:async (method,params)=>{const response=await cdp.send(method,params);if(method==='Accessibility.getFullAXTree')return {...response,nodes:response.nodes.filter(x=>x.backendDOMNodeId!==node.backendNodeId)};return response}};
 const fallback=await measure(p,omitted),image=fallback.records.find(x=>x.html.includes('id="img"'));
 cases.push({id:'forced-bulk-omission-real-partial-query',expected:'Image action',actual:image?.name,source:image?.source,pass:image?.status==='named'&&image.name==='Image action'&&image.source==='partial'&&fallback.partialQueries>=1});
 const result={browser:b.version(),cases,counts:{visible:r.visible,named:r.named,unnamed:r.unnamed,ignored:r.ignored,missing:r.missing,oldFalsePositive:r.legacyFalsePositive,oldFalseNegative:r.legacyFalseNegative},pass:cases.every(c=>c.pass)};
 fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2));console.log(JSON.stringify(result));await b.close();assert.ok(result.pass);
})().catch(e=>{console.error(e);process.exit(1)});
