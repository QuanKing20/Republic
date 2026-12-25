"use strict";
// State election calendars (docs/research/state-calendars.md): how long legislators and governors serve in each state, and in which years their seats are up.
// New games use these schedules (`G.cal`); older saves keep the original calendar so a career in progress never has its election moved.
// Patterns: "e" every even year (all seats), "m" all seats in midterm years (year % 4 == 2), "p" all seats in presidential years (year % 4 == 0),
// "s" staggered: half the seats each even year, in two classes fixed for each seat,
// "o" every odd year (New Jersey and Virginia lower houses), "o3" odd years with year % 4 == 3 (2027, 2031: the Louisiana and Mississippi legislatures,
// the New Jersey and Virginia senates, and the Kentucky, Louisiana and Mississippi governors), "o1" odd years with year % 4 == 1 (2029, 2033: the New Jersey and Virginia governors).
const CAL_LOW4={AL:"m",MD:"m",LA:"o3",MS:"o3",ND:"s"},               // lower houses with four-year terms (Ballotpedia: AL, LA, MD, MS, ND)
 CAL_LOWODD=["NJ","VA"],                                              // two-year lower houses elected in odd-numbered years
 CAL_UP2="AZ CT GA ID ME MA NH NY NC RI VT SD".split(" "),            // senates with two-year terms (South Dakota: the whole Legislature serves two years)
 CAL_UPALL={AL:"m",MD:"m",MI:"m",LA:"o3",MS:"o3",VA:"o3",NJ:"o3",SC:"p"}, // senates elected all at once (South Carolina: 4-year terms, all 46 seats in presidential years)
 CAL_LEG={SC:[2,"e"],SD:[4,"s"]},                                    // careers created before the SC/SD correction (G.cal === 1) keep the schedule they were given
 CAL_GP="DE IN MO MT NH NC ND UT VT WA WV".split(" "),                // governors elected in presidential years
 CAL_GODD={KY:"o3",LA:"o3",MS:"o3",NJ:"o1",VA:"o1"},                  // governors elected in odd-numbered years
 CAL_GOV2=["NH","VT"],                                                 // two-year governors
 CAL_ODD=["KY","LA","MS","NJ","VA"];                                   // states that hold some state elections in odd-numbered years
const calOn=()=>!!(G&&G.cal);
// Candidate filing and primary calendar (docs/research/filing-calendar.md). Source: FEC, "2026 Congressional Primary Dates and Candidate Filing Deadlines for Ballot Access" (data as of 18 May 2026;
// raw table in docs/research/data/). Each state: filing deadline for the primary, primary date; "*" means the deadline falls in the year before the election. The 2026 pattern is applied to every cycle and
// every office (state offices can differ: a listed simplification). Elections in odd-numbered years (state offices only: KY, LA, MS, NJ, VA) keep the plain calendar: filing closes with the first quarter and the primary falls in the second. Alabama, Louisiana and Virginia use one date of a split or office-specific schedule (see the note). New games only (G.cal): older saves keep March and June.
const FILEC=Object.fromEntries("AL:1/23,5/19 AK:6/1,8/18 AZ:3/23,7/21 AR:11/11*,3/3 CA:3/6,6/2 CO:3/18,6/30 CT:6/9,8/11 DE:7/14,9/15 FL:4/24,8/18 GA:3/6,5/19 HI:6/2,8/8 ID:2/27,5/19 IL:11/3*,3/17 IN:2/6,5/5 IA:3/13,6/2 KS:6/1,8/4 KY:1/9,5/19 LA:1/14,5/16 ME:3/16,6/9 MD:2/24,6/23 MA:6/2,9/1 MI:4/21,8/4 MN:6/2,8/11 MS:12/26*,3/10 MO:3/31,8/4 MT:3/4,6/2 NE:2/17,5/12 NV:3/13,6/9 NH:6/12,9/8 NJ:3/23,6/2 NM:2/3,6/2 NY:4/6,6/23 NC:12/19*,3/3 ND:4/6,6/9 OH:2/4,5/5 OK:4/3,6/16 OR:3/3,5/19 PA:3/10,5/19 RI:6/24,9/9 SC:3/30,6/9 SD:3/31,6/2 TN:3/10,8/6 TX:12/8*,3/3 UT:3/13,6/23 VT:5/28,8/11 VA:5/26,8/4 WA:5/8,8/4 WV:1/31,5/12 WI:6/1,8/11 WY:5/29,8/18".split(" ").map(x=>{const[a,b]=x.split(":");return[a,b.split(",")]}));
const MONN=["January","February","March","April","May","June","July","August","September","October","November","December"],qOfM=m=>m<=3?0:m<=6?1:2;
function filRaw(st){const e=FILEC[st];if(!e)return null;const pr=e[0].endsWith("*"),f=e[0].replace("*","").split("/").map(Number),p=e[1].split("/").map(Number);return{fm:f[0],fd:f[1],prior:pr,pm:p[0],pd:p[1]}}
// The primary is decided when the game enters its quarter (0 = first quarter of the election year). March primaries fall in the first quarter, July to September in the third.
function priQ(st,yr){if(!calOn()||yr%2!==0&&yr!=null)return 1;const r=filRaw(st);return r?qOfM(r.pm):1}
// The last quarter, relative to the election year (-1 = the fourth quarter of the year before), in which a candidate can still file. The game works in quarters, so a deadline that falls in the primary's own quarter closes with the quarter before it.
function filQ(st,yr){if(!calOn()||yr!=null&&yr%2!==0)return 0;const r=filRaw(st);if(!r)return 0;return Math.min(r.prior?-1:qOfM(r.fm),priQ(st,yr)-1)}
function filTxt(st,yr){const r=filRaw(st);if(!calOn()||!r||yr%2!==0)return"the end of March "+yr;const q=filQ(st,yr);if(q===(r.prior?-1:qOfM(r.fm)))return MONN[r.fm-1]+" "+r.fd+", "+(yr-(r.prior?1:0));return"the end of "+["March","June","September"][q]+" "+yr}
function priTxt(st,yr){const r=filRaw(st);return calOn()&&r&&yr%2===0?MONN[r.pm-1]+" "+r.pd+", "+yr:"Q2 "+yr}

