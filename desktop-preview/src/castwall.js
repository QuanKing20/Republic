"use strict";
// The casting wall: step 1 of character creation (docs/research/portrait-wall.md).
// The library holds 269 paintings, but many show nearly the same person. Each line below is one LOOK: the first painting stands on the wall, the others are the
// same kind of face and wait behind it ("Similar faces"). Lines are in display order, chosen so that neighbours look different and the most alike faces are spread evenly from the first row to the last. Every painting is
// here exactly once (tests/portrait-wall.test.js). Display only: the catalog, the faces of politicians, saves and the seeded random stream are not touched.
// Tag after the colon, judged by eye from the painting at about age 40: hair (S short, M medium, L long, C curly, U tied up, R braids or locs, B bald),
// skin (l light, m medium, d dark), hair color (k dark, r red, b blond).
const CW_LOOKS=[
"pilot3001:Cdk studio0019:Cdk",
"studio0022:Smk",
"pilot3007:Slb studio2011:Slb c102_11:Slb",
"c102_10:Bdk",
"pilot3003:Mlk",
"pilot3012:Clr",
"cast277:Umk cast311:Umk cast197:Umk cast137:Umk",
"cast076:Cmk",
"studio2064:Slk",
"cast261:Ulk cast299:Ulk cast127:Ulk cast269:Ulk cast107:Ulk cast151:Ulk cast041:Ulk unique05:Ulk cast285:Ulk",
"studio2017:Sdk cast090:Sdk cast108:Sdk",
"cast184:Slk cast200:Slk cast120:Slk cast304:Slk cast280:Slk",
"studio2142:Cdk studio2016:Cdk studio2044:Cdk studio2012:Cdk c102_23:Cdk",
"cast025:Llk cast291:Mlk cast223:Llk cast263:Llk cast103:Llk cast243:Llk cast047:Llk",
"studio2042:Sdk",
"cast216:Smk cast230:Smk",
"c102_17:Slk",
"c102_19:Slr",
"c102_09:Smk",
"studio2015:Umk c102_05:Ulk",
"c102_15:Clk",
"cast234:Slk cast194:Slk cast114:Slk cast112:Slk cast272:Slk",
"cast265:Ulk cast249:Ulk cast185:Ulk cast071:Ulk cast225:Ulk",
"studio2009:Rdk",
"pilot3009:Rdk",
"cast171:Mlk cast203:Mlk cast207:Mlk cast101:Mlk cast131:Mlk cast309:Mlk new23:Mlk cast251:Mlk cast189:Mlk",
"cast028:Sdk cast138:Sdk cast198:Sdk",
"studio0017:Mlk cast301:Llk",
"c102_27:Cmk c102_35:Mmk",
"cast136:Smk",
"studio2039:Slk studio2026:Slk c102_30:Slk studio2021:Slk",
"pilot3018:Slb c102_20:Slb",
"c102_21:Cmk",
"cast124:Slk cast220:Slk",
"pilot3014:Sdk",
"cast063:Slk cast281:Slk",
"cast156:Bdk",
"studio2061:Mdk",
"cast135:Llk cast275:Mlk cast155:Llk cast175:Llk cast235:Llk cast195:Llk cast253:Llk cast255:Clk",
"c102_25:Mlr",
"c102_02:Smk c102_31:Smk",
"c102_26:Umk c102_12:Umk studio2027:Umk pilot3011:Umk cast237:Umk studio2023:Umk",
"cast100:Slk cast312:Slk cast140:Slk cast066:Slk",
"studio0002:Slr c102_07:Slr studio2014:Slr",
"pilot3008:Smk c102_16:Smk",
"studio0028:Slk",
"cast302:Sdk cast098:Sdk cast208:Sdk cast176:Sdk",
"studio2001:Mlk studio2034:Mlk",
"new09:Clk cast267:Clk cast211:Clk cast065:Clk cast111:Slk",
"studio2003:Sdk",
"studio2006:Rdk c102_18:Rdk",
"cast169:Mlk cast303:Mlk cast121:Mlk cast241:Llk cast145:Llk cast161:Clk",
"studio4101:Llr",
"studio2024:Smk c102_03:Smk",
"new22:Clk",
"studio2007:Slb studio2041:Slb",
"studio2019:Smk",
"studio0018:Clk",
"studio2040:Mmk pilot3013:Mmk",
"cast118:Bdk cast130:Bdk cast258:Bdk cast238:Bdk",
"c102_08:Smk c102_32:Slk",
"cast259:Slk",
"cast305:Udk",
"cast228:Sdk cast068:Sdk cast188:Sdk",
"studio2037:Mlr studio2018:Llr studio2043:Mlr studio2004:Ulr pilot3005:Clr studio2031:Ulr studio2029:Mlr",
"cast193:Ulk",
"cast032:Slk cast172:Slk cast306:Slk cast292:Slk",
"studio0020:Slb",
"pilot3015:Llk",
"c102_01:Slk",
"pilot3006:Sdk",
"cast179:Cmk cast099:Cmk cast049:Lmk",
"pilot3004:Smk",
"c102_33:Smk",
"cast095:Slk",
"c102_06:Udk",
"cast256:Cdk",
"civic4203:Mlk",
"cast046:Blk cast300:Blk",
"studio2062:Slk cast054:Slk cast214:Slk cast134:Slk",
"cast307:Llr",
"pilot3019:Lmk studio2008:Lmk studio2038:Lmk c102_04:Lmk",
"cast282:Slk cast146:Slk cast262:Slk cast080:Slk",
"civic4201:Bdk",
"cast031:Mlk cast105:Mlk cast089:Mlk",
"studio0024:Smk",
"studio2028:Smk studio2002:Smk studio2036:Smk civic4301:Smk pilot3020:Smk",
"studio2030:Cdk c102_36:Cdk pilot3017:Sdk c102_28:Sdk",
"cast295:Ulk cast173:Ulk cast115:Ulk cast215:Ulk cast133:Ulk",
"studio2032:Sdk",
"civic4202:Rmk",
"studio0015:Ulb studio0023:Mlb",
"studio2010:Slk pilot3010:Slk",
"studio2063:Llk",
"c102_29:Sdk",
"cast308:Slk cast106:Slk cast104:Slk cast102:Slk cast286:Slk cast206:Slk",
"cast116:Smk",
"c102_13:Bdk cast278:Bdk",
"studio2033:Smk c102_34:Smk studio2005:Smk",
"studio0001:Sdk studio2020:Sdk c102_14:Sdk studio2025:Sdk studio2035:Sdk",
"studio2022:Slb",
"cast055:Slk cast093:Mlk cast075:Clk",
"cast257:Mmk cast057:Mmk cast297:Lmk cast097:Cmk",
"c102_24:Ulk",
"pilot3002:Slk",
"cast109:Mlk",
"cast196:Cdk",
"cast242:Slk cast126:Slk",
"pilot3016:Cmk c102_22:Cmk",
"cast168:Sdk cast310:Sdk cast158:Sdk cast110:Sdk",
"studio2013:Lmk"
];
const CW_HAIR={S:"Short",M:"Medium length",L:"Long",C:"Curly",U:"Tied up",R:"Braids or locs",B:"Bald",r:"Red",b:"Blond"};
const CW_SKIN=[["l","Lighter skin","#e3b58f"],["m","Medium skin","#b27a50"],["d","Darker skin","#6b412b"]];
// Paintings no new career uses (PF_OUT) are not offered. "Play again" keeps the face it had: it stands first on the wall until another setup is started.
const cwKept=()=>NG.keep&&PF_OUT.has(NG.keep)?pfIdx().get(NG.keep):null;
const CW_TAG=new Map(CW_LOOKS.flatMap(r=>r.split(" ").map(x=>x.split(":"))));
const cwTag=i=>naLab(i).h||CW_TAG.get(i)||""; // the new drawing where there is one, else the painting
let CWT=0; // under the portrait: 0 every age, 1 similar faces
function cwTab(i){CWT=i;pvUp();if(hasDom())document.querySelector('[data-k="cw-tab'+i+'"]')?.focus({preventScroll:true})}
let CWV=null; // which age stage the big portrait shows (null: the starting age). A way of looking, never part of the character.
const cwHairs=()=>Object.entries(CW_HAIR);
const cwHairOk=(e,h)=>{const t=cwTag(e.i);return !h||(h==="r"||h==="b"?t[2]===h&&t[0]!=="B"&&!(naHas(e.i)&&pfBandOf(NG.age)>4):t[0]===h)};
// Looks that still have someone in them after the filters. A painting missing from the lines above (new art) stands on its own at the end, so nobody is ever unreachable.
let CW_TOP=null; // whoever was already chosen when the wall was built stands first on it
function cwLooks(){const ok=new Map(pfList().map(e=>[e.i,e])),out=[];
 const kept=!pfAny()&&cwKept();if(kept)out.push([kept]);
 for(const r of CW_LOOKS){const m=r.split(" ").map(x=>ok.get(x.split(":")[0])).filter(Boolean);if(m.length)out.push(m)}
 for(const e of ok.values())if(!CW_TAG.has(e.i)&&!PF_OUT.has(e.i))out.push([e]);const at=CW_TOP?out.findIndex(m=>m.some(e=>e.i===CW_TOP)):-1;if(at>0)out.unshift(...out.splice(at,1));return out}
