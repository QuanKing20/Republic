// Appended to the CH75 source via exact anchor replacements in build.py.
// CH102 never edits recorded portrait IDs. New assets are offered only after
// the established allocator completes, or when a marked save is loaded.
function p102Ensure(){
 if(typeof G==="undefined"||!G||G.cat102!==1||typeof CH102_ART==="undefined")return;
 const have=new Set(PFL.map(e=>e.i)),add=CH102_ART.filter(e=>!have.has(e.i));
 if(add.length){PFL=PFL.concat(add);pfPick.memo.clear()}
}
function p102Upgrade(){
 if(typeof G==="undefined"||!G||G.cat102===1||!p75On()||P75.err!==null||
    typeof location==="undefined"||new URLSearchParams(location.search).get("ch102")!=="1")return;
 const previous=PFL;G.cat102=1;p75Safe("ch102-art");
 if(P75.err!==null){delete G.cat102;PFL=previous;pfPick.memo.clear()}
}
// Supplemental identities are scarce: reserve unassigned ones for the
// player's chamber, real cabinet officials and active case participants.
// No render-time allocation, no reassigning and no reuse.
function p102Prioritize(pend,R){
 if(G.cat102!==1)return;
 const rank=new Map();
 const put=(id,n)=>{if(typeof id==="number"&&id>0)rank.set(id,Math.min(rank.get(id)??99,n))};
 for(const [tier,id] of R)if(tier<=1)put(id,tier);
 const active=G.off===2||G.off>=3?"F":"S";
 for(const a of ((G.ex&&G.ex.ag&&G.ex.ag[active])||[]))put(a.head,2);
 for(const s of ((G.sx&&G.sx.st)||[]))if(s.open)for(const c of Object.values(s.cast||{}))if(c&&c.k==="p")put(c.id,3);
 const ready=pend.filter(x=>rank.has(x[0]));
 ready.sort((a,b)=>rank.get(a[0])-rank.get(b[0]));
 pend.splice(0,pend.length,...ready);
}