// G.cal 1 was written by games created before the South Carolina and South Dakota correction; changing their schedule mid-career would move an election a player already planned around, so they keep it.
const calLegacy=()=>!!(G&&G.cal===1);
function calOf(st){const lo=CAL_LOW4[st]?[4,CAL_LOW4[st]]:CAL_LOWODD.includes(st)?[2,"o"]:[2,"e"],up=calLegacy()&&CAL_LEG[st]?CAL_LEG[st]:CAL_UP2.includes(st)?[2,"e"]:CAL_UPALL[st]?[4,CAL_UPALL[st]]:[4,"s"],gv=CAL_GOV2.includes(st)?[2,"e"]:[4,CAL_GODD[st]||(CAL_GP.includes(st)?"p":"m")];return{lo,up,gv,odd:CAL_ODD.includes(st)}}
// the class (0 or 1) of a seat in a staggered chamber: fixed by the member's id and the state
// Untagged careers keep the class already implied by the current seat holder.
// Once that NPC seat changes hands, retain its class instead of recalculating from the new identity.
const calCls=(m,st)=>m&&(m.calClass===0||m.calClass===1)?m.calClass:(((m&&m.id)|0)+(st||G.home).charCodeAt(1))&1;
function calSeatClass(m,ch){if(!calOn()||(ch!=="SH"&&ch!=="SS"))return undefined;const c=calOf(G.home);return (ch==="SH"?c.lo:c.up)[1]==="s"?calCls(m,G.home):undefined}
// Transfer the calendar identity of the seat, not of its incoming occupant.
function retainSeatClass(target,source,ch){const sc=calSeatClass(source,ch);if(sc===undefined)delete target.calClass;else target.calClass=sc;return target}
const calPat=(p,yr,cls)=>p=="e"?yr%2==0:p=="m"?yr%4==2:p=="p"?yr%4==0:p=="o"?yr%2!=0:p=="o3"?yr%4==3:p=="o1"?yr%4==1:yr%2!=0?false:(cls==0?yr%4==0:yr%4==2);
// does this state hold any state-level election in the odd-numbered year yr? (federal races are never held in odd years)
const calOdd=(st,yr)=>{if(!calOn()||yr%2==0)return false;const c=calOf(st);return calPat(c.lo[1],yr,0)||calPat(c.up[1],yr,0)||calPat(c.gv[1],yr,0)};
// is this member's seat on the ballot in yr? (legacy calendar: House every even year, Senate in presidential years)
function seatUpC(st,ch,yr,m){if(!calOn())return ch=="SS"?yr%4==0:true;const c=calOf(st),p=ch=="SS"?c.up[1]:c.lo[1];const actual=m===G.me&&ch==="SS"&&G.off===3?(G.sen.find(x=>x.P)||m):m;return calPat(p,yr,calCls(actual,st))}
// does the chamber hold any election in yr?
function chUpC(st,ch,yr){if(!calOn())return ch=="SS"?yr%4==0:true;const c=calOf(st),p=ch=="SS"?c.up[1]:c.lo[1];return p=="s"?yr%2==0:calPat(p,yr,0)}
function govUpC(st,yr){if(!calOn())return yr%4==2;return calPat(calOf(st).gv[1],yr,0)}
const calTerm=(st,k)=>{if(!calOn())return null;const c=calOf(st),n=k=="seat"?c.lo[0]:k=="ss"?c.up[0]:k=="gov"?c.gv[0]:null;return n?(n==2?"Two":"Four")+"-year term":null};
// how the schedule reads to a player (also used by the handbook and the Elections screen)
function calNote(st){const c=calOf(st),w={e:"every even-numbered year",m:"in midterm years (2030, 2034, …)",p:"in presidential years (2028, 2032, …)",s:"in staggered halves, one class each even-numbered year",o:"every odd-numbered year",o3:"in the odd-numbered year before a presidential election (2027, 2031, …)",o1:"in the odd-numbered year after a presidential election (2029, 2033, …)"},y=n=>n+"-year";
 return`${sn(st)}: lower house ${y(c.lo[0])} terms, elected ${w[c.lo[1]]}; senate ${y(c.up[0])} terms, elected ${w[c.up[1]]}; governor ${y(c.gv[0])} terms, elected ${w[c.gv[1]]}.`+(c.odd?" Some of these offices are on the ballot in odd-numbered years, when no federal election is held.":"")}
