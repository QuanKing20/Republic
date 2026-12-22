"use strict";
const RAW="AL:5.1:-26,AK:.7:-10,AZ:7.3:-.3,AR:3:-28,CA:39:29,CO:5.8:13,CT:3.6:20,DE:1:19,FL:22:-3,GA:11:.2,HI:1.4:29,ID:1.9:-31,IL:12.6:17,IN:6.8:-16,IA:3.2:-8,KS:2.9:-15,KY:4.5:-26,LA:4.6:-19,ME:1.4:9,MD:6.2:33,MA:7:33,MI:10:2.8,MN:5.7:7,MS:2.9:-17,MO:6.2:-15,MT:1.1:-16,NE:2:-19,NV:3.1:2.4,NH:1.4:7,NJ:9.3:16,NM:2.1:11,NY:19.6:23,NC:10.5:-1.3,ND:.8:-33,OH:11.8:-8,OK:4:-33,OR:4.2:16,PA:13:1.2,RI:1.1:21,SC:5.2:-12,SD:.9:-26,TN:7:-23,TX:29.5:-5.6,UT:3.3:-20,VT:.65:35,VA:8.6:10,WA:7.7:19,WV:1.8:-39,WI:5.9:.6,WY:.58:-43";
const GRID=["AK . . . . . . . . . ME",". . . . . . . . . VT NH","WA ID MT ND MN IL WI MI NY RI MA","OR NV WY SD IA IN OH PA NJ CT .","CA UT CO NE MO KY WV VA MD DE .",". AZ NM KS AR TN NC SC . . .",". . . OK LA MS AL GA . . .","HI . . TX . . . . FL . ."].map(r=>r.split(" "));
const CATS={edu:"education",hlt:"healthcare",inf:"infrastructure",wel:"welfare",hou:"housing"},SH={edu:.3,hlt:.28,inf:.14,wel:.14,hou:.02},TX={corp:"corporate",inc:"income",sal:"sales",prop:"property"},RF={inc:.55,sal:.38,corp:.12,prop:1.2};
const CK={edu:/\b(educat\w*|schools?|universit\w*|college\w*)/,hlt:/\b(health\w*|medicaid|medicare|hospitals?|clinics?)/,inf:/\b(roads?|infrastructure|transit|bridges?|broadband|highways?)\b/,wel:/\b(welfare|cash assist\w*|benefits?|food assist\w*|food stamps|income support)\b/,hou:/\b(housing|rent|rental)\b/};
const FN="Alex Jordan Casey Morgan Riley Taylor Dana Chris Sam Pat Lee Robin Jamie Avery Quinn Devon Marcus Elena Tomas Priya Grace Omar Hannah Luis Nora Jerome Carmen Walter Ingrid Felix Maya Dwight Rosa Harold Tamika Gus Leah Victor Imani Ray Celeste Boris Ada Calvin Noor Silas Wendy Andre Lila Mateo Joan Kofi Beth Raul Yasmin Cliff Opal Hugo Thea Stan Marisol Dev Frances".split(" "),LN="Walker Nguyen Garcia Hughes Patel Brooks Okafor Schmidt Rossi Kim Larsen Murphy Reyes Shaw Dunn Voss Cole Hart Banks Moreno Alvarez Bennett Castillo Delgado Ellison Foster Gallagher Hayes Ibarra Jensen Kowalski Lindqvist Mahoney Novak Ortega Pruitt Quigley Ramirez Sutter Tran Underhill Vasquez Whitfield Yoder Zimmer Abbott Barlow Carver Dietrich Espinoza Fitzgerald Gomez Holloway Iverson Jablonski Keane Lombardi Mbeki Nakamura Osei Petrov Ruiz Sandoval Thatcher Ulrich Vance Wozniak Xiong Yamada Zielinski".split(" ");
// Real state legislature sizes [lower house, upper house]; Nebraska is unicameral (49).
const SIZES={AL:[105,35],AK:[40,20],AZ:[60,30],AR:[100,35],CA:[80,40],CO:[65,35],CT:[151,36],DE:[41,21],FL:[120,40],GA:[180,56],HI:[51,25],ID:[70,35],IL:[118,59],IN:[100,50],IA:[100,50],KS:[125,40],KY:[100,38],LA:[105,39],ME:[151,35],MD:[141,47],MA:[160,40],MI:[110,38],MN:[134,67],MS:[122,52],MO:[163,34],MT:[100,50],NE:[49,0],NV:[42,21],NH:[400,24],NJ:[80,40],NM:[70,42],NY:[150,63],NC:[120,50],ND:[94,47],OH:[99,33],OK:[101,48],OR:[60,30],PA:[203,50],RI:[75,38],SC:[124,46],SD:[70,35],TN:[99,33],TX:[150,31],UT:[75,29],VT:[150,30],VA:[100,40],WA:[98,49],WV:[100,34],WI:[99,33],WY:[62,30]};
// Occupations give legislators a background, a district concern (cat) and an interest-group tie.
const JOBS=[["retired teacher","edu","tea"],["school principal","edu","tea"],["nurse practitioner","hlt","hos"],["hospital administrator","hlt","hos"],["union electrician","inf","lab"],["labor organizer","wel","lab"],["small-business owner","inf","cha"],["community banker","inf","cha"],["real-estate broker","hou","rea"],["homebuilder","hou","rea"],["tenant lawyer","hou","ten"],["social worker","wel","ten"],["county accountant","inf","tpa"],["radio host","edu","tpa"],["retired firefighter","hlt","sen"],["pharmacist","hlt","sen"],["attorney","wel","cha"],["farm co-op manager","inf","tpa"]];
const GROUPS=[["tea","Teachers’ Union"],["lab","Labor Federation"],["cha","Chamber of Commerce"],["rea","Realtors & Builders"],["tpa","Taxpayers Association"],["hos","Hospital & Health Alliance"],["sen","Seniors’ Alliance"],["ten","Tenants Union"]];
const FACS={prg:["Progressive Caucus","D"],mnd:["Mainstream Democrats","D"],bld:["Blue Dog Coalition","D"],frd:["Freedom Caucus","R"],mnr:["Mainstream Republicans","R"],mod:["Moderate Republicans","R"]};
function careerBackground(b,age){
 if(age>=23)return b;
 const job=({teacher:"school tutor",organizer:"student organizer",owner:"small-business founder",broker:"housing intern",nurse:"healthcare aide",cpa:"bookkeeping assistant",advocate:"tenant activist"})[b.id]||b.job;
 return {...b,n:job[0].toUpperCase()+job.slice(1),job};
}
const BGS=[
 {id:"teacher",n:"Public school teacher",job:"public school teacher",d:"The Teachers’ Union trusts you, and you are credible on education.",g:{tea:22,lab:6},x:"edu"},
 {id:"organizer",n:"Labor organizer",job:"labor organizer",d:"Unions back you, and you speak with authority on wages and welfare.",g:{lab:22,ten:8},x:"wel"},
 {id:"owner",n:"Small-business owner",job:"small-business owner",d:"The Chamber of Commerce is friendly, and you know what keeps a payroll running.",g:{cha:20,tpa:6},x:"inf"},
 {id:"broker",n:"Real-estate developer",job:"real-estate developer",d:"Builders and realtors are in your corner; housing is your field.",g:{rea:22,cha:6},x:"hou"},
 {id:"nurse",n:"Nurse and hospital manager",job:"nurse and hospital manager",d:"Hospitals and seniors’ groups respect you; healthcare is your field.",g:{hos:22,sen:6},x:"hlt"},
 {id:"cpa",n:"Accountant and auditor",job:"accountant",d:"The Taxpayers Association vouches for you, and numbers are your authority.",g:{tpa:22,cha:6},x:"inf"},
 {id:"advocate",n:"Tenant advocate",job:"tenant advocate",d:"Renters’ groups and seniors know your name; you know housing and welfare.",g:{ten:22,sen:6},x:"hou"}
];
// ---- political geography (M11). REAL baseline: approximate share of each state's people living in urban areas (US Census 2020, rounded).
// GENERATED fiction: district names, exact leans, local priorities and demographics are invented for the game, shaped by these real tendencies.
const URB={AL:59,AK:66,AZ:90,AR:56,CA:95,CO:86,CT:88,DE:83,FL:91,GA:75,HI:92,ID:70,IL:88,IN:72,IA:64,KS:74,KY:58,LA:73,ME:39,MD:87,MA:92,MI:75,MN:73,MS:49,MO:71,MT:56,NE:73,NV:94,NH:61,NJ:94,NM:77,NY:88,NC:66,ND:56,OH:78,OK:66,OR:81,PA:78,RI:91,SC:67,SD:57,TN:67,TX:85,UT:90,VT:39,VA:76,WA:84,WV:49,WI:70,WY:65};
// archetypes: off = lean offset in points toward Democrats before calibration, tr = realignment drift per two-year cycle, ind = likely industries (IND indexes)
const DK=[{k:"core",n:"urban core",off:34,tr:.1,inc:.92,pri:["hou","wel","hlt"],ind:[4,5,6,7],dem:"young renters, immigrants and long-time residents",nm:["Riverside","Old Market","Union Square","Harbor Ward","Midtown"]},
 {k:"inner",n:"inner suburbs",off:12,tr:.9,inc:1.12,pri:["edu","hou","hlt"],ind:[5,6,4],dem:"professionals, teachers and young families",nm:["Maple Heights","Elm Park","College Hill","Parkview","Lakeside"]},
 {k:"outer",n:"outer suburbs",off:-9,tr:.7,inc:1.15,pri:["edu","inf","hou"],ind:[2,3,6],dem:"commuting families and new homeowners",nm:["Cedar Ridge","Fox Run","Stonebrook","Willow Creek","Highland Green"]},
 {k:"town",n:"small cities and college towns",off:2,tr:-.5,inc:.88,pri:["wel","hlt","inf"],ind:[1,3,6],dem:"working households, students and retirees",nm:["Millbrook","Ashford","Granite Falls","Canton","Pine Bluff"]},
 {k:"farm",n:"farm country",off:-30,tr:-1.1,inc:.84,pri:["inf","hlt","edu"],ind:[0,1],dem:"farm families, small-town workers and an aging population",nm:["Prairie County","Red Hill","Oak Valley","Dry Fork","the Bottomlands"]},
 {k:"resort",n:"retirement and resort communities",off:-12,tr:-.2,inc:1.0,pri:["hlt","hou","inf"],ind:[7,2],dem:"retirees, seasonal workers and second-home owners",nm:["Sandy Point","Lake Haven","Pelican Bay","Summit Springs","Eagle Shore"]}];
const DSIG=28; // spread of district leans around the state lean: calibrated so chambers resemble real ones (AL House ~ 75% R, CA Senate ~ 80% D), not 100%
// VETO OVERRIDE AND PASSAGE RULES BY STATE (docs/research/legislative-procedure.md).
// OVR[state] = [numerator, denominator, basis]; basis "e" = members elected to each chamber, "p" = members present and voting with a quorum.
// Default is two-thirds of members elected. Majority of members elected: AL AR IN KY TN WV. Three-fifths: DE IL MD NE OH (elected); NC RI (present).
const OVR={AL:[1,2,"e"],AR:[1,2,"e"],IN:[1,2,"e"],KY:[1,2,"e"],TN:[1,2,"e"],WV:[1,2,"e"],DE:[3,5,"e"],IL:[3,5,"e"],MD:[3,5,"e"],NE:[3,5,"e"],OH:[3,5,"e"],NC:[3,5,"p"],RI:[3,5,"p"]};
// States whose constitution passes a bill by a majority of members PRESENT (with a quorum); every other state needs a majority of members elected.
const PASSP={NM:1,WI:1};
