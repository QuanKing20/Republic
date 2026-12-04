"use strict";
// State election calendars (docs/research/state-calendars.md): how long legislators and governors serve in each state, and in which years their seats are up.
// New games use these schedules (`G.cal`); older saves keep the original calendar so a career in progress never has its election moved.
// Patterns: "e" every even year (all seats), "m" all seats in midterm years (year % 4 == 2), "p" all seats in presidential years (year % 4 == 0),
// "s" staggered: half the seats each even year, in two classes fixed for each seat.
const CAL_LOW4={AL:"m",MD:"m",LA:"m",MS:"m",ND:"s"},                 // lower houses with four-year terms (Ballotpedia: AL, LA, MD, MS, ND)
 CAL_UP2="AZ CT GA ID ME MA NH NY NC RI SC VT".split(" "),            // senates with two-year terms
 CAL_UPALL={AL:"m",MD:"m",MI:"m",LA:"m",MS:"m",VA:"m",NJ:"m"},       // senates elected all at once; LA, MS, VA and NJ really vote in odd years (see the note)
 CAL_GP="DE IN MO MT NH NC ND UT VT WA WV".split(" "),                // governors elected in presidential years
 CAL_GOV2=["NH","VT"],                                                 // two-year governors
 CAL_ODD=["KY","LA","MS","NJ","VA"];                                   // states that hold some state elections in odd years; the game keeps them on the even-year cycle
const calOn=()=>!!(G&&G.cal);
function calOf(st){const lo=CAL_LOW4[st]?[4,CAL_LOW4[st]]:[2,"e"],up=CAL_UP2.includes(st)?[2,"e"]:CAL_UPALL[st]?[4,CAL_UPALL[st]]:[4,"s"],gv=CAL_GOV2.includes(st)?[2,"e"]:[4,CAL_GP.includes(st)?"p":"m"];return{lo,up,gv,odd:CAL_ODD.includes(st)}}
// the class (0 or 1) of a seat in a staggered chamber: fixed by the member's id and the state
const calCls=(m,st)=>(((m&&m.id)|0)+(st||G.home).charCodeAt(1))&1;
const calPat=(p,yr,cls)=>p=="e"?yr%2==0:p=="m"?yr%4==2:p=="p"?yr%4==0:(cls==0?yr%4==0:yr%4==2);
// is this member's seat on the ballot in yr? (legacy calendar: House every even year, Senate in presidential years)
function seatUpC(st,ch,yr,m){if(!calOn())return ch=="SS"?yr%4==0:true;const c=calOf(st),p=ch=="SS"?c.up[1]:c.lo[1];return calPat(p,yr,calCls(m,st))}
// does the chamber hold any election in yr?
function chUpC(st,ch,yr){if(!calOn())return ch=="SS"?yr%4==0:true;const c=calOf(st),p=ch=="SS"?c.up[1]:c.lo[1];return p=="s"?yr%2==0:calPat(p,yr,0)}
function govUpC(st,yr){if(!calOn())return yr%4==2;const p=calOf(st).gv[1];return p=="e"?yr%2==0:calPat(p,yr,0)}
const calTerm=(st,k)=>{if(!calOn())return null;const c=calOf(st),n=k=="seat"?c.lo[0]:k=="ss"?c.up[0]:k=="gov"?c.gv[0]:null;return n?(n==2?"Two":"Four")+"-year term":null};
// how the schedule reads to a player (also used by the handbook and the Elections screen)
function calNote(st){const c=calOf(st),w={e:"every even-numbered year",m:"in midterm years (2030, 2034, …)",p:"in presidential years (2028, 2032, …)",s:"in staggered halves, one class each even-numbered year"},y=n=>n+"-year";
 return`${sn(st)}: lower house ${y(c.lo[0])} terms, elected ${w[c.lo[1]]}; senate ${y(c.up[0])} terms, elected ${w[c.up[1]]}; governor ${y(c.gv[0])} terms, elected ${w[c.gv[1]]}.`+(c.odd?" In reality some of these offices are on the ballot in odd-numbered years; the game holds them on the even-year cycle.":"")}
// the next year (from the coming election) in which an office is on the ballot, or null within 12 years
function calNext(k,m){const y0=NEXTY();for(let y=y0;y<y0+12;y+=2){if(k=="seat"&&seatUpC(G.home,"SH",y,m||G.me)||k=="ss"&&seatUpC(G.home,"SS",y,m||G.me)||k=="gov"&&govUpC(G.home,y)||k=="ush"&&y%2==0||k=="pres"&&y%4==0||k=="uss"&&raceSeat("uss",y))return y}return null}
// ---- ballot access for a first-time candidate for the lower house of the home state (docs/research/state-calendars.md)
// sig: valid signatures that qualify the candidate; fee: filing fee in thousands of dollars that qualifies instead (or alone when sig is 0). v: 1 if read from a source.
const CAL_BAL={TX:{sig:500,fee:.75,v:1},NH:{sig:0,fee:.002,v:1},IL:{sig:500,fee:0,v:1},WA:{sig:580,fee:0,v:0}},CAL_BALD={sig:100,fee:0,v:0};
const balOf=st=>CAL_BAL[st]||CAL_BALD;
// signatures that qualify a candidate are kept apart from signatures on community petitions: only the first count toward the ballot
function balNeed(){const b=balOf(G.home);return b.sig||0}
function balText(){const b=balOf(G.home),fee=b.fee?"$"+Math.round(b.fee*1000).toLocaleString():"",sg=b.sig?b.sig+" valid petition signatures":"";
 return(b.sig&&b.fee?`${sg} or a ${fee} filing fee`:b.sig?sg:`a ${fee} filing fee`)+(b.v?"":" (approximate; the exact figure has not yet been verified against the statute)")}
function balOk(have){const b=balOf(G.home);return b.sig>0&&have>=b.sig||b.fee>0&&G.cash>=b.fee}