// Plain words for a painting, used by screen readers and under the big portrait.
function cwDesc(e,age=NG.age){const t=cwTag(e.i),b=pfBandOf(age),col=naHas(e.i)&&b>3?["graying ","gray ","white "][b-4]:{k:"dark ",r:"red ",b:"blond "}[t[2]]||"";
 const hair=t[0]==="B"?"bald":{S:"short "+col+"hair",M:"medium-length "+col+"hair",L:"long "+col+"hair",C:"curly "+col+"hair",U:col+"hair tied up",R:col+"hair in braids or locs"}[t[0]]||"portrait";
 return [hair,naGlasses(e)?"glasses":"",naFacial(e,age)?"facial hair":""].filter(Boolean).join(", ").replace(/^./,c=>c.toUpperCase())}
const cwPid=()=>ngHasPortrait()?NG.app.pid:null;
function cwTile(m,i,cur){const on=m.find(e=>e.i===cur),e=on||m[0],k=m.length-1;
 return `<button type="button" class="cw-t${on?" on":""}" data-g="pid" data-v="${esc(e.i)}" data-n="${i}" tabindex="${on||(!i&&!cur)?0:-1}" aria-pressed="${!!on}" aria-label="${esc(cwDesc(e)+(k?", "+k+" similar "+(k>1?"faces":"face"):""))}" onclick="ngPid('${esc(e.i)}')">${i<20?pfThumb(e,NG.age,160).replace('loading="lazy"','loading="eager"'):pfThumb(e,NG.age,160)}${k?`<span class="cw-k" aria-hidden="true">${k+1} versions</span>`:""}</button>`}
