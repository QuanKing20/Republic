// Exact, single-match edits applied ONLY to the copy in the comparison build. Production files are never edited.
// Every `find` must occur exactly once or the build fails.
module.exports = [
 { file: "index.html", find: '<link rel="stylesheet" href="src/natview.css">', replace: '<link rel="stylesheet" href="src/natview.css">\n<link rel="stylesheet" href="src/ch56.css">' },
 { file: "index.html", find: '<script src="src/exview.js"></script>', replace: '<script src="src/exview.js"></script>\n<script src="src/raceview.js"></script>\n<script src="src/deskview.js"></script>' },
 // Settings are stored under their own key so the comparison build never reads or writes the production settings.
 { file: "src/menu.js", find: 'localStorage.getItem("rpsSet")', replace: 'localStorage.getItem("rpsSetCh56")' },
 { file: "src/menu.js", find: 'localStorage.setItem("rpsSet",JSON.stringify(ST))', replace: 'localStorage.setItem("rpsSetCh56",JSON.stringify(ST))' },
 { file: "src/menu.js", find: 'ex2:0,lg:0,nat:0};', replace: 'ex2:0,lg:0,nat:0,elx:0,ofx:0};' },
 { file: "src/menu.js", find: ' ${setRow("National screens (preview)"', replace: ' ${setRow("Elections screen (comparison build)","Redraw the Elections tab as a race board, a ballot-style standings sheet or a terrain desk. Original restores the standard screen at once.",`<select id="elx-view" aria-label="Elections screen" onchange="stSet(\'elx\',Number(this.value))">${RKN.map((s,i)=>`<option value="${i}" ${ST.elx===i?"selected":""}>${s}</option>`).join("")}</select>`)}\n ${setRow("Office screen (comparison build)","Redraw the Office tab as a triage desk, a day sheet or an authority board. Original restores the standard screen at once.",`<select id="ofx-view" aria-label="Office screen" onchange="stSet(\'ofx\',Number(this.value))">${DKN.map((s,i)=>`<option value="${i}" ${ST.ofx===i?"selected":""}>${s}</option>`).join("")}</select>`)}\n ${setRow("National screens (preview)"' },
 { file: "src/menu.js", find: 'if(typeof natOn==="function"&&natOn(tab))return"";if(ni===undefined)', replace: 'if(typeof natOn==="function"&&natOn(tab))return"";if(typeof rkOn==="function"&&tab==="Elections"&&rkOn())return"";if(typeof dkOn==="function"&&tab==="Office"&&dkOn()&&!dkCit())return"";if(ni===undefined)' },
 { file: "src/ui.js", find: 'V={Office:vOf,', replace: 'dk_=f=>typeof dkPick==="function"?dkPick(f):f,rk_=f=>typeof rkPick==="function"?rkPick(f):f,V={Office:dk_(vOf),' },
 { file: "src/ui.js", find: 'Elections:vE,', replace: 'Elections:rk_(vE),' },
];
