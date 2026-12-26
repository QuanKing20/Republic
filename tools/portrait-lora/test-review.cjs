const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(__dirname+'/review.html','utf8');
class Element{
 children=[];open=false;
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=nodes}
 setAttribute(k,v){this[k]=v}
 add(o){this.append(o)}
 showModal(){this.open=true}
 close(){this.open=false}
 querySelector(k){assert.equal(k,'.duo');return {replaceWith:n=>this.replaceChildren(n)}}
}
const el=Object.fromEntries([...html.matchAll(/id="(.*?)"/g)].map(m=>[m[1],new Element()]));
const pairs=Array.from({length:20},(_,i)=>[0,1].map(r=>Array.from({length:7},(_,k)=>[i,r,k].join('/'))));
vm.runInNewContext(html.split('<script>')[1].split('</script>')[0].replace('/*PAIRS*/[]',JSON.stringify(pairs)),{
 Image:Element,Option:Element,window:{scrollTo(){}},document:{createElement:()=>new Element(),getElementById:id=>el[id]}
});
assert.equal(el.age.children.length,7);
for(let k=0;k<7;k++){
 el.age.onchange({target:{value:String(k)}});
 const cards=el.content.children[0].children;
 assert.equal(cards.length,20);
 for(let i=0;i<20;i++)assert.deepEqual(cards[i].children[0].children.map(p=>p.src),pairs[i].map(r=>r[k]));
}
el.single.onclick();
for(let i=0;i<20;i++){
 assert.equal(el.prev.disabled,i===0);assert.equal(el.next.disabled,i===19);
 for(let r=0;r<2;r++)for(let k=0;k<7;k++){
  const b=el.content.children[r].children[k+1];assert.equal(b.children[0].src,pairs[i][r][k]);
  b.onclick();assert.ok(el.zoom.open);assert.equal(el.left.disabled,k===0);assert.equal(el.right.disabled,k===6);
  assert.deepEqual(el.zoom.children[0].children.map(p=>p.src),pairs[i].map(row=>row[k]));
  el.close.onclick();assert.ok(!el.zoom.open)
 }
 if(i<19)el.next.onclick();
}
el.all.onclick();assert.equal(el.content.children[0].children.length,20);
console.log('Passed all 7 grids, 20 timelines and 280 zoom links in a simulated DOM');