// A choice that would leave nobody on the wall, given the other filters, cannot be pressed.
const cwNone=(k,v)=>{const f=pffOf();return f[k]!==v&&!pfList({...f,[k]:v}).length};
function pfFilterH(){const f=pffOf(),off=(k,v)=>cwNone(k,v)?" disabled":"",chip=(k,v,l)=>`<button type="button"${off(k,v)} class="cw-c${f[k]===v?" on":""}" data-k="cw-${k}${v}" aria-pressed="${f[k]===v}" onclick="pfFilter('${k}',${v})">${l}</button>`;
 return `<div class="cw-f" role="group" aria-label="Narrow the portraits">${chip("g",0,"Feminine")}${chip("g",2,"Masculine")}<i></i>
 <label class="cw-h"><select id="cw-hair" aria-label="Hair" class="${f.h?"on":""}" onchange="pfHair(this.value)"><option value="">Any hair</option>${cwHairs().map(([k,l])=>`<option value="${k}"${f.h===k?" selected":""}${off("h",k)}>${l}</option>`).join("")}</select></label>
 <span class="cw-l" aria-hidden="true">Skin</span><span class="cw-s" role="group" aria-label="Skin tone">${CW_SKIN.map(([k,l,c])=>`<button type="button"${off("sk",k)} class="${f.sk===k?"on":""}" data-k="cw-sk${k}" aria-pressed="${f.sk===k}" aria-label="${l}" data-t="${l}" style="--c:${c}" onclick="pfFilter('sk','${k}')"></button>`).join("")}</span><i></i>
 ${chip("gl",1,"Glasses")}${chip("fh",1,"Facial hair")}<span class="sp"></span><button type="button" class="cw-pick" data-k="cw-pick" onclick="pfPickForMe()">Pick for me</button></div>`}
