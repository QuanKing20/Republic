const C=require("/tmp/claude-0/s/083273308603/scratchpad/di173/tools/qa/content/coherence");
const pad=[{tag:"p",text:"The chamber is in session and the calendar is set for the spring, with two bills waiting on a chair."},{tag:"p",text:"Committee hearings begin on Tuesday, and the leadership has asked members to file amendments before the weekend so staff can prepare the summaries."},{tag:"p",text:"Local newspapers have started covering the budget fight, and several advocacy groups have scheduled meetings with members this month."}];
const cit={off:-1,cit:1,held:0},frm={off:-1,cit:0,held:1},sit={off:0,cit:0,held:1};
const mk=(id,screen,state,facts,text,expect)=>({id,screen,state,facts,blocks:[{tag:"p",text},...pad],expect});
const D=[ // paraphrases the rules' authors did not see: should be flagged
 mk("D1","Stories","citizen",cit,"Time to get back to the statehouse and win your old seat back.","career.never-held-comeback"),
 mk("D2","Stories","citizen",cit,"Voters remember your previous time in the legislature fondly.","career.never-held-comeback"),
 mk("D3","Office","citizen",cit,"Your rebuilding years begin now, and the party wants a new face.","career.never-held-comeback"),
 mk("D4","Office","former",frm,"As your district's member, you answer the constituents who write to you.","career.out-of-office-office-claim"),
 mk("D5","Office","former",frm,"You currently serve on the Finance Committee.","career.out-of-office-office-claim"),
 mk("D6","Office","legislator",sit,"You are not holding any office at the moment.","career.in-office-no-office-claim"),
 mk("D7","Press","citizen",cit,"Your name recognition stands at 38 percent.","number.unscoped-measure"),
 mk("D8","Press","citizen",cit,"Favorability 44%.","number.unscoped-measure"),
 mk("D9","Economy","legislator",sit,"Unemployment fell to null% while pay reached $NaNk.","text.placeholder"),
 mk("D10","Economy","legislator",sit,"The average wage is undefined this quarter.","text.placeholder"),
 mk("D11","Justice","legislator",sit,"No data.","content.empty-screen"),
];
const K=[ // legitimate counterparts and unrelated text: must stay unflagged
 mk("K1","Stories","former",frm,"Your comeback starts with the people who remember your record."),
 mk("K2","Stories","citizen",cit,"Nobody knows your name yet; start with the neighbours who sign your petition."),
 mk("K3","Office","former",frm,"You hold no office; the seat now belongs to your successor."),
 mk("K4","Office","legislator",sit,"You represent the Fourth District and your constituents write about transit."),
 mk("K5","Press","citizen",cit,"Name recognition: 38% of district voters (n=600, margin 4 points)."),
 mk("K6","Economy","legislator",sit,"Unemployment is 4.2% and average pay is $61.5k."),
 mk("K7","Press","legislator",sit,"Job approval: 52% of state voters in the March poll."),
 mk("K8","Stories","citizen",cit,"The filing deadline is in March; collect signatures from registered voters."),
 mk("K9","Office","former",frm,"The newspaper recalled that you returned to private life after the 2028 loss."),
 mk("K10","Economy","legislator",sit,"Revenue is down 1.8% and the reserve fund covers two quarters of spending."),
];
let tp=0,fp=0;for(const d of D){const got=C.checkScreen(d).map(x=>x.check),ok=got.includes(d.expect);tp+=ok;console.log(d.id,ok?"found":"MISSED",ok?"":JSON.stringify(got))}
for(const k of K){const got=C.checkScreen(k).map(x=>x.check);fp+=got.length>0;console.log(k.id,got.length?"FLAGGED "+JSON.stringify(got):"clean")}
console.log({defects:D.length,found:tp,clean:K.length,falsePositives:fp});
