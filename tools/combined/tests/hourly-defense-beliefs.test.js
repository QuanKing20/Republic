"use strict";
// Defense appropriations must use the defense stance, not the trade stance.
const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
function load(){
 const ctx=vm.createContext({});
 for(const name of ["util","art","beliefs"])vm.runInContext(fs.readFileSync(path.join(__dirname,"..","src",name+".js"),"utf8"),ctx);
 return code=>JSON.parse(vm.runInContext("JSON.stringify("+code+")",ctx));
}
test("defense increases and cuts move the defense and spending axes only",()=>{
 const run=load();
 assert.deepEqual(run(`[10,-10].map(d=>{const v=pvOf([{t:"defense",d}]);return [v[POLX.defense],v[POLX.foreign],v[POLX.spend]]})`),[[.7,0,-.2],[-.7,0,.2]]);
});
test("trade measures still move foreign policy without changing defense",()=>{
 const run=load();
 assert.deepEqual(run(`[5,-5].map(d=>{const v=pvOf([{t:"tariff",d}]);return [v[POLX.defense],v[POLX.foreign]]})`),[[0,.8],[0,-.8]]);
});
test("a mixed tariff and defense bill distinguishes the two issues",()=>{
 const run=load();
 assert.deepEqual(run(`(()=>{const v=pvOf([{t:"tariff",d:5},{t:"defense",d:-10}]);return [v[POLX.defense],v[POLX.foreign],v[POLX.spend]]})()`),[-.7,.8,.2]);
});
test("a defense supporter who disagrees on trade favors an increase, and the defense opponent favors a cut",()=>{
 const run=load();
 const x=run(`(()=>{const m={id:19,P:true,pos:POL.map(p=>p[0]==="defense"?2:p[0]==="foreign"?-2:0)},n={...m,pos:m.pos.map(x=>-x)};
 const a=pvOf([{t:"defense",d:10}]),b=pvOf([{t:"defense",d:-10}]);
 return {a:beliefTerm(m,a),b:beliefTerm(n,a),c:beliefTerm(m,b),d:beliefTerm(n,b),axis:POLX.defense,fast:beliefValue(m,a)}})()`);
 assert.ok(x.a[0]>0&&x.b[0]<0&&x.c[0]<0&&x.d[0]>0);
 assert.deepEqual([x.a[1],x.b[1],x.c[1],x.d[1]],[x.axis,x.axis,x.axis,x.axis]);
 assert.equal(x.fast,x.a[0]);
});
test("seed-derived NPC beliefs, numeric votes and explanations agree after JSON round trip",()=>{
 const run=load();
 const x=run(`(()=>{const initial=R,pv=pvOf([{t:"defense",d:10}]),out=[];
 for(const id of [19,41,62,101,301,602,9601,9602]){const m={id,ideo:id%2?.65:-.65,ar:id%2?"farm":"core",aff:id%2?"R":"D",cat:"edu"},p=posOf(m),s=salOf(m),expected=.62*(s[POLX.defense]*(p[POLX.defense]/2)*.7+s[POLX.spend]*(p[POLX.spend]/2)*(-.2)),v=beliefTerm(m,pv),v2=beliefValue(JSON.parse(JSON.stringify(m)),pv);out.push({expected,actual:v[0],v2});}
 return{out,rng:initial===R}})()`);
 assert.ok(x.rng);
 for(const v of x.out){assert.ok(Math.abs(v.actual-v.expected)<1e-12);assert.equal(v.v2,v.actual);}
});
test("the defense correction leaves ordinary policy axes and seeded random draws unchanged",()=>{
 const run=load();
 assert.deepEqual(run(`(()=>{const initial=R,v=pvOf([{t:"mw",d:6},{t:"immig",d:20},{t:"tax",k:"inc",d:1.5}]);return [v[POLX.labor],v[POLX.immig],v[POLX.tax],v[POLX.spend],v[POLX.defense],R===initial]})()`),[-1,-.8,-1,.1,0,true]);
});
