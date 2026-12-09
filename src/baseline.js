"use strict";
// Baseline law: every state starts under its real tax and wage law (docs/research/baseline-law.md).
// Data: Tax Foundation (income, corporate, sales, property) and the U.S. Department of Labor / FLSA (minimum wage).
// Row: [income kind (n none, c capital gains only, f flat, g graduated), [[rate %, from $]...], standard deduction $, top corporate %, state sales %, effective property %, state minimum wage $ or null]
// BEGIN-TABLE
const BLD={
AK:["n",[],0,9.4,0,0.94,14],
AL:["g",[[2,0],[4,500],[5,3000]],3000,6.5,4,0.37,null],
AR:["g",[[2,0],[3.9,4500]],2410,4.3,6.5,0.56,11],
AZ:["f",[[2.5,0]],15000,4.9,5.6,0.48,15.15],
CA:["g",[[1,0],[2,10756],[4,25499],[6,40245],[8,55866],[9.3,70606],[10.3,360659],[11.3,432787],[12.3,721314],[13.3,1000000]],5540,8.84,7.25,0.7,16.9],
CO:["f",[[4.4,0]],15000,4.4,2.9,0.5,15.16],
CT:["g",[[2,0],[4.5,10000],[5.5,50000],[6,100000],[6.5,200000],[6.9,250000],[6.99,500000]],0,8.25,6.35,1.54,16.94],
DE:["g",[[2.2,2000],[3.9,5000],[4.8,10000],[5.2,20000],[5.55,25000],[6.6,60000]],3250,8.7,0,0.54,15],
FL:["n",[],0,5.5,6,0.78,15],
GA:["f",[[5.39,0]],12000,5.19,4,0.79,5.15],
HI:["g",[[1.4,0],[3.2,9600],[5.5,14400],[6.4,19200],[6.8,24000],[7.2,36000],[7.6,48000],[7.9,125000],[8.25,175000],[9,225000],[10,275000],[11,325000]],4400,6.4,4,0.29,16],
IA:["f",[[3.8,0]],0,7.1,6,1.33,7.25],
ID:["f",[[5.695,4673]],15000,5.3,6,0.5,7.25],
IL:["f",[[4.95,0]],0,9.5,6.25,1.88,15],
IN:["f",[[3,0]],0,4.9,7,0.76,7.25],
KS:["g",[[5.2,0],[5.58,23000]],3605,7,6.5,1.21,7.25],
KY:["f",[[4,0]],3270,5,6,0.74,7.25],
LA:["f",[[3,0]],12500,5.5,5,0.55,null],
MA:["g",[[5,0],[9,1083150]],0,8,6.25,1,15],
MD:["g",[[2,0],[3,1000],[4,2000],[4.75,3000],[5,100000],[5.25,125000],[5.5,150000],[5.75,250000]],2700,8.25,6,0.92,15],
ME:["g",[[5.8,0],[6.75,26800],[7.15,63450]],15000,8.93,5.5,0.98,15.1],
MI:["f",[[4.25,0]],0,6,6,1.19,13.73],
MN:["g",[[5.35,0],[6.8,32570],[7.85,106990],[9.85,198630]],14950,9.8,6.875,1,11.41],
MO:["g",[[2,1313],[2.5,2626],[3,3939],[3.5,5252],[4,6565],[4.5,7878],[4.7,9191]],15000,4,4.225,0.89,15],
MS:["f",[[4.4,10000]],2300,5,7,0.58,null],
MT:["g",[[4.7,0],[5.9,21100]],15000,6.75,0,0.61,10.85],
NC:["f",[[4.25,0]],12750,2,4.75,0.66,7.25],
ND:["g",[[1.95,48475],[2.5,244825]],15000,4.31,5,0.92,7.25],
NE:["g",[[2.46,0],[3.51,4030],[5.01,24120],[5.2,38870]],8600,4.55,5.5,1.44,15],
NH:["n",[],0,7.5,0,1.5,7.25],
NJ:["g",[[1.4,0],[1.75,20000],[3.5,35000],[5.525,40000],[6.37,75000],[8.97,500000],[10.75,1000000]],0,11.5,6.625,1.88,15.92],
NM:["g",[[1.5,0],[3.2,5500],[4.3,16500],[4.7,33500],[4.9,66500],[5.9,210000]],15000,5.9,4.875,0.63,12],
NV:["n",[],0,0,6.85,0.5,12],
NY:["g",[[4,0],[4.5,8500],[5.25,11700],[5.5,13900],[6,80650],[6.85,215400],[9.65,1077550],[10.3,5000000],[10.9,25000000]],8000,7.25,4,1.3,17],
OH:["g",[[2.75,26050],[3.5,100000]],0,0,5.75,1.36,11],
OK:["g",[[0.25,0],[0.75,1000],[1.75,2500],[2.75,3750],[3.75,4900],[4.75,7200]],6350,4,4.5,0.79,7.25],
OR:["g",[[4.75,0],[6.75,4400],[8.75,11050],[9.9,125000]],2800,7.6,0,0.81,15.55],
PA:["f",[[3.07,0]],0,7.49,6,1.26,7.25],
RI:["g",[[3.75,0],[4.75,79900],[5.99,181650]],10900,7,7,1.12,16],
SC:["g",[[0,0],[3,3560],[6.2,17830]],15000,5,6,0.49,null],
SD:["n",[],0,0,4.2,1,11.85],
TN:["n",[],0,6.5,7,0.52,null],
TX:["n",[],0,0,6.25,1.4,7.25],
UT:["f",[[4.55,0]],0,4.5,6.1,0.48,7.25],
VA:["g",[[2,0],[3,3000],[5,5000],[5.75,17000]],8500,6,5.3,0.78,12.77],
VT:["g",[[3.35,0],[6.6,47900],[7.6,116000],[8.75,242000]],7400,8.5,6,1.51,14.42],
WA:["c",[],270000,0,6.5,0.75,17.13],
WI:["g",[[3.5,0],[4.4,14680],[5.3,29370],[7.65,323290]],13560,7.9,5,1.32,7.25],
WV:["g",[[2.22,0],[2.96,10000],[3.33,25000],[4.44,40000],[4.82,60000]],0,6.5,6,0.51,8.75],
WY:["n",[],0,0,4,0.53,5.15]
};
// END-TABLE
const BLREF=75000,BLFED=7.25; // reference single filer for the average income-tax rate; FLSA federal floor (29 U.S.C. 206)
// tax on taxable income from a bracket list [[rate %, from $],...]
function blTax(b,ti){let t=0;for(let i=0;i<b.length;i++){const lo=b[i][1],hi=i+1<b.length?b[i+1][1]:Infinity;if(ti>lo)t+=(Math.min(ti,hi)-lo)*b[i][0]/100}return t}
// average income-tax rate (%) a single filer with gross income `g` pays; wage income is untaxed where the state has no wage tax
function blAvg(id,g){const r=BLD[id];if(!r||r[0]=="n"||r[0]=="c")return 0;const ti=Math.max(0,(g==null?BLREF:g)-r[2]);return ti?blTax(r[1],ti)/ti*100:0}
const blMW=id=>{const r=BLD[id];return Math.max(BLFED,r&&r[6]||0)};
// starting tax rates and wage floor for the state's model object (pure; no rnd())
function blTx(id){const r=BLD[id];return r?{inc:+blAvg(id).toFixed(2),sal:r[4],corp:r[3],prop:r[5]}:{inc:4.5,sal:5.5,corp:6,prop:1.1}}
// plain-language record of the law in force when a world begins; stored as s.bl and shown on the Laws screen
function blRec(id){const r=BLD[id];if(!r)return null;const top=r[1].length?r[1][r[1].length-1][0]:0;
 return{k:r[0],top,low:r[1].length?r[1][0][0]:0,n:r[1].length,sd:r[2],corp:r[3],sal:r[4],prop:r[5],mws:r[6]||0,mw:blMW(id),avg:+blAvg(id).toFixed(2)}}