// the next year (from the coming election) in which an office is on the ballot, or null within 12 years
function calNext(k,m,minYr){const y0=Math.max(NEXTY(),minYr||0);for(let y=y0;y<y0+12;y++){if(k=="seat"&&seatUpC(G.home,"SH",y,m||G.me)||k=="ss"&&seatUpC(G.home,"SS",y,m||G.me)||k=="gov"&&govUpC(G.home,y)||k=="ush"&&y%2==0||k=="pres"&&y%4==0||k=="uss"&&raceSeat("uss",y))return y}return null}
// the next election after the current one in which this office is on the ballot (used once the current race is over for the player)
function nextBallotYr(k){if(!calOn())return null;const y0=NEXTY()+1;return calNext(k,k=="seat"||k=="ss"?calSeatM(k,y0):null,y0)}
// ---- ballot access (docs/research/state-calendars.md): what a candidate files to appear on the ballot, by state and office
// sig: valid signatures that qualify a candidate; fee: filing fee in thousands of dollars that qualifies instead (or alone when sig is 0);
// v: 1 if the figure was read from a source, 0 if it is a typical value that has not been checked against the statute.
// Fees stated as a share of the office's salary (1 percent of a $174,000 House salary is $1,740) are converted into dollars.
const CAL_BA={
 TX:{seat:{sig:500,fee:.75,v:1},ss:{sig:1000,fee:1.25,v:1}},
 NH:{seat:{sig:0,fee:.002,v:1},ss:{sig:0,fee:.01,v:1},ush:{sig:0,fee:.05,v:1},uss:{sig:0,fee:.1,v:1}},
 IL:{seat:{sig:500,fee:0,v:0}},WA:{seat:{sig:580,fee:0,v:0}},
 FL:{seat:{sig:0,fee:1.782,v:1},ush:{sig:0,fee:10.44,v:1},uss:{sig:0,fee:10.44,v:1},gov:{sig:0,fee:8.484,v:1}},
 NC:{ush:{sig:0,fee:1.74,v:1},uss:{sig:0,fee:1.74,v:1}},
 KS:{ush:{sig:0,fee:1.74,v:1},uss:{sig:0,fee:1.74,v:1},gov:{sig:0,fee:2.17,v:1}},
 MT:{ush:{sig:0,fee:1.74,v:1}},WV:{ush:{sig:0,fee:1.74,v:1},uss:{sig:0,fee:1.74,v:1}},
 DE:{ush:{sig:0,fee:3.48,v:1},uss:{sig:0,fee:10.44,v:1},gov:{sig:0,fee:7.404,v:1}},
 ID:{ush:{sig:500,fee:.3,v:1}},CA:{gov:{sig:0,fee:4.919,v:1}},GA:{gov:{sig:0,fee:5.25,v:1}},AK:{uss:{sig:0,fee:.1,v:1}}},
 CAL_BAD={seat:{sig:100,fee:0,v:0},ss:{sig:150,fee:0,v:0},ush:{sig:0,fee:1.74,v:0},uss:{sig:0,fee:1.74,v:0},gov:{sig:0,fee:3.5,v:0},pres:{sig:0,fee:0,v:1}};
const balOf=(st,k)=>{const o=(CAL_BA[st]||{})[k||"seat"];return o||CAL_BAD[k||"seat"]||CAL_BAD.seat};
const balMon=f=>"$"+Math.round(f*1000).toLocaleString("en-US");
// signatures that qualify a candidate are kept apart from signatures on community petitions: only the first count toward the ballot
function balNeed(k){return balOf(G.home,k).sig||0}
function balText(k){const b=balOf(G.home,k),fee=b.fee?balMon(b.fee):"",sg=b.sig?b.sig+" valid petition signatures":"";
 return(b.sig&&b.fee?`${sg} or a ${fee} filing fee`:b.sig?sg:b.fee?`a ${fee} filing fee`:"no filing fee or petition")+(b.v?"":" (a typical figure; the statute has not yet been checked)")}
function balOk(have,k){const b=balOf(G.home,k);return b.sig>0&&have>=b.sig||b.fee>0&&G.cash>=b.fee}
