// Two plain summary bands for the campaign desk. Read only.
function fieldBand(scene,title,label,detail){
 return `<div class="fg-band" data-plate="${scene}"><div><b>${esc(title)}</b><span>${esc(label)}</span></div><strong>${esc(detail)}</strong></div>`;
}
function fieldLean(k){
 if(k!=="uss"&&k!=="gov")return "";
 const lean=G.S[G.home].lean;
 const district=G.me.dst&&G.me.dl;
 const scale=Math.max(10,Math.abs(lean),Math.abs(district||0));
 const row=(name,value)=>{
  const width=50*Math.abs(value)/scale;
  const label=Math.abs(value)<.05?"Even":(value>0?"D":"R")+" +"+Number(Math.abs(value).toFixed(1));
  return '<div class="fg-row"><span>'+name+'</span><i aria-hidden="true"><i style="left:'+(value>0?50-width:50)+'%;width:'+width+'%;background:'+(value>0?"#7dcaff":"#ff9c85")+'"></i></i><b>'+label+'</b></div>';
 };
 return '<div class="fg-band" data-plate="senate">'+'<div><b>'+esc(sn(G.home))+' · Statewide race</b><span>The whole state votes. These are partisan leans, not polls.</span></div><div class="fg-compare">'+(Number.isFinite(district)?row("Home district",district):"")+row("State",lean)+'</div></div>';
}
