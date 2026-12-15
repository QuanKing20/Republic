const {chromium}=require("playwright");const root=process.argv[2];
const SETUP=o=>`(()=>{newGame({st:"OH",pt:"D",sd:21,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<8;i++)tick(1);G.en=null;G.off=${o=="pres"?2:1};syncSeat();setExec('${o}',G.me);tab='Executive';render()})()`;
// viewport css px: 100%,200% zoom of 1280 => 640x360; 400% of 1280 => 320x180 ; wide
const V=[["z100",1280,720],["z200",640,360],["z300",427,240],["z400",320,180],["w2560",2560,1440],["w3440",3440,1440],["w3840",3840,2160]];
(async()=>{const b=await chromium.launch();const out=[];
for(const o of ["gov","pres"])for(const [n,w,h] of V){const p=await b.newPage({viewport:{width:w,height:h}});const errs=[];p.on("pageerror",e=>errs.push(e.message));
await p.goto("file://"+root+"/index.html");await p.waitForFunction("typeof newGame==='function'");await p.evaluate(SETUP(o));await p.waitForTimeout(600);
const r=await p.evaluate(()=>{const v=document.querySelector("main.view")||document.body;const q=s=>v.querySelector(s);const R=e=>e?(r=>({x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}))(e.getBoundingClientRect()):null;
const hero=q(".xhero"),img=hero&&hero.querySelector("img.scene-paint"),ban=q("header.scene"),brief=q("section.career-brief");
const docW=document.documentElement.scrollWidth,vw=innerWidth;
// elements overflowing view horizontally
let ov=0;v.querySelectorAll("*").forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&r.right>v.getBoundingClientRect().right+2&&getComputedStyle(e).position!=="fixed")ov++});
const cs=hero&&getComputedStyle(hero);
return{vw,docW,viewW:v.clientWidth,viewSW:v.scrollWidth,hero:R(hero),img:R(img),imgFit:img&&getComputedStyle(img).objectFit,imgAlt:img&&img.getAttribute("alt"),imgNatural:img&&[img.naturalWidth,img.naturalHeight],ban:R(ban),banImg:!!(ban&&ban.querySelector("img,svg")),brief:R(brief),ov,heroText:hero&&hero.innerText.slice(0,120),h2:[...document.querySelectorAll("h1,h2")].slice(0,4).map(e=>e.tagName+":"+e.textContent.trim().slice(0,30))}});
r.errs=errs.length;out.push({o,n,...r});await p.screenshot({path:`/tmp/shots/${o}-${n}.png`});await p.close()}
console.log(JSON.stringify(out,null,0).replace(/},\{"o"/g,"},\n{\"o\""));await b.close()})();