function pfGridH(){CW_TOP=cwPid();let L=cwLooks();const n=L.reduce((a,m)=>a+m.length,0),cur=cwPid(),has=L.some(m=>m.some(e=>e.i===cur));
 const f=pfAny()?`<p class="cw-n"><span role="status">${n?`${n} of ${pfList(PFF_DEF()).length} portraits, ${L.length} different ${L.length===1?"look":"looks"}`:"No portrait matches all of those. Remove a filter to see more."}</span><button type="button" class="cw-x" data-k="cw-clear" onclick="pfClear()">Clear filters</button></p>`:"";
 return pfFilterH()+f+(L.length?`<div class="cw-wall" role="group" aria-label="Portraits" onkeydown="cwKey(event)">${L.map((m,i)=>cwTile(m,i,has?cur:null)).join("")}</div>`:"")}
// Choosing never rebuilds the wall: only the two tiles that changed are redrawn, so nothing flickers and the scroll position stays.
function cwMark(){if(!hasDom())return;const w=document.querySelector(".cw-wall");if(!w)return;const L=cwLooks(),cur=cwPid();
 w.querySelectorAll(".cw-t").forEach(b=>{const i=+b.dataset.n,m=L[i],on=!!m&&m.some(e=>e.i===cur);if(!m||(!on&&!b.classList.contains("on"))){b.tabIndex=on?0:-1;return}
  const had=document.activeElement===b,h=document.createElement("div");h.innerHTML=cwTile(m,i,cur);const nb=h.firstElementChild;
  // The clicked button stays the same element (listeners further up look at it); only its contents and state change.
  if(b.dataset.v!==nb.dataset.v){b.innerHTML=nb.innerHTML;b.dataset.v=nb.dataset.v;b.setAttribute("aria-label",nb.getAttribute("aria-label"));b.setAttribute("onclick",nb.getAttribute("onclick"))}
  b.className=nb.className;b.tabIndex=nb.tabIndex;b.setAttribute("aria-pressed",String(on));if(had)b.focus({preventScroll:true})});
 if(!w.querySelector('.cw-t[tabindex="0"]')){const f=w.querySelector(".cw-t");if(f)f.tabIndex=0}}
function cwShow(){if(!hasDom())return;const b=document.querySelector(".cw-wall .cw-t.on");if(b)b.scrollIntoView({block:"nearest"})}
function cwKey(ev){const B=[...ev.currentTarget.querySelectorAll(".cw-t")],i=B.indexOf(document.activeElement);if(i<0)return;
 const top=B[0].offsetTop;let cols=B.findIndex(b=>b.offsetTop>top);if(cols<1)cols=B.length;
 const j={ArrowRight:i+1,ArrowLeft:i-1,ArrowDown:i+cols,ArrowUp:i-cols,Home:0,End:B.length-1}[ev.key];if(j==null)return;ev.preventDefault();if(!B[j])return;
 B[i].tabIndex=-1;B[j].tabIndex=0;B[j].focus()}