function blLines(s){const b=s&&s.bl;if(!b)return[];const f=x=>(+x).toFixed(x%1?2:1).replace(/\.00$/,"").replace(/(\.\d)0$/,"$1"),$=x=>"$"+Math.round(x).toLocaleString("en-US");
 const inc=b.k=="n"?"No tax on wage income.":b.k=="c"?"No tax on wage income; capital gains are taxed separately (not modeled).":b.k=="f"?`Flat income tax of ${f(b.top)}%${b.sd?` after a ${$(b.sd)} standard deduction`:""}.`:`Graduated income tax from ${f(b.low)}% to ${f(b.top)}% across ${b.n} brackets${b.sd?`, after a ${$(b.sd)} standard deduction`:""}.`;
 return[inc,`Corporate income tax: ${b.corp?`top rate ${f(b.corp)}%`:"none on net income"}.`,`Sales tax: ${b.sal?`${f(b.sal)}% state rate`:"no state sales tax"}.`,`Property tax: ${f(b.prop)}% of home value, effective rate.`,
  b.mws>BLFED?`Minimum wage: $${b.mws.toFixed(2)} an hour (the federal floor is $${BLFED.toFixed(2)}).`:`Minimum wage: the federal floor of $${BLFED.toFixed(2)}; the state sets none above it.`]}
// Laws screen card: the law already in force when the world began (display only; reads state, never changes it)
function blCardH(s){const L=blLines(s);return L.length?`<div class="c"><h3>${ic("laws",14)} Law in force when the game began</h3><p class="m" style="margin:0">${esc(sn(s.id))} began under these statutes. Laws you and others enact later are listed below and change the numbers on the Economy and Budget tabs.</p>${L.map(x=>`<div class="n">${esc(x)}</div>`).join("")}</div>`:""}