const CW_AGES=[18,25,35,45,55,65,75];
const cwAgeLab=i=>CW_AGES[i]+(i===6?"+":"–"+(CW_AGES[i+1]-1));
function cwAge(i){CWV=i===pfBandOf(NG.age)?null:i;pvUp();if(hasDom())document.querySelector('[data-k="cw-age'+i+'"]')?.focus({preventScroll:true})}
function cwYears(e,b){return `<div class="cw-years" role="group" aria-label="See this face at another age">${CW_AGES.map((a,i)=>`<button type="button" data-k="cw-age${i}" class="${i===b?"on":""}" aria-pressed="${i===b}" aria-label="Age ${cwAgeLab(i)}" onclick="cwAge(${i})">${pfThumb(e,a,64)}<small>${cwAgeLab(i)}</small></button>`).join("")}</div>`}
// The big portrait beside the wall. Until someone is chosen it shows one person growing older, picture by picture (CSS only, still when motion is reduced).
// who: somebody only being pointed at (cwPeek, prologue.js). Everything beside the wall is then about them; nothing is chosen.
function cwStage(who){const e=who||cwPid()&&pfIdx().get(NG.app.pid),big=(x,a,alt,c)=>pfThumb(x,a,640,c).replace('alt="Portrait option" loading="lazy"',`alt="${alt}" loading="eager"`);
 if(!e){const s=(cwLooks()[0]||[PFL[0]])[0];return `<div class="cw-stage cw-empty"><div class="cw-big cw-demo" role="img" aria-label="An example: one person from 18 to 75" onclick="ngPid('${esc(s.i)}')">${CW_AGES.map((a,i)=>big(s,a,"","UDR"[i%3])).join("")}</div>
  <div class="cw-info"><h2>Who will voters see?</h2><p>Pick a face. It stays yours for the whole career, and it grows older with you.</p></div></div>`}
 const b=CWV==null?pfBandOf(NG.age):CWV,fam=(CW_LOOKS.map(r=>r.split(" ").map(x=>x.split(":")[0])).find(r=>r.includes(e.i))||[]).map(i=>pfIdx().get(i)).filter(x=>x&&(!PF_OUT.has(x.i)||x===e)),now=CWV==null;
 // The poster and its plate are the same sheet, the same size and in the same place, as on every later step (prPersonH). Under the portrait: every age, or the faces that look alike.
 const like=fam.length>1&&CWT===1,tab=(n,t)=>`<button type="button" data-k="cw-tab${n}" class="${CWT===n?"on":""}" aria-pressed="${CWT===n}" onclick="cwTab(${n})">${t}</button>`;
 return `<div class="cw-stage"><div class="cw-big">${big(e,CW_AGES[b],"Your portrait: "+esc(cwDesc(e,now?NG.age:CW_AGES[b])),ppNew())}</div><div class="cw-info" ${ppPlate(ppNew())}><div class="cw-top"><div class="cw-id"><p class="cw-d"><b>${now?"Starting age "+NG.age:"Age "+cwAgeLab(b)}</b>${fam.length>1?"":`<span>Press an age to preview it.</span>`}</p>${fam.length>1?`<div class="cw-tabs" role="group" aria-label="Under the portrait">${tab(0,"Every age")}${tab(1,(fam.length-1)+" similar face"+(fam.length>2?"s":""))}</div>`:""}</div></div>
 ${like?`<div class="cw-like" role="group" aria-label="Similar faces">${fam.map(x=>`<button type="button" class="${x.i===e.i?"on":""}" data-k="cw-l${esc(x.i)}" aria-pressed="${x.i===e.i}" aria-label="${esc(cwDesc(x,CW_AGES[b]))}" onclick="cwLike('${esc(x.i)}')">${pfThumb(x,CW_AGES[b],72)}</button>`).join("")}</div>`:cwYears(e,b)}</div></div>`}
function cwLike(i){ngPid(i);if(hasDom())document.querySelector('[data-k="cw-l'+i+'"]')?.focus({preventScroll:true})}
