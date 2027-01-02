P='html'+'[data-graphics-sprint="1"]'*3+' body .shell #main-content#main-content'
def A(s,n=40): return P+f'[data-screen="{s}"]:is(main,'+'#_'*n+')'
SH='@media(max-height:780px){'
c='/* The place a page stands in, across the whole window (back.js, tools/scenes/wide.js). Linked last. */\n'
c+=A('Office')+'.bk-on{isolation:isolate;background:#1d120b!important;'+'''
  & >.bk{position:absolute!important;inset:0!important;z-index:-1!important;overflow:hidden;pointer-events:none;display:block!important;margin:0!important;padding:0!important;width:auto!important;max-width:none!important}
  & .bk-wall{position:absolute;left:0;right:0;top:0;height:var(--edge,140px);background:#1b2a28 right bottom/cover no-repeat}
  & .bk-wall::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#0c1219ee 0,#0c1219d1 32%,#0c1219b8 48%,#0c121900 66%),linear-gradient(180deg,#0c121940,#0c121900 40%)}
  & .bk-top{position:absolute;left:0;right:0;top:var(--edge,140px);bottom:0;background:#24150c 0 0/100% 1100px no-repeat}
  & .bk-top::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#ffdf9e59 0,#ffdf9e00 60px),radial-gradient(900px 560px at 96% 0,#ffc46b6b,#ffc46b00 75%),linear-gradient(75deg,#0a0503b8 0,#0a050300 60%)}
  & .bk-top::after{content:"";position:absolute;inset:0 0 auto;height:3px;background:#c98f55}
  & .dk-hero>.office-head-figs{margin-right:auto!important;margin-left:26px!important}
  & .dk-hero>.office-head-copy{max-width:620px!important}
  & .dk-hero{background:none!important;border:0!important;box-shadow:none!important;overflow:visible!important}
  & .dk-hero>img.scene-paint{display:none!important}
  /* the list of what waits: a leather folder on the desk */
  & .dk-list{background:linear-gradient(160deg,#173a3d,#0f2a2f 60%,#0b2126)!important;border:0!important;border-radius:5px!important;outline:1px solid #d9b45f59;outline-offset:-7px;box-shadow:0 1px 0 #3d6c6b inset,0 16px 26px -8px #000b,0 3px 6px #0008!important}
  & .dk-brief{background:linear-gradient(160deg,#173a3d,#0f2a2f)!important;border:0!important;border-radius:5px!important;box-shadow:0 14px 24px -8px #000b!important}
  & .dk-q.on{color:#1b2430!important;background:#f0e6cf!important;border-color:#f0e6cf!important;border-radius:3px!important;box-shadow:0 8px 14px -5px #000a!important}
  & .dk-q.on :is(b,span,small,em,strong){color:#1b2430!important}
  & .dk-q.on .dk-tag,& .dk-q.on small:first-child{color:#7a4a00!important}
  & .dk-list{top:0!important;position:relative!important}
  & .dk-list::before{content:"";position:absolute;left:16px;top:-9px;width:118px;height:10px;border-radius:5px 7px 0 0;background:#1d4649;box-shadow:0 1px 0 #4b7c79 inset}
  & .dk-list::after{content:"";position:absolute;z-index:-1;inset:8px -5px -5px 6px;border-radius:3px;background:#d9ccac;box-shadow:0 10px 20px -6px #000b}
  /* yes and no are the two heavy keys on the paper; what follows is printed under them */
  & .dk-read :is(.bk-yes,.bk-no){background:none!important;border:0!important;box-shadow:none!important;overflow:visible!important}
  & .dk-read :is(.bk-yes,.bk-no)>button{min-height:62px!important;margin:0!important;width:100%!important;font:500 25px/1.1 var(--serif)!important;letter-spacing:.01em!important;color:#fffaf0!important;border:0!important;border-radius:5px!important;padding:12px 20px 15px!important;box-shadow:0 -5px 0 #0000003d inset,0 1px 0 #ffffff4d inset,0 9px 16px -6px #000a!important;transition:transform .08s ease-out}
  & .dk-read .bk-yes>button{background:#23694a!important} & .dk-read .bk-yes>button:hover{background:#2b7c58!important}
  & .dk-read .bk-no>button{background:#8c2f2c!important} & .dk-read .bk-no>button:hover{background:#a33a35!important}
  & .dk-read :is(.bk-yes,.bk-no)>button:active{transform:translateY(3px)}
  /* the other answers: slips of paper laid on the sheet, the act in the same hand as the headline */
  & .dk-read .chx:not(.bk-yes,.bk-no):has(>button){border:0!important;border-radius:3px!important;background:#fffaf0!important;box-shadow:0 10px 16px -8px #000a,0 1px 3px #0006!important}
  & .dk-read .chx:not(.bk-yes,.bk-no)>button{font:500 20px/1.2 var(--serif)!important;border-radius:3px!important}
  & .dk-read:not(:has(>.bst-p)) .dk-kick{color:#7a4a00!important}
  & .dk-read>.sgn{background:#fffaf0!important;border:0!important;border-radius:3px!important;box-shadow:0 1px 3px #0006!important}
  /* the matter being read: paper on the desk, the picture lying beside it */
  & .dk-read.dk-staged{position:relative;isolation:isolate;background:none!important;box-shadow:none!important;border:0!important}
  & .dk-read{border-radius:2px!important}
  & .dk-read.dk-staged::before{content:"";position:absolute;z-index:-1;inset:0 0 0 0;border-radius:2px;background:radial-gradient(760px 420px at 100% 0,#ffcf7d73,#ffcf7d00 72%),linear-gradient(200deg,#0000 55%,#2a160a2e),#eee3ca url("../assets/scenes/wide-paper.webp") 0 0/900px auto;box-shadow:-14px 26px 34px -14px #000d,0 3px 8px #0009}
  & .dk-read.dk-staged>.bst-p{box-shadow:0 18px 28px -10px #000d,0 3px 7px #0009!important}
}
'''
c+='@media(min-width:1300px){'+A('Office')+'''.bk-on{
  & .dk-read.dk-staged:has(>.bst-p)::before{left:252px}
  & .dk-read.dk-staged:has(>.bst-p)::after{content:""!important;position:absolute!important;z-index:-1;left:14px;top:404px;width:214px;height:clamp(0px,(100% - 498px)*999,94px);background:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20220%2096%22%3E%3Cg%20transform%3D%22rotate%28-13%20110%2048%29%22%3E%3Cpath%20d%3D%22M10%2058l190%206%208%206-196-6z%22%20fill%3D%22%23000%22%20opacity%3D%22.4%22/%3E%3Cpath%20d%3D%22M6%2046l30-9v18z%22%20fill%3D%22%23d9b45f%22/%3E%3Cpath%20d%3D%22M6%2046l30%200v9z%22%20fill%3D%22%238d6527%22/%3E%3Cpath%20d%3D%22M36%2035h66v22H36z%22%20fill%3D%22%231c4b4a%22/%3E%3Cpath%20d%3D%22M36%2048h66v9H36z%22%20fill%3D%22%23123433%22/%3E%3Cpath%20d%3D%22M100%2032h8v28h-8z%22%20fill%3D%22%23e3c06c%22/%3E%3Cpath%20d%3D%22M108%2033h86q14%200%2014%2013t-14%2013h-86z%22%20fill%3D%22%231f5553%22/%3E%3Cpath%20d%3D%22M108%2048h100q-2%2011-14%2011h-86z%22%20fill%3D%22%23143b3a%22/%3E%3Cpath%20d%3D%22M112%2037h74%22%20stroke%3D%22%238fc2b4%22%20stroke-width%3D%223%22/%3E%3Cpath%20d%3D%22M130%2029h70v6h-70z%22%20fill%3D%22%23e3c06c%22/%3E%3Cpath%20d%3D%22M130%2029h9v12h-9z%22%20fill%3D%22%23b98a34%22/%3E%3C/g%3E%3C/svg%3E") center/contain no-repeat!important}
  & .dk-id.dk-hero{grid-template-columns:78px minmax(0,490px) max-content!important;justify-content:start!important}
  & .dk-id.dk-hero>.dk-id-t{max-width:none!important}
  & .dk-id.dk-hero>.office-head-figs:is(*,:not(:has(>:nth-child(2)))){margin:0 0 0 24px!important;justify-self:start!important}
  & .dk-read.dk-staged>.bst-p{transform:rotate(-1.6deg);margin-left:-12px!important}
}}
'''

# every other page
ALL=':is([data-screen="Energy"],[data-screen="Justice"],[data-screen="Courts"],[data-screen="Economy"],[data-screen="Executive"],[data-screen="Elections"],[data-screen="Laws"],[data-screen="Draft"],[data-screen="State"],[data-screen="News"])'
def Q(n=40): return P+ALL+':is(main,'+'#_'*n+')'
PAPER='background:#f0e6cf url("../assets/scenes/wide-paper.webp") 0 0/900px auto!important;box-shadow:0 16px 28px -10px #000c,0 3px 8px #0008!important;border:0!important;border-radius:3px!important'
c+=Q()+""".bk-on{isolation:isolate;position:relative!important;background:#0c1420!important;
  & >.bk{position:absolute!important;inset:0!important;z-index:-1!important;overflow:hidden;pointer-events:none;display:block!important;margin:0!important;padding:0!important;width:auto!important;max-width:none!important}
  & .bk-pic{position:absolute;left:0;right:0;top:0;height:min(var(--edge,620px),900px);background:#0c1420 right top/cover no-repeat}
  & .bk-pic::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#0a1220e6 0,#0a1220bd 34%,#0a12202e 58%,#0a122000 66%),linear-gradient(180deg,#0a122000 58%,#0c1420 100%)}
  & .bk-wall{position:absolute;left:0;right:0;top:0;height:var(--edge,140px);background:#1b2a28 right bottom/cover no-repeat}
  & .bk-wall::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#0c1219ee 0,#0c1219c9 32%,#0c12194d 54%,#0c121900 66%)}
  & .bk-top{position:absolute;left:0;right:0;top:var(--edge,140px);bottom:0;background:#24150c 0 0/100% 1100px no-repeat}
  & .bk-top::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#ffdf9e59 0,#ffdf9e00 60px),radial-gradient(900px 560px at 96% 0,#ffc46b6b,#ffc46b00 75%),linear-gradient(75deg,#0a0503b8 0,#0a050300 60%)}
  & .bk-top::after{content:"";position:absolute;inset:0 0 auto;height:3px;background:#c98f55}
  & >header.scene{background:none!important;border:0!important}
  & .xhero{background:none!important} & .xhero>img.scene-paint{display:none!important}
  & h2,& h3{text-wrap:balance}
}
"""
# Energy
c+=A('Energy')+""".bk-on{
  & .ch76-lead h3{max-width:17em!important;line-height:1.1!important}
  & .ch76-act .en-all{background:#101a26e8!important}
  & .ch76-stack{"""+PAPER+""";padding:14px 14px 12px!important}
  & .ch76-sbar{height:214px!important;gap:0!important;border:0!important;border-radius:0!important;overflow:hidden;background:linear-gradient(180deg,#27425f 0,#6d5a72 42%,#e39a62 74%,#f0b876 77%)!important}
  & .ch76-seg.bk-drawn{position:relative;height:100%!important;background:none!important;box-shadow:inset -2px 0 0 #f0e6cf;border-radius:0!important;overflow:hidden;display:block!important}
  & .ch76-seg.bk-drawn:not(:has(>b)){border-bottom:0!important;background:linear-gradient(#0000 76%,var(--line) 76% 79%,#16202e 79%)!important}
  & .bk-src{position:absolute;inset:0;background:0 bottom/auto 100% repeat-x}
  & .ch76-seg.bk-drawn>b{position:absolute!important;left:0;right:0;bottom:7px;text-align:center;color:#fff6e2!important;font-size:19px!important;text-shadow:none!important;white-space:nowrap}
  & .ch76-lead h3{text-shadow:0 2px 14px #0a1220}
  & .ch76-lead p{text-shadow:0 1px 8px #0a1220;font-size:18px!important}
  /* what is being built: the engineer's blueprint */
  & .bk-blue{background:linear-gradient(#ffffff0f 1px,#0000 1px) 0 0/100% 24px,linear-gradient(90deg,#ffffff0f 1px,#0000 1px) 0 0/24px 100%,linear-gradient(160deg,#1f5382,#173f68)!important;border:0!important;border-radius:3px!important;outline:1.5px solid #cfe3f34d;outline-offset:-8px;box-shadow:0 14px 24px -10px #000b!important}
  & .bk-blue .cpe-track{background:none!important;border:1.5px dashed #cfe3f38c;height:12px!important}
  & .ch76-legend li{align-items:center!important} & .ch76-legend .bk-keypic{width:64px!important;height:40px!important;background-color:#6d5a72!important;background-position:center 118%!important;background-size:auto 52px!important;background-repeat:repeat-x!important;border-radius:2px!important;border:0!important}
  & .bk-blue{position:relative} & .bk-plan{display:none}
}
"""
# Justice
c+=A('Justice')+""".bk-on{
  & .cpj-hundred svg .bk-tally{fill:none!important;stroke:#1c3a5c;stroke-width:4.600;stroke-linecap:round} & .cpj-hundred svg .bk-tally.off{stroke:#c0ad84;stroke-width:3} & .cpj-hundred svg .bk-tally.over{stroke:#9c2b26}
  & .bk-pic{background-size:113% auto;background-position:right 0 top}
  & .cpj-hundred svg [fill="#d9ceb5"],& .cpj-hundred svg [opacity]{fill:#b3a37f!important}
  & .cp-justice{background:none!important;border:0!important;box-shadow:none!important;padding-left:0!important;padding-right:0!important}
  & .cpj-weak h2{font-size:clamp(38px,3.3vw,58px)!important;line-height:1.06!important;text-shadow:0 2px 14px #0a1220!important}
  & .cpj-weak p,& .cpj-do small{text-shadow:0 1px 8px #0a1220!important}
  & .cpj-hundred{position:relative;"""+PAPER+""";align-self:end;margin-bottom:-74px!important;padding-bottom:66px!important;transform:rotate(1deg);clip-path:polygon(0 .6%,31% 0,62% .8%,100% .2%,99.6% 48%,100% 100%,66% 99.2%,36% 100%,.3% 99.3%,.5% 52%)}
  & .cpj-hundred-x::before{content:"";position:absolute;left:50%;top:8px;width:13px;height:13px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ef8f7d,#9c2b26 62%);box-shadow:3px 5px 4px #0006}
  /* the case file: a manila folder, the sheet in it, and the strained figures stamped */
  & .cpj-row.bk-file{position:relative;isolation:isolate;display:grid!important;align-items:start!important;margin-top:20px!important;padding:30px 34px 30px 30px!important;background:none!important;border:0!important;box-shadow:none!important}
  & .cpj-row .bk-folder{position:absolute!important;z-index:-1;inset:0 -12px 0 -12px;display:block!important;padding:0!important;margin:0!important;border:0!important;background:none!important}
  & .cpj-row .bk-back{filter:drop-shadow(0 16px 16px #000a)} & .cpj-row .bk-under{inset:8px 0 10px} & .cpj-row .bk-over>svg:first-child{filter:none}
  & .cpj-row .bk-folder>svg:first-child{position:absolute;inset:0;width:100%;height:100%} & .cpj-row .bk-clip{position:absolute;right:46px;top:-15px;width:26px;height:64px;transform:rotate(9deg)}
  @media(max-width:999px){& .cpj-row .bk-over{display:none!important}}
  @media(min-width:1000px){
    & .cpj-row>.cpj-arr{display:none!important}
    /* the ordinary three are record lines on the sheet beneath; the sheet on top belongs to the trouble */
    & .cpj-row>.cpj-s:nth-child(-n+5){grid-column:1;display:grid!important;grid-template-columns:132px 92px minmax(0,1fr)!important;align-content:center;align-items:baseline;gap:0 14px!important;border:0!important;padding:5px 26px 6px 0!important;border-bottom:1px solid #8a7b5c66!important}
    & .cpj-row>.cpj-s:nth-child(5){border-bottom:0!important}
    & .cpj-row>.cpj-s:nth-child(-n+5)>small{grid-area:1/1/3/2;font-size:16px!important;align-self:center} & .cpj-row>.cpj-s:nth-child(-n+5)>b{grid-area:1/2/3/3;font-size:31px!important;align-self:center;text-align:right} & .cpj-row>.cpj-s:nth-child(-n+5)>span{grid-area:1/3;color:#1b2430!important} & .cpj-row>.cpj-s:nth-child(-n+5)>em{grid-area:2/3}
    & .cpj-row>.cpj-s:nth-child(1){grid-row:1} & .cpj-row>.cpj-s:nth-child(3){grid-row:2} & .cpj-row>.cpj-s:nth-child(5){grid-row:3}
    & .cpj-row>.cpj-s:nth-child(7){grid-area:1/2/4/3;border-left:0!important;padding-left:30px!important} & .cpj-row>.cpj-s:nth-child(9){grid-area:1/3/4/4}
    & .cpj-row>:is(.bk-under,.bk-over){position:relative!important;inset:auto!important;align-self:stretch} & .cpj-row>.bk-under{grid-area:1/1/4/2;margin:-18px -14px -16px -20px!important} & .cpj-row>.bk-over{grid-area:1/2/4/4;margin:-22px -22px -20px -2px!important}
    & .cpj-row>.bk-told{display:grid!important;grid-template-columns:auto minmax(0,1fr)!important;gap:2px 12px!important;align-content:start;align-items:center} & .cpj-row>.bk-told>small{grid-column:1/-1} & .cpj-row>.bk-told>b{font-size:40px!important;grid-area:2/1} & .cpj-row>.bk-told>em{grid-area:2/2;font:500 15px/1.25 var(--sans)!important;color:#1b2430!important} & .cpj-row>.bk-told>span{grid-area:3/1/4/3}
  }
  & .cpj-row.bk-file::before{content:"Case file";position:absolute;z-index:-2;left:600px;top:-22px;width:190px;height:34px;border-radius:9px 11px 0 0;background:linear-gradient(#d8b87c 2px,#c69f5d 2px);font:600 14px/25px var(--sans);letter-spacing:.04em;color:#3a2a10;text-align:center}
  & .subnav{position:relative} & .subnav::after{content:"";position:absolute;left:-420px;right:-190px;bottom:-5px;height:5px;background:linear-gradient(90deg,#0000,#7f928e 24%,#93a59d 58%,#a9bab000 92%);-webkit-mask:linear-gradient(90deg,#000 60%,#0000 94%);mask:linear-gradient(90deg,#000 60%,#0000 94%);box-shadow:0 5px 8px #0008;z-index:-1}
  & .bk-pen{position:absolute;pointer-events:none} & .bk-pen svg{width:100%;height:100%;overflow:visible} & .bk-pen path{fill:none;stroke:#2f5f8f;stroke-width:2;stroke-linecap:round;vector-effect:non-scaling-stroke;opacity:.8} & .bk-told{position:relative} & .cpj-row>.bk-told>b{position:relative;justify-self:start;margin:5px 18px 8px 4px!important} & .bk-ring{left:-17px;right:-19px;top:-5px;bottom:-5px;transform:rotate(-4deg)} & .bk-ring path{stroke:#24507f;stroke-width:2.6;opacity:.85} & .bk-rise{display:none} & .bk-rise svg{width:100%;height:100%;overflow:visible} & .bk-rise path{fill:none;stroke:#24507f;stroke-width:2.6;stroke-linejoin:round} & .bk-rise .bk-grid{stroke:#8fb0bd;stroke-width:.8;opacity:.6} & .bk-rise circle{fill:#24507f} & .bk-rise text{font:600 11.5px var(--sans);fill:#4a4232} & .bk-prints svg{width:100%;height:100%} & .bk-prints path{fill:none;stroke:#26364a;stroke-width:1.25;opacity:.85} & .bk-prints .bk-flesh{fill:#26364a!important;stroke:none!important;opacity:.13!important} & .bk-prints .bk-blot{fill:#26364a!important;stroke:none!important;opacity:.38!important} & .bk-prints .bk-box{stroke:#8a7b5c;stroke-width:1;opacity:.8}
  & .subnav button{border:0!important;border-radius:7px 9px 0 0!important;background:#c2a46e!important;color:#140d03!important;box-shadow:0 1px 0 #d8b87c inset,0 5px 8px #0007!important;text-shadow:none!important} & .subnav button:is(.on,[aria-pressed="true"],[aria-selected="true"],[aria-current]){background:#d8b87c!important;box-shadow:0 1px 0 #f3dcae inset,0 -3px 0 #9c2b26 inset,0 5px 8px #0007!important}
  /* the two bills are slips standing in the folder */
  & .cpj-weak{position:relative;z-index:0;margin-bottom:-56px!important} & .cpj-row.bk-file{z-index:1}
  & .cpj-do button{border:0!important;border-radius:3px 3px 0 0!important;padding:13px 20px 40px!important;font:500 19px/1.2 var(--serif)!important;color:#1b2430!important;text-align:left!important;display:block!important;background:#f6ecd4!important;box-shadow:0 2px 0 #fff8 inset,0 6px 14px #0009!important;transition:transform .12s ease-out}
  & .cpj-do button::after{content:"Draft this bill ›" / "";display:block;margin-top:5px;font:600 14.5px/1.2 var(--sans);color:#8c2f2c} & .cpj-do button:first-of-type{transform:rotate(-.7deg)} & .cpj-do button:nth-of-type(2){transform:rotate(.6deg)} & .cpj-do button:is(:hover,:focus-visible){transform:translateY(-6px)}
  & .cpj-row :is(small,span,em){color:#4a4232!important} & .cpj-row b{color:#1b2430!important;font-size:34px!important;line-height:1.05!important}
  & .cpj-row li{border-color:#8a7b5c66!important;padding-top:4px!important}
  & .cpj-row :is(.cpj-warn,.cpj-bad):not(.bk-told) b{font-size:clamp(31px,3.6vw,62px)!important;line-height:1!important;letter-spacing:-.02em!important;white-space:nowrap}
  & .cpj-row .cpj-warn b{color:#8a4b00!important} & .cpj-row .cpj-bad b{color:#9c2b26!important}
  & .cpj-row .cpj-warn em{justify-self:start;align-self:start;width:max-content;max-width:100%;margin-top:7px!important;padding:5px 11px!important;border:3px solid #9c2b26;border-radius:3px;color:#9c2b26!important;font:700 15px/1.1 var(--sans)!important;text-transform:uppercase;letter-spacing:.07em;transform:rotate(-4deg);min-height:0!important}
}
@media(min-width:1000px){"""+A('Justice')+""".bk-on .cpj-row.bk-file{grid-template-columns:minmax(0,1.08fr) minmax(0,.72fr) minmax(0,.5fr)!important}}
@media(min-width:1400px){"""+A('Justice')+""".bk-on{& .cpj-row>.cpj-s.cpj-warn:nth-child(7){position:relative} & .cpj-row>.cpj-warn:nth-child(7)>b{font-size:76px!important;margin-top:2px} & .cpj-row>.cpj-warn:nth-child(7)>em{position:absolute;right:20px;bottom:-6px;margin:0!important}}}
@media(max-width:1399px){"""+A('Justice')+""".bk-on{
  @media(min-width:1000px){& .cpj-row>.cpj-s:nth-child(-n+5){grid-template-columns:66px 62px minmax(0,1fr)!important;gap:0 12px!important;padding:3px 14px 4px 0!important} & .cpj-row>.cpj-s:nth-child(-n+5)>small{font-size:13.5px!important;line-height:16px!important} & .cpj-row>.cpj-s:nth-child(-n+5)>b{font-size:25px!important} & .cpj-row>.cpj-s:nth-child(-n+5)>:is(span,em){font-size:13px!important;line-height:16px!important}
    & .cpj-row>.cpj-s:nth-child(7){padding-left:20px!important} & .cpj-row .bk-ring{left:-9px;right:-9px;top:-4px;bottom:-4px} & .cpj-row>.bk-told>b{font-size:30px!important} & .cpj-row>.bk-told>em{font-size:13px!important} & .cpj-row>.bk-told>span{font-size:12.5px!important;line-height:15px!important}
    &.bk-on .cpj-row.bk-file{grid-template-columns:minmax(0,1.3fr) minmax(0,.72fr) minmax(0,.55fr)!important}}
  & .cpj-do button{font-size:16px!important;padding:11px 13px 44px!important} & .cp-justice{align-items:start}}}
@media(min-width:1000px) and (max-height:740px){"""+A('Justice')+""".bk-on .cpj-row.bk-file{padding:20px 24px 16px!important;
  & .cpj-warn{position:relative} & .cpj-warn em{position:absolute;right:10px;top:-4px;margin:0!important;padding:3px 7px!important;font-size:11.5px!important;border-width:2px}}}
"""
c+=A('Economy')+""".bk-on .cp-econ-map .fiscal-balance :is(h3,p,b,span,small,i,dt,dd,em){color:#1b2430!important}"""
c+=A('Draft')+""".bk-on button[data-tpl]:hover{background:#fdeec4!important}"""
# Courts
c+=A('Courts')+""".bk-on{
  & .judicial-bench .jus{border:0!important;border-radius:3px!important;"""+PAPER+"""}
  & .judicial-bench .jus .pf{border-radius:3px 3px 0 0!important;max-height:196px!important;aspect-ratio:auto!important;height:196px!important;border-bottom:4px solid #c98f55!important}
  & .judicial-bench .jus .pf :is(img,.pt){object-position:50% 0!important}
  & .judicial-bench .jus :is(h4,button,.lnk){color:#14202e!important} & .judicial-bench .jus :is(small,p,span,summary){color:#3b3527!important}
  & .judicial-bench .jus::before{top:156px!important}
  & .judicial-bench .jus .jus-n{}
  & .judicial-bench .jus .jus-mark{color:#7a4a00!important}
  & .judicial-bench .jus{position:relative} & .judicial-bench .jus .jus-chief{top:184px!important;padding:1px 9px!important;font-size:12px!important;left:50%!important;transform:translateX(-50%);border-radius:2px!important;white-space:nowrap;box-shadow:0 2px 5px #0008} & .judicial-bench .jus-more{border-top:0!important}
  & .court-nav{border:0!important} & .bk-pic::after{background:linear-gradient(90deg,#0a1220e0 0,#0a1220b8 34%,#0a122026 56%,#0a122000 64%),linear-gradient(180deg,#0a122000 78%,#0c1420 100%)}
  & .ct-top:has(.court-nominations-empty){display:contents!important}
  & .ct-lead{margin:10px 0 18px!important}
  & .ct-choose{margin:0 0 14px!important} & .court-nominations-empty{order:1!important}
  & .ct-lead{background:none!important;border:0!important;box-shadow:none!important;padding:0!important;max-width:620px;min-height:0!important}
  & .ct-lead h3{font-size:clamp(28px,2.1vw,36px)!important;line-height:1.12!important;text-shadow:0 2px 14px #0a1220!important}
  & .ct-lead p{font-size:18px!important;text-shadow:0 1px 8px #0a1220!important}
  & .judicial-bench{order:-1!important;background:linear-gradient(#0000 44px,#2a170e 44px 48px,#4f2e1d 48px,#3a2116),repeating-linear-gradient(90deg,#3d2114 0 4px,#c48a5c 4px 6px,#9a6340 6px 11px) 0 0/100% 5px no-repeat,linear-gradient(#7c4a2e,#6e4229 46px)!important;border:0!important;border-top:5px solid #c98f55!important;border-radius:3px!important;box-shadow:0 18px 30px -12px #000d!important}
}
"""
# Economy
c+=A('Economy')+""".bk-on{
  & #mpSea stop{stop-color:#c4d3c6}
  & .cp-econ{background:none!important;border:0!important;box-shadow:none!important;padding-left:0!important;padding-right:0!important}
  & .cp-econ>header h2{font-size:clamp(38px,3.3vw,58px)!important;line-height:1.06!important;text-shadow:0 2px 14px #0a1220!important}
  & .cp-econ>header :is(p,.cp-kick){text-shadow:0 1px 8px #0a1220!important}
  & .cp-econ-chart{"""+PAPER+"""}
  & .cp-tiles{background:#101a26f5!important;border-radius:3px 3px 0 0!important}
  & .cp-tile.on{background:#f0e6cf url("../assets/scenes/wide-paper.webp") 0 0/900px auto!important;border-radius:3px 3px 0 0!important}
  & .cp-econ-map{"""+PAPER+""";padding:12px 14px!important;box-sizing:border-box}
  & .cp-econ-map svg.atlas-map{background:#c4d3c6!important;border:1px solid #8a7b5c!important}
  & .cp-econ-map figcaption,& .cp-econ-map figcaption :is(b,span){color:#2a2619!important;text-shadow:none!important}
  /* the next step stands beside the finding, clear of the picture */
  & .cp-econ>header{display:flex!important;flex-wrap:wrap;gap:0 26px;align-items:center} & .cp-econ>header>:is(h2,.cp-kick){flex:0 0 100%} & .cp-econ>header>p.cp-verdict-sub{flex:0 1 auto;width:auto!important;padding-right:0!important} & .cp-econ-map figcaption i{filter:saturate(.62) sepia(.2)} & .cp-econ>header>.cp-econ-go{position:static!important;border-radius:3px!important;margin:0!important}
  & .atlas-states{filter:none} & .atlas-states .st{stroke:#3a3a2c;stroke-width:.9;filter:saturate(.62) sepia(.2)} & .atlas-map .home-state{stroke:#fffaf0;stroke-width:3.5;filter:drop-shadow(0 0 1.5px #0b1320) drop-shadow(0 0 1px #0b1320)}
  & .cp-bigchart{background:repeating-linear-gradient(#0000 0 23px,#7f9d9a2e 23px 24px),repeating-linear-gradient(90deg,#0000 0 23px,#7f9d9a2e 23px 24px)}
}
"""
# President's Executive
c+=A('Executive')+""".bk-on{
  & .bk-pic{background-size:111% auto;background-position:left top}
  & .xg-desk .xg-sh{justify-content:flex-start!important;gap:22px!important}
  & .xm-more{background:#0c1624d9!important;border-radius:3px!important;padding:5px 12px!important;text-shadow:none!important}
  & .xg-tl{max-width:740px!important}
  & .xg-now>.bst{background:none!important;box-shadow:none!important;border:0!important}
  & .xg-now .bst>img.bst-art{display:none!important}
  & .xg-sh h3{text-shadow:0 2px 12px #0a1220!important}
  & .xg-t{background:#101c2ae0!important;border-radius:3px!important} & .xg-t.on{"""+PAPER+"""}
  & .xg-t.on :is(b,small,em){color:#1b2430!important}
  & .xg-r-b{"""+PAPER+"""}
  & .xg-now h2{font-size:clamp(34px,2.6vw,46px)!important;line-height:1.08!important;text-shadow:0 2px 14px #0a1220!important}
}
"""
c+=A('Energy')+""".bk-on{& .ch76-sbar{position:relative} & .bk-far{position:absolute;inset:0 0 24% 0;z-index:0;pointer-events:none} & .bk-far>svg{position:absolute;inset:0;width:100%;height:100%} & .bk-far>svg.bk-mills{inset:auto 0 0 auto;width:84px;height:56px} & .ch76-seg{position:relative;z-index:1}}
"""
# Elections (race)
c+=A('Elections')+""".bk-on{
  & .rk-phase{background:#0c1624f2!important;border:0!important;border-radius:3px!important}
  & .pc-match.pc-ev{background:none!important;border:0!important;box-shadow:none!important;min-height:250px}
  & .pc-person>img.pt{width:176px!important;height:210px!important;border:5px solid #fffaf0!important;border-radius:2px!important;box-shadow:0 16px 26px -8px #000d!important}
  & .pc-person strong{font-size:64px!important;line-height:1!important;text-shadow:0 2px 14px #0a1220!important}
  & .pc-arc>svg{width:min(476px,31vw)!important;height:auto!important;max-width:none!important;margin:0 auto -4px!important;display:block}
  & .bk-us-map path{stroke:#0d1624;stroke-width:1.6;stroke-linejoin:round} & .bk-us-map .bk-us{fill:#5ba6d3} & .bk-us-map .bk-them{fill:#d5714f}
  & .bk-us-map .bk-us.bk-safe{fill:#2f74a6} & .bk-us-map .bk-them.bk-safe{fill:#a8472f} & .bk-us-map .bk-us.bk-near{fill:#a5d8f2} & .bk-us-map .bk-them.bk-near{fill:#f6b59b}
  & .bk-us-map .bk-drop{filter:blur(5px)} & .bk-us-map .bk-drop{fill:#04080f;stroke:#04080f} & .bk-us-map .bk-near{stroke:#fff6df;stroke-width:4}
  & .bk-us-map text{font:700 32px var(--serif);text-anchor:middle;fill:#0b1320;paint-order:stroke;stroke:#fff6df;stroke-width:3px} & .bk-us-map .bk-270{font-size:32px;fill:#fff6df;stroke:#0b1320;stroke-width:5px}
  & .bk-us-map :is(.bk-side,.bk-drop,.bk-lit) *{stroke:inherit} & .bk-us-map .bk-side{fill:#14233a;stroke:#14233a} & .bk-us-map .bk-lit{fill:url(#bkLit);stroke:none} & .bk-us-map .bk-lead{fill:none;stroke:#fff6df;stroke-width:3} & .bk-us-map .bk-off{fill:#fff6df;stroke:#0b1320;stroke-width:6px;font-size:36px}
  & .bk-us-map .bk-goal{stroke:#fff6df;stroke-width:5;fill:none}
  & .pc-person .lnk{font-size:25px!important}
  & .pc-arc strong{font-size:clamp(28px,2.1vw,36px)!important;line-height:1.1!important;text-shadow:0 2px 14px #0a1220!important}
  & .pc-arc small{font-size:16px!important}
  & .pc-match.pc-ev{padding-top:0!important;padding-bottom:6px!important;margin-top:-10px!important;margin-bottom:6px!important} & .camp-plan{padding-top:10px!important} & .cp-inst{margin-block:2px 4px!important}
  & .pc-arc strong{margin-top:6px} & .pc-away :is(small,.lnk){color:#fff2d6!important;text-shadow:0 0 3px #0a1220,0 1px 12px #0a1220}
  & .career-brief-head>div:first-child{display:flex!important;flex-wrap:wrap;align-items:baseline;gap:2px 18px}
  & .rk-plans,& .rk-plans>.camp-brief{background:#0c1624d9!important;border:0!important;box-shadow:none!important;border-radius:3px!important}
  & .camp-plan{"""+PAPER+"""}
}
@media(max-width:1399px){"""+A('Elections')+""".bk-on{
  & .pc-person>img.pt{width:112px!important;height:134px!important;border-width:4px!important} & .pc-person strong{font-size:44px!important} & .pc-person .lnk{font-size:19px!important}
  & .pc-person :is(strong,.lnk,small){overflow-wrap:normal!important;word-break:normal!important} & .pc-arc>svg{width:min(330px,31vw)!important} & .pc-arc strong{font-size:26px!important}
}}
@media(min-width:1400px){"""+A('Elections')+""".bk-on{
  & .rk-phase{padding-block:6px!important;align-items:center!important} & .rk-phase header{display:flex!important;align-items:baseline;gap:12px;flex-direction:row-reverse;justify-content:flex-end} & .rk-phase header *{margin:0!important;white-space:nowrap}
  @media(min-width:1600px){
  /* four posters: the drawing bleeds off the sheet */
  & .camp-plan{position:relative;overflow:hidden;padding-left:146px!important}
  & .camp-plan .cp-art{position:absolute!important;left:0!important;top:0!important;width:134px!important;height:198px!important;margin:0!important;border:0!important;border-radius:0!important;padding:0!important} & .camp-plan .cp-art svg{--t4:#f0c67c!important;width:100%!important;height:100%!important;display:block;border:0!important}
  & .camp-plan>div>b:first-child>svg{display:none!important} & .camp-plan .cp-up dd:first-of-type{font-size:28px!important}
  & .camp-plan{background:linear-gradient(#0000 198px,#17375c 198px),#f0e6cf url("../assets/scenes/wide-paper.webp") 0 0/900px!important} & .camp-plan>button{margin-left:-132px!important;width:calc(100% + 132px)!important;background:radial-gradient(circle at 0 50%,#17375c 7px,#0000 7.5px),radial-gradient(circle at 100% 50%,#17375c 7px,#0000 7.5px),#f4cd85!important;color:#1a1408!important;border:0!important;border-radius:3px!important;box-shadow:none!important} & .camp-plan .cp-why>summary{color:#f4e6c6!important} & .camp-plan .cp-why[open]{background:#f0e6cf;padding:6px 10px!important} & .camp-plan .cp-why[open]>summary{color:#4a3208!important} & .camp-plan:has(>.cp-art) .cp-dn{margin-left:0!important;font-size:12px!important;letter-spacing:-.01em}
  & .camp-plan .cp-dn{display:none!important} & .camp-plan{margin-bottom:14px;padding-bottom:4px!important} & .camp-plan>button{min-height:36px!important;margin-top:4px!important;padding-block:7px!important} & .camp-plan .cp-why{margin:0!important} & .camp-plan .cp-why>summary{padding-block:3px!important;min-height:0!important;margin:0!important}
  }
  & .bk-pic{background-size:140% auto!important} & .rk-track li{display:block!important;white-space:nowrap} & .rk-track li>:is(b,small){display:inline!important;width:auto!important} & .rk-track li>small{margin-left:7px!important}
  & .rk-phase{background:none!important;padding-block:0!important} & .rk-phase :is(b,small,h2,h3,span){text-shadow:0 1px 8px #0a1220}
  & .bk-pic::after{background:linear-gradient(90deg,#0a1220b8 0,#0a122080 34%,#0a122020 58%,#0a122000 66%),linear-gradient(180deg,#0a122000 90%,#0c1420 100%)!important}
}}
"""+"""@media(min-width:1000px){"""+A('Executive')+""".bk-on{
  & .bk-speech aside.bst-p{display:none!important} & .bk-speech .bst{grid-template-columns:minmax(0,1fr)!important} & .bk-speech .bst-t{grid-column:1/-1!important;max-width:none!important}
  & .bk-talk{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:14px!important}
  & .bk-talk>.chx{position:relative;padding:0 0 10px!important;overflow:hidden;background:#fffaf0!important;border:0!important;border-radius:2px!important;box-shadow:0 2px 4px #0005,0 14px 18px -12px #000b!important;display:flex!important;flex-direction:column;cursor:pointer}
  & .bk-word{display:block;position:relative;height:188px;overflow:hidden;background:var(--t1)} & .bk-word svg{display:block;width:100%;height:144px;--t4:#f0c67c} & .bk-word b{position:absolute;left:0;right:0;bottom:0;padding:5px 14px 7px;background:#17375c;color:#fffaf0!important;font:600 clamp(20px,1.75vw,30px)/1.1 var(--serif)!important}
  & .bk-talk>.chx>button{font:600 15px/1.3 var(--sans)!important;margin:10px 12px 4px!important;padding:9px 18px!important;min-height:56px!important;text-align:center!important;text-wrap:balance;color:#1a1408!important;border:0!important;border-radius:3px!important;background:#f4cd85!important;align-self:stretch;width:auto!important} & .bk-talk>.chx>button::after{content:"";position:absolute;inset:0} & .bk-talk .chx-f{padding:2px 14px 0!important;font-size:14px!important} & .bk-talk .chx-f p{font-size:14px!important;line-height:1.4!important}
  & .bk-talk>.chx:hover{transform:translateY(-4px)}
}}
@media(min-width:1600px){"""+A('News')+""".bk-on .mp-A .mp-mast>div:first-child{white-space:nowrap} """+A('Energy')+""".bk-on .bk-plan{display:block;position:absolute;right:22px;top:18px;width:150px} """+A('Energy')+""".bk-on .bk-plan path,"""+A('Energy')+""".bk-on .bk-plan circle{fill:none;stroke:#cfe3f3;stroke-width:1.5;opacity:.8} """+A('Laws')+""".bk-on .ch67-row{grid-template-columns:84px minmax(0,1fr) 84px 76px 172px 64px!important}
"""+A('Elections')+""".bk-on{& .camp-plan>div:first-child{min-height:192px} & .camp-plan>button{text-align:center!important;justify-content:center!important} & .career-brief-head:has(>div>p>b)~.cp-inst{display:none!important} & .cp-inst{margin:-37px 0 14px!important;padding-right:280px!important;text-align:right;position:relative;pointer-events:none}}}
@media(min-width:1000px) and (max-width:1500px){"""+A('Executive')+""".bk-on{& .bk-speech .bst-b{padding-top:14px!important} & .bk-speech .bst-b p{font-size:15px!important;line-height:1.4!important;max-width:none!important} & .bk-word{height:132px} & .bk-word svg{height:98px}}}
"""
# Laws
c+=A('Laws')+""".bk-on{
  & .ch67-la>.bst-law .bst-t{max-width:800px!important}
  & .bk-pic::after{background:linear-gradient(90deg,#0a1220f0 0,#0a1220e6 52%,#0a1220b0 63%,#0a122014 76%),linear-gradient(180deg,#0a122000 62%,#0c1420 100%)}
  & .ch67-row::after,& .ch67-row>*::after,& .ch67-row>*>*::after{color:#7c2821!important}
  & .bst-law .bst-c>.s{background:#101a26e8!important}
  & .ch67-la>.bst-law{background:none!important;border:0!important;box-shadow:none!important}
  & .bst-law>img.bst-art{display:none!important}
  & .bst-law .bst-t h2{font-size:clamp(34px,3vw,52px)!important;line-height:1.08!important;text-shadow:0 2px 14px #0a1220!important}
  & .ch67-reg{"""+PAPER+""";border-top:5px solid #8c2f2c!important}
  & .ch67-row{background:none!important;border-color:#8a7b5c59!important;color:#1b2430!important}
  & .ch67-row:hover{background:#d9c58f4d!important}
  & .ch67-row :is(span,small,b){color:#2a2619!important} & .ch67-row .ch67-t>b{color:#14202e!important}
  & .ch67-chip{background:none!important;border:2px solid #23694a!important;color:#1d5a3f!important;border-radius:3px!important;text-transform:uppercase;letter-spacing:.04em;font-size:12px!important;transform:rotate(-3deg)}
  & .ch67-chip:nth-child(2){border-color:#8c2f2c!important;color:#8c2f2c!important;transform:rotate(2deg)}
}
@media(max-width:1399px){"""+A('Laws')+""".bk-on .bk-pic::after{background:linear-gradient(90deg,#0a1220f0 0,#0a1220e6 56%,#0a1220b8 72%,#0a122040 88%),linear-gradient(180deg,#0a122000 62%,#0c1420 100%)}"""+A('Energy')+""".bk-on{& .ch76-seg.bk-drawn>b.mid{display:none!important} & .ch76-legend li.mid{display:flex!important}}"""+A('Economy')+""".bk-on .cp-econ-go{white-space:nowrap!important;flex:0 0 auto!important;width:auto!important}}
"""
# Drafting
c+=A('Draft')+""".bk-on{
  & .bk-wall{background-position:right 70%}
  & details.dfstart{padding:4px 20px!important;margin-bottom:14px!important} & details.dfstart>summary{border:0!important}
  & details.dfstart{background:linear-gradient(160deg,#173a3d,#0f2a2f)!important;border:0!important;border-radius:5px!important;outline:1px solid #d9b45f59;outline-offset:-6px;box-shadow:0 14px 24px -8px #000b!important}
  & .doc.draft-editor{background:#f0e6cf url("../assets/scenes/wide-paper.webp") 0 0/900px auto!important;box-shadow:0 26px 40px -14px #000d,0 3px 8px #0009!important}
}
"""
c+=A('Draft')+""".bk-on{
  & .draft-analysis{background:linear-gradient(160deg,#173a3d,#0f2a2f 60%,#0b2126)!important;border:0!important;border-radius:5px!important;outline:1px solid #d9b45f59;outline-offset:-7px;box-shadow:0 1px 0 #3d6c6b inset,0 16px 26px -8px #000b!important}
  /* other bills: one manila folder lying across the desk */
  & details.dfstart:not([open]){width:300px!important;justify-self:start;border-radius:9px 11px 0 0!important;margin-bottom:0!important}
  & details.dfstart{background:linear-gradient(#d8b87c 0 2px,#c69f5d 2px)!important;outline:0!important;border-radius:3px 3px 0 0!important;padding:0 20px!important} & details.dfstart>summary{color:#2c1e08!important;font:600 17px/24px var(--serif)!important;letter-spacing:0!important;text-transform:none!important;padding-block:10px!important;min-height:0!important;height:auto!important;line-height:22px!important} & details.dfstart>summary *,& details.dfstart>summary::after{color:#2c1e08!important;font-size:19px} & details.dfstart:not([open]){padding-bottom:0!important} & details.dfstart>summary{padding-bottom:10px!important}
  /* the bill, printed the way bills are: a seal at its head, numbered lines */
  & .bill-mast b{font-size:31px!important} 
  & textarea#tx{min-height:140px!important;padding-left:44px!important;border-left:0!important;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='34' height='1120'%3E%3Cg font-family='Georgia,serif' font-size='14' fill='%238a7b5c' text-anchor='end'%3E%3Ctext x='26' y='20'%3E1%3C/text%3E%3Ctext x='26' y='48'%3E2%3C/text%3E%3Ctext x='26' y='76'%3E3%3C/text%3E%3Ctext x='26' y='104'%3E4%3C/text%3E%3Ctext x='26' y='132'%3E5%3C/text%3E%3Ctext x='26' y='160'%3E6%3C/text%3E%3Ctext x='26' y='188'%3E7%3C/text%3E%3Ctext x='26' y='216'%3E8%3C/text%3E%3Ctext x='26' y='244'%3E9%3C/text%3E%3Ctext x='26' y='272'%3E10%3C/text%3E%3Ctext x='26' y='300'%3E11%3C/text%3E%3Ctext x='26' y='328'%3E12%3C/text%3E%3Ctext x='26' y='356'%3E13%3C/text%3E%3Ctext x='26' y='384'%3E14%3C/text%3E%3Ctext x='26' y='412'%3E15%3C/text%3E%3Ctext x='26' y='440'%3E16%3C/text%3E%3Ctext x='26' y='468'%3E17%3C/text%3E%3Ctext x='26' y='496'%3E18%3C/text%3E%3Ctext x='26' y='524'%3E19%3C/text%3E%3Ctext x='26' y='552'%3E20%3C/text%3E%3Ctext x='26' y='580'%3E21%3C/text%3E%3Ctext x='26' y='608'%3E22%3C/text%3E%3Ctext x='26' y='636'%3E23%3C/text%3E%3Ctext x='26' y='664'%3E24%3C/text%3E%3Ctext x='26' y='692'%3E25%3C/text%3E%3Ctext x='26' y='720'%3E26%3C/text%3E%3Ctext x='26' y='748'%3E27%3C/text%3E%3Ctext x='26' y='776'%3E28%3C/text%3E%3Ctext x='26' y='804'%3E29%3C/text%3E%3Ctext x='26' y='832'%3E30%3C/text%3E%3Ctext x='26' y='860'%3E31%3C/text%3E%3Ctext x='26' y='888'%3E32%3C/text%3E%3Ctext x='26' y='916'%3E33%3C/text%3E%3Ctext x='26' y='944'%3E34%3C/text%3E%3Ctext x='26' y='972'%3E35%3C/text%3E%3Ctext x='26' y='1000'%3E36%3C/text%3E%3Ctext x='26' y='1028'%3E37%3C/text%3E%3Ctext x='26' y='1056'%3E38%3C/text%3E%3Ctext x='26' y='1084'%3E39%3C/text%3E%3Ctext x='26' y='1112'%3E40%3C/text%3E%3C/g%3E%3C/svg%3E") 0 0/34px 1120px no-repeat local,linear-gradient(90deg,#0000 35px,#b5473c 35px 36px,#0000 36px) local,repeating-linear-gradient(#0000 0 27px,#ddd2b6 27px 28px) local!important;font-family:var(--serif)!important}
  & .bk-deskpen{position:absolute;left:746px;top:392px;width:46px;height:146px;transform:rotate(58deg);filter:drop-shadow(5px 7px 4px #0007);z-index:2;display:none} & .draft-columns{position:relative}
  & .draft-editor input#ttl{background:none!important;box-shadow:none!important;border:0!important;border-bottom:1.5px solid #1b2430!important;border-radius:0!important;text-align:left!important;padding-inline:0!important}
  & .draft-actions select{background:none!important;border:0!important;border-bottom:1.5px solid #1b2430!important;border-radius:0!important;font:500 18px var(--serif)!important;color:#1b2430!important}
  & .draft-actions>button:first-of-type{background:#9c2b26!important;color:#fff6e2!important;border:0!important;border-radius:3px!important;box-shadow:0 0 0 3px #f0e6cf,0 0 0 5px #9c2b26!important;font:600 20px var(--serif)!important;transform:rotate(-1deg);margin:5px 12px 5px 5px!important} & .draft-actions>button:not(:first-of-type){background:none!important;border:0!important;border-bottom:1.5px solid #8a7b5c!important;border-radius:0!important;color:#1b2430!important}
  & .dfx-tray .dfx{background:#fffaf0!important;border:0!important;border-radius:2px!important;box-shadow:0 1px 3px #0005,0 7px 10px -7px #0009!important;margin-bottom:8px!important} & .dfx-tray .dfx>svg{visibility:hidden} & .dfx-tray .dfx:nth-of-type(odd){transform:rotate(-.35deg)} & .dfx-tray .dfx:nth-of-type(even){transform:rotate(.3deg)}
  & .draft-analysis.bk-desk-help{background:none!important;outline:0!important;box-shadow:none!important;padding:6px 10px!important;display:grid!important;gap:16px!important}
  & .bk-desk-help>.c{border:0!important;border-radius:2px!important;color:#1b2430!important;padding:20px 24px!important;box-shadow:0 16px 24px -10px #000d,0 2px 6px #0008!important} & .bk-desk-help>.c :is(p,h3,span){color:#1b2430!important;max-width:none!important} & .bk-desk-help h3{font:600 23px/1.2 var(--serif)!important;letter-spacing:0!important;text-transform:none!important;border:0!important;margin:0 0 6px!important} & .bk-desk-help h3 svg{display:none!important}
  & .bk-desk-help>.c:nth-child(1){background:#fffaf0!important;transform:rotate(.7deg);width:86%;justify-self:end;z-index:1} & .bk-desk-help>.c:nth-child(1) p{font:400 18px/1.35 var(--serif)!important;margin:0!important} & .bk-desk-help>.c:nth-child(1){padding:14px 22px!important}
  & .bk-desk-help>.c:nth-child(2){background:linear-gradient(#8c2f2c 0 16px,#0000 16px),linear-gradient(90deg,#0000 50px,#d9776b 50px 51.5px,#0000 51.5px 54px,#d9776b 54px 55.5px,#0000 55.5px),repeating-linear-gradient(#0000 0 27px,#9db9c9 27px 28px) 0 24px,#f5e6a3!important;padding:30px 24px 32px 70px!important} & .bk-desk-help>.c:nth-child(2) p{font:italic 400 18px/28px var(--serif)!important;margin:0!important;position:relative;top:17px} & .bk-desk-help>.c:nth-child(2) h3{line-height:28px!important;margin:0!important}
  & .bk-desk-help>.c:nth-child(2){margin-top:-10px!important;width:95%} & .bk-desk-help>.c:nth-child(3){background:#dde6e0!important;transform:rotate(.3deg);margin:-6px 0 0 4%!important;z-index:1} & .bk-desk-help .step{display:grid!important;grid-template-columns:52px minmax(0,1fr)!important;gap:16px!important;align-items:center;border:0!important;border-top:1px solid #8a7b5c!important;margin:0!important;padding:7px 0!important;background:none!important} & .bk-desk-help .step span{font-size:16px!important}
  & .bk-desk-help .step i{width:46px!important;height:38px!important;border:2.5px solid #1c3a5c!important;border-radius:3px!important;display:grid!important;place-items:center;font:700 21px/1 var(--serif)!important;color:#1c3a5c!important;background:none!important;transform:rotate(-5deg);opacity:.85} & .bk-desk-help .step:nth-of-type(even) i{transform:rotate(4deg);border-color:#9c2b26!important;color:#9c2b26!important}
}
"""
# Nation
c+=A('State')+""".bk-on{
  & #mpSea stop{stop-color:#c4d3c6}
  & .scene-heading h2{background:none!important} & .scene-heading{background:none!important}
  & .nation-map-panel,& .c:has(>.atlas-map),& .c:has(.nation-map-caption){"""+PAPER+"""}
  & .c:has(.nation-map-caption) :is(label,p,span,small,div.atlas-key *){color:#2a2619!important;text-shadow:none!important}
  & .atlas-map{border:1px solid #8a7b5c!important}
  & .bk-sea+.atlas-states{filter:none} & .atlas-states .st{stroke:#3a3a2c;stroke-width:.9;filter:saturate(.74) sepia(.16)} & .bk-rose text{font:700 17px var(--serif);fill:#6d6242}
  & .atlas-map .sl{font-family:var(--serif)!important;font-size:14px!important}
  /* the two lists are index tabs on the edge of the sheet */
  & .nation-atlas{margin-top:12px!important;padding-top:4px!important;padding-bottom:6px!important} & .nation-atlas h3{margin:0!important} & .nation-atlas select{background-color:#e2d0a2!important;color:#1b2430!important;border:0!important;border-radius:8px 8px 0 0!important;box-shadow:0 1px 0 #fff6 inset,0 -4px 8px #0005!important;font:600 17px var(--serif)!important;background-image:linear-gradient(45deg,#0000 50%,#3a2a10 50%),linear-gradient(-45deg,#0000 50%,#3a2a10 50%)!important;background-size:7px 7px!important;background-position:calc(100% - 21px) 17px,calc(100% - 15px) 17px!important;background-repeat:no-repeat!important;transform:translateY(-13px)} & .nation-atlas label.c103-state-pick{transform:translateY(-12px)} & .c103-state-pick select{transform:translateY(-13px)!important} & .nation-atlas label.c103-state-pick{align-items:center}
  & .atlas-map{background:#c4d3c6!important} & .atlas-gradient{filter:saturate(.74) sepia(.16)}
  & .nation-atlas label{color:#2a2619!important}
  /* the report: a typed sheet on a clipboard, with the state cut out at its head */
  & .cp-nation.bk-report{position:relative;"""+PAPER+""";outline:11px solid #6e4527;padding:20px 26px 8px!important;box-sizing:border-box;box-shadow:0 0 0 11px #6e4527,0 0 0 12px #9b683f,0 24px 34px -4px #000d!important;margin:8px 11px 0!important}
  & .bk-clamp{position:absolute;z-index:2;left:60px;top:-50px;width:150px;height:56px;filter:drop-shadow(0 5px 4px #0007)} & .bk-clamp svg{width:100%;height:100%}
  & .bk-mt{fill:none;stroke:#3a2f1a;stroke-width:1;opacity:.55;stroke-linejoin:round} & .bk-mt-d{fill:#3a2f1a;opacity:.2} & .bk-rv{fill:none;stroke:#35647a;stroke-width:1.5;opacity:.75;stroke-linejoin:round} & .bk-lk{fill:#c4d3c6;stroke:#35647a;stroke-width:.8}
  /* the first two figures lead; the rest are typed lines */
  & .bk-report>ul{grid-template-columns:1fr 1fr!important;column-gap:26px!important} & .bk-report li:nth-child(n+3){grid-column:1/-1!important;grid-template-columns:102px 126px minmax(0,1fr)!important;align-items:center!important;padding-block:11px!important;min-height:0!important} & .bk-report li:nth-child(n+3)>b{font-size:22px!important;grid-area:1/2!important} & .bk-report li:nth-child(n+3)>.cpn-l{grid-area:1/1!important} & .bk-report li:nth-child(n+3)>.cpn-track{grid-area:1/3!important;align-self:start;margin-top:3px!important} & .bk-report li:nth-child(n+3)>small{grid-area:1/3!important;align-self:end;padding-top:20px}
  & .bk-report li:nth-child(n+3)>.cpn-track{display:none!important} & .bk-report li:nth-child(n+3)>small{padding:0 0 0 20px!important;align-self:center!important;font-size:14px!important;max-width:none!important;white-space:nowrap;background:radial-gradient(circle at 6px 50%,var(--dot,#8fb7d6) 5px,#0000 5.6px) no-repeat} & .bk-report li.cpn-g{--dot:#4f9a6a} & .bk-report li.cpn-b{--dot:#b5503f} & .bk-report li:nth-child(-n+2){display:block!important;padding-bottom:10px!important} & .bk-report li:nth-child(-n+2)>b{display:block;font-size:50px!important;line-height:1.05!important} & .bk-report li:nth-child(-n+2)>.cpn-track{display:block!important;margin:10px 0 4px!important}
  & .bk-report :is(h3,p,span,small,b,li){color:#1b2430!important} & .bk-report :is(small,.cpn-l,.cpn-u){color:#4a4232!important} & .bk-report h3{padding-right:112px!important;font-size:28px!important;line-height:1.15!important} & .bk-report li{padding-block:6px!important}
  & .bk-report li{border-color:#8a7b5c66!important}
  & .bk-state{position:absolute;right:24px;top:22px;width:112px;height:84px;transform:rotate(3deg)} & .bk-state svg{width:100%;height:100%;overflow:visible;filter:drop-shadow(4px 5px 0 #b9a77d)} & .bk-state path{fill:#2f6f6a;stroke:#1b2430;stroke-width:1px;vector-effect:non-scaling-stroke}
  & .bk-report .cpn-track{height:13px!important;margin-top:-5px;background:linear-gradient(#5d5138,#5d5138) 0 6px/100% 1.5px no-repeat,repeating-linear-gradient(90deg,#8a7b5c 0 1px,#0000 1px 10%)!important} & .bk-report .cpn-avg{background:#1b2430!important} & .bk-report .cpn-track>i{margin-top:5px}
  & .bk-report .cpn-me{border-color:#fbf4e2!important} & .bk-report .cpn-go{background:#1c3a5c!important;color:#fffaf0!important;border-radius:3px!important}
}
@media(min-width:1000px) and (max-width:1500px){"""+A('State')+""".bk-on{& .bk-report li:nth-child(n+3){grid-template-columns:96px 104px minmax(0,1fr)!important;padding-block:8px!important} & .bk-report li:nth-child(n+3)>b{font-size:19px!important} & .bk-report li:nth-child(n+3)>small{grid-area:2/1/3/4!important;padding-top:3px} & .bk-report li:nth-child(n+3)>.cpn-track{align-self:center;margin:0!important} & .bk-report li:nth-child(-n+2)>b{font-size:40px!important}}}
@media(max-width:1399px){"""+A('State')+""".bk-on{& .bk-report h3{font-size:21px!important;padding-right:84px!important} & .bk-state{width:74px;height:60px;right:16px;top:16px} & .cp-nation.bk-report{padding:16px 16px 8px!important} & .bk-report .cpn-next{display:grid!important;gap:6px!important} & .bk-report .cpn-go{padding:8px 14px!important;min-height:38px!important;justify-self:start;font-size:15px!important} & .nation-atlas select{font-size:15px!important}}}
"""
# Press
c+=A('News')+""".bk-on{
  & .mp-A{background:#efe5cf url("../assets/scenes/wide-paper.webp") 0 0/900px auto!important;border-radius:1px!important;box-shadow:6px 7px 0 -2px #d6c9a8,10px 12px 0 -3px #b9ab88,0 30px 44px -14px #000e!important}
  & .bk-news{display:grid!important;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);column-gap:24px;align-items:start}
  & .bk-cut{--t0:#1d1b17;--t1:#3c382f;--t2:#77705f;--t3:#a99f88;--t4:#e6dcc3;grid-row:1/span 2;display:block;position:relative;aspect-ratio:16/10;border:1.5px solid #1d1b17;overflow:hidden}
  & .bk-cut svg{display:block;width:100%;height:100%}
  & .bk-cut::after{content:"";position:absolute;inset:0;background:radial-gradient(#1d1b1747 .7px,#0000 1px) 0 0/4px 4px}
  & .bk-news>p{grid-column:2;margin:0 0 14px!important;font-size:19px!important;line-height:1.5!important;text-align:left} 
  & .bk-cut .bk-shift{position:absolute;inset:0}
  /* sections and remarks are set in type, with rules in place of boxes */
  & .mp-A .mp-filter{border:0!important;background:none!important;padding:0!important;gap:22px!important} & .mp-A .mp-filter button{background:none!important;color:#3b3527!important;border:0!important;border-radius:0!important;padding-inline:0!important;font:500 16px var(--serif)!important} & .mp-A .mp-filter button.on,& .mp-A .mp-filter button[aria-pressed="true"],& .mp-A .mp-filter button[aria-current]{color:#14120f!important;font-weight:700!important;box-shadow:inset 0 -3px #8c2f2c!important}
  & .mp-nav button{background:#d9cba6!important;color:#2a2619!important;border:0!important;border-radius:2px 2px 0 0!important;font:600 16px var(--serif)!important;box-shadow:0 3px 6px #0007!important} & .mp-nav button:is(.on,[aria-pressed="true"],[aria-current],[aria-selected="true"]){background:#f6ecd4!important;box-shadow:inset 0 -3px #8c2f2c,0 3px 6px #0007!important}
  & .mp-A .mp-opinion{border:0!important;border-block:1px solid #1d1b17!important;border-radius:0!important;background:none!important;padding-inline:0!important} & .mp-A .c105-compare{border:0!important;border-bottom:1px solid #8a7b5c!important;border-radius:0!important;background:none!important} & .mp-A .c105-compare>summary{padding-left:0!important}
  & .mp-A .mp-index .pd-ico{display:none!important} & .mp-A .mp-index button{display:block!important;border-left:0!important;padding-left:0!important}
  & .bk-news>figure{border:0!important;background:none!important;border-block:3px double #1d1b17!important;border-radius:0!important} & .bk-news>figure{grid-column:2;float:none!important;width:auto!important;margin:0!important}
}
"""

# Stories
c+=A('Stories')+'''.bk-on{isolation:isolate;position:relative!important;background:#0c1420!important;
  & >.bk{position:absolute!important;inset:0!important;z-index:-1!important;overflow:hidden;pointer-events:none;display:block!important;margin:0!important;padding:0!important;width:auto!important;max-width:none!important}
  & .bk-pic{position:absolute;left:0;right:0;top:0;height:var(--edge,690px);background:#0c1420 right top/cover no-repeat}
  & .bk-pic::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#0a1220f2 0,#0a1220e6 46%,#0a1220a6 58%,#0a122026 72%,#0a122000 80%),linear-gradient(180deg,#0a122000 66%,#0c1420 100%)}
  & >header.scene{background:none!important;border:0!important}
  & .sty-pane,& .sty-pane .ch67-card,& .sty-pane .bst{background:none!important;box-shadow:none!important;border:0!important}
  & .sty-pane .bst>img.bst-art{display:none!important}
  & .sty-pane .bst-t>h3{font-size:clamp(34px,3.1vw,54px)!important;line-height:1.08!important;text-shadow:0 2px 14px #0a1220!important}
  & .sty-pane .sty-why{text-shadow:0 1px 8px #0a1220,0 0 2px #0a1220!important;max-width:34em!important}
  & .sty-pane .opts>.chx,& .sty-pane .opts>button{border-radius:3px!important;background:#f0e6cf url("../assets/scenes/wide-paper.webp") 0 0/900px auto!important;box-shadow:0 16px 26px -10px #000c,0 2px 6px #0008!important;transition:transform .16s ease-out}
  & .sty-pane .opts>.chx:has(>button:not(:disabled):hover){transform:translateY(-2px)}
  & .bk-has{position:relative;padding-left:150px!important;min-height:122px!important}
  & .bk-has>.bk-print{position:absolute;left:10px;top:10px;bottom:10px;width:128px;border:4px solid #fffaf0;box-shadow:0 3px 8px #0007;overflow:hidden;background:#173a5f}
  & .bk-has>.bk-print svg{display:block;width:100%!important;height:100%!important;object-fit:cover}
}
@media(max-height:780px),(max-width:1299px){'''+A('Stories')+'''.bk-on{
  & .bk-pic{background-position:right -190px top;background-size:auto 560px}
  & .sty-pane .bst-t>h3{font-size:34px!important;margin:2px 0 4px!important}
  & .sty-pane .sty-why{font-size:16.5px!important;line-height:1.42!important;max-width:42em!important;margin:0 0 8px!important}
  & .sty-pane .bst-t{padding-top:0!important;margin-top:-10px!important}
  & .opts:has(.bk-has){margin-top:0!important;gap:10px 12px!important}
  & .bk-has{padding-left:0!important;min-height:0!important}
  & .bk-has>.bk-print{left:8px;top:8px;bottom:auto;width:66px;height:50px;border-width:3px}
  & .bk-has>button{font-size:16px!important;padding-left:84px!important;min-height:58px!important;display:flex!important;align-items:center}
  & .bk-has>.chx-f{margin-top:4px!important} & .bk-has .chx-w0{margin-bottom:4px!important;font-size:15px!important;line-height:1.35!important}
}}
@media(prefers-reduced-motion:reduce){'''+A('Stories')+'''.bk-on .sty-pane .opts>.chx{transition:none!important;transform:none!important}}
'''
c+='''@media(min-width:1600px){'''+A('Justice')+'''.bk-on{& .bk-pic{background-size:121% auto} & .bk-rise{display:block;grid-area:4/1/5/3;width:220px;height:76px;margin-top:4px} & .cpj-row>.bk-told>em{margin-left:16px!important} & .cpj-weak{padding-top:44px!important} & .cpj-row>.cpj-s:nth-child(-n+5){margin-right:22px} & .cpj-row :is(span,em){color:#3a3324!important} & .cpj-weak p{color:#eef1ec!important} & .bk-rise{margin-top:-4px!important} & .cpj-weak>h2{font-size:54px!important} & .cpj-row.bk-file{margin-bottom:34px!important} & .cpj-hundred{width:432px!important;justify-self:end!important}}}
@keyframes bkLight{50%{opacity:.35}} '''+A('Justice')+'''.bk-on .bk::before{content:"";position:absolute;z-index:1;left:38%;right:0;top:0;height:520px;background:radial-gradient(60% 70% at 56% 0,#f4f2d238,#0000);animation:bkLight 11s ease-in-out infinite}
@media(prefers-reduced-motion:reduce){'''+A('Justice')+'''.bk-on .bk::before{animation:none}}
@media(min-width:1600px){'''+A('Laws')+'''.bk-on{& .ch67-bar{border:0!important} & .ch67-reg{display:grid!important;grid-template-columns:1fr 1fr;column-gap:56px;padding:8px 22px 14px!important;border-top:0!important;border-radius:5px 5px 0 0;background:linear-gradient(90deg,#0000 42%,#3b2c1226 47%,#3b2c1266 49.8%,#2a1e0a80 50%,#fff6 50.3%,#fff0 54%),linear-gradient(90deg,#7c2821 0 7px,#cdbf9c 7px 9px,#f8efd8 9px 11px,#cdbf9c 11px 13px,#0000 13px calc(100% - 13px),#cdbf9c calc(100% - 13px) calc(100% - 11px),#f8efd8 calc(100% - 11px) calc(100% - 9px),#cdbf9c calc(100% - 9px) calc(100% - 7px),#7c2821 calc(100% - 7px)),#f0e6cf url("../assets/scenes/wide-paper.webp") 0 0/900px!important} & .ch67-row{grid-template-columns:84px 76px 62px minmax(0,1fr) 62px!important;grid-template-rows:auto auto;gap:4px 14px!important;padding:16px 8px 12px!important;align-content:start} & .ch67-row>.ch67-art{grid-area:1/1/3/2!important} & .ch67-row>.ch67-t{grid-area:1/2/2/6!important} & .ch67-row>:nth-child(3){grid-area:2/2!important} & .ch67-row>:nth-child(4){grid-area:2/3!important} & .ch67-row>:nth-child(5){grid-area:2/4!important;white-space:nowrap;display:flex!important;flex-wrap:nowrap!important;gap:6px}} '''+A('Draft')+'''.bk-on .bk-deskpen{display:block}} '''+A('Executive')+'''.bk-on .bk-talk>.chx>button{min-height:46px!important} '''+A('Executive')+'''.bk-on .bk-talk>.chx>button.bk-short{font-size:0!important;&::before{content:attr(data-short) / "";font:600 16px/1.3 var(--sans);color:#1a1408}} '''+A('Executive')+'''.bk-on .bk-speech .xg-r-b>.it{display:grid!important;grid-template-columns:1fr 1.15fr!important;column-gap:34px;& >*{grid-column:1/-1} & >p:first-of-type{grid-column:1!important} & >p.why{grid-column:2!important}}
'''
# Justice, the trend in place of a third "65%", and the two bills as cards that say what they do
c+="""
"""+A('Justice')+""".bk-on{
  & .bk-does{display:block;margin-top:5px;font:400 14.5px/1.35 var(--sans);color:#3a3324;text-wrap:pretty}
  & .cpj-do button.bk-bill{width:272px;padding:13px 16px 46px!important;align-self:stretch}
  & .cpj-do button.bk-bill::after{content:"Draft this bill" / "";display:inline-block;margin-top:9px;padding:7px 14px;background:#8c2f2c;color:#fff6e2;border-radius:3px;font:600 14.5px/1.2 var(--sans)} & .cpj-do button.bk-bill:is(:hover,:focus-visible)::after{background:#a53a35}
  & .cpj-do{align-items:stretch}
  & .cpj-row.bk-file::before{display:none}
  @media(min-width:1000px){
    & .cpj-row .bk-clip{left:22px;right:auto;top:-16px}
    & .cpj-row>.cpj-s:nth-child(-n+5){margin-right:34px!important}
    & .cpj-row>.cpj-s.bk-trend{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:0!important;align-content:center!important;align-self:stretch!important}
    & .bk-trend>b{position:absolute!important;width:1px!important;height:1px!important;overflow:hidden;clip-path:inset(50%)}
    & .bk-trend>small{grid-area:1/1!important} & .bk-trend>span{grid-area:3/1!important;font-size:14px!important}
    & .cpj-row>.bk-trend>em{grid-area:2/1!important;margin:1px 0 0!important;font:500 25px/1.15 var(--serif)!important;color:#1b2430!important;border:0!important;transform:none!important;padding:0!important;position:static!important;text-transform:none!important;letter-spacing:0!important;width:auto!important}
    & .bk-trend>.bk-rise{display:block!important;grid-area:4/1!important;width:100%!important;height:auto!important;aspect-ratio:300/108;margin:6px 0 0!important}
    & .bk-rise .bk-wash{fill:#24507f!important;stroke:none!important;opacity:.13!important} & .bk-rise .bk-v{font:600 17px var(--serif);fill:#24507f} & .bk-rise .bk-v.bk-now{font-size:21px;fill:#9c2b26} & .bk-rise circle.bk-now{fill:#9c2b26}
  }
}
@media(min-width:1600px){"""+A('Justice')+""".bk-on{& .cpj-weak{padding-top:0!important;margin-top:-26px!important} & .cpj-weak>h2{font-size:51px!important} & .cpj-do button.bk-bill{padding-bottom:6px!important} & .cpj-weak{margin-bottom:-44px!important} & .cpj-hundred{margin-bottom:-54px!important;padding-bottom:48px!important} & .cpj-row.bk-file{grid-template-columns:minmax(0,1.02fr) minmax(0,.66fr) minmax(0,.62fr)!important} & .cpj-row>.cpj-s:nth-child(7){align-self:center!important}}}
@media(min-width:1000px) and (max-width:1399px){"""+A('Justice')+""".bk-on{& .cpj-do button.bk-bill{width:218px;padding:9px 12px 44px!important} & .bk-does{font-size:13px!important;line-height:16px!important} & .cpj-do button.bk-bill::after{margin-top:6px;padding:5px 11px;font-size:13.5px} & .cpj-row>.bk-trend>em{font-size:18px!important} & .bk-trend>span{font-size:12.5px!important}}}
"""
c+="""
@media(min-width:1000px) and (max-height:740px){"""+A('Justice')+""".bk-on{& .bk-does{display:none!important} & .cpj-do button.bk-bill{padding:8px 12px 38px!important;white-space:nowrap;width:auto} & .cpj-do button.bk-bill::after{display:block!important;width:max-content;margin-top:5px!important} & .cpj-do{flex-wrap:wrap} & .cpj-do>small{flex:1 0 100%} & .cpj-weak h2+p{display:none} & .cpj-weak h2{font-size:38px!important;margin:4px 0 8px!important} & .cpj-do{margin-top:8px!important}}}
"""
c+="""
"""+A('Elections')+""".bk-on{& .bk-us-map .bk-keybox{fill:#d9c9bd;stroke:#fff6df;stroke-width:4} & .bk-us-map text.bk-key{font:500 27px var(--sans);text-anchor:start;fill:#fff2d6;stroke:#0a1220;stroke-width:4px}}
@media(min-width:1600px) and (max-height:960px){"""+A('Elections')+""".bk-on .pc-arc>svg{width:min(440px,31vw)!important}}
@media(max-width:999px){"""+A('Justice')+""".bk-on{& .subnav::after{right:0!important;left:-84px!important} & .cpj-weak{margin-bottom:0!important} & .cpj-hundred{margin-bottom:-20px!important} & .cpj-do button.bk-bill{padding-bottom:16px!important;border-radius:3px!important}}}
@media(min-width:1000px) and (max-width:1399px){"""+A('Justice')+""".bk-on .cpj-row .bk-clip{left:-4px;top:-20px}}
"""
c+=A('Laws')+""".bk-on{& .bst-law .bst-a{max-width:700px!important} & .bst-law{padding-left:0!important} & .bst-law .bst-print{margin-left:0!important} & .ch67-row .ch67-chip[data-k=inforce]{display:none!important} & .ch67-row .ch67-t>b{text-wrap:balance} & .ch67-search{max-width:620px!important}}
@media(min-width:1400px){"""+A('Laws')+""".bk-on .bk-pic::after{background:linear-gradient(90deg,#0a1220ea 0,#0a1220dc 52%,#0a1220a8 62%,#0a122010 74%),linear-gradient(180deg,#0a122000 62%,#0c1420 100%)}}
/* small labels above a heading are written as plain words, not capitals (docs/AI-LOOK-REVIEW.md) */
html body .dossier-metric.dossier-metric.dossier-metric .dossier-label,html body #main-content small{text-transform:none!important;letter-spacing:.01em!important}
@media(min-width:1600px){"""+A('Laws')+""".bk-on{& .bst-law{margin-bottom:-10px!important} & .ch67-bar{margin-bottom:-4px!important} & .ch67-row{padding:12px 8px 10px!important} & .ch67-reg{padding-top:4px!important}}}
@media(min-width:1000px){"""+A('Justice')+""".bk-on .cpj-row .bk-clip{left:-6px;right:auto;top:-22px}}
"""
c+=A('Justice')+""".bk-on{& .bk-prop,& .bk-vi{display:none} & .bk-px{font-style:normal}
 @media(min-width:1600px){
  & .cpj-row>.cpj-s:nth-child(1){grid-row:1} & .cpj-row>.bk-prop{grid-area:2/1;display:grid!important} & .cpj-row>.cpj-s:nth-child(3){grid-row:3} & .cpj-row>.cpj-s:nth-child(5){grid-row:4}
  & .cpj-row>.cpj-s:nth-child(7){grid-area:1/2/5/3} & .cpj-row>.cpj-s:nth-child(9){grid-area:1/3/5/4} & .cpj-row>.bk-under{grid-area:1/1/5/2} & .cpj-row>.bk-over{grid-area:1/2/5/4}
  & .bk-px{display:none} &.bk-on .cpj-row.cpj-row>.cpj-s:nth-child(1)>small{font-size:0!important} & .bk-vi{display:block;font-style:normal;font-size:16px}
  & .cpj-row>.bk-prop{grid-template-columns:132px 92px minmax(0,1fr)!important;align-items:center;gap:0 14px!important;margin-right:34px!important;padding:3px 0 4px!important;border-bottom:1px solid #8a7b5c66!important} & .bk-prop>small{font-size:16px!important} & .cpj-row>.bk-prop>b{text-align:right;font:400 29px/1.05 var(--serif)!important} & .bk-prop>span{font-size:15px!important;color:#1b2430!important}
  & .cpj-row>.cpj-s:nth-child(-n+5){padding-block:3px 4px!important} & .cpj-row>.cpj-s:nth-child(-n+5)>b{font-size:29px!important}
 }
 & .bk-rise circle{stroke:#fbf4e2;stroke-width:2} & .bk-rise text{font:500 13px var(--sans)!important}
}
@media(min-width:1400px){"""+A('Justice')+""".bk-on .bk-pic::after{background:linear-gradient(90deg,#0a1220e6 0,#0a1220dc 28%,#0a1220a8 40%,#0a122000 51%),linear-gradient(180deg,#0a122000 80%,#0c1420 100%)}}
@media(min-width:1600px){"""+A('Elections')+""".bk-on{& .camp-plan .cp-fig .cp-bar{display:block!important;height:6px!important;margin-top:6px!important;background:#d8c9a2!important} & .bk-unit{font-weight:400}}
 """+A('Laws')+""".bk-on{& .subnav{margin-bottom:0!important} & .ch67-bar{margin-top:-14px!important} & .bst-law{margin-bottom:10px!important;padding-top:6px!important} & .ch67-reg{margin-top:12px!important} & .ch67-fc{min-height:38px!important}}}
@media(max-width:1599px){"""+A('Elections')+""".bk-on .bk-unit{display:none}}
"""
c+="""@media(max-width:999px){"""+A('Office')+""".bk-on .dk-list::after{content:none!important}"""+A('Office')+""".bk-on .dk-list::before{content:none!important}}
@media(min-width:1600px){"""+A('Justice')+""".bk-on .cpj-row.cpj-row>.cpj-s:nth-child(1)>small{line-height:0!important} """+A('Laws')+""".bk-on{& .ch67-row>*{align-self:start!important} & .ch67-row>.ch67-art{margin-top:3px!important}}
 """+A('Elections')+""".bk-on{& .bk-us-map{overflow:visible} & .bk-us-map text.bk-key{font-size:31px}}}
@media(max-width:1599px){"""+A('Elections')+""".bk-on .bk-kw{display:none}}
"""+A('Laws')+""".bk-on .ch67-lead .bk-suit{all:unset;cursor:pointer;color:#f0c67c;text-decoration:underline;text-underline-offset:3px} """+A('Laws')+""".bk-on .ch67-lead .bk-suit:focus-visible{outline:2px solid #f0c67c;outline-offset:3px}
"""
c+='@media(min-width:1400px){'+A('Justice')+""".bk-on{& .cpj-do button.bk-bill{display:flex!important;flex-direction:column;align-items:flex-start!important;justify-content:flex-start!important} & .cpj-do button.bk-bill::after{margin-top:auto!important} & .bk-does{padding-bottom:9px}}}
"""
c+=A('Draft')+""".bk-on :is(.dfs-chip,.dfstart>h3,.draft-editor label,.draft-editor .lab){text-transform:none!important;letter-spacing:.01em!important}
"""
c+=A('Elections')+""".bk-on .bk-key{display:none}
@media(min-width:1400px){"""+A('Elections')+""".bk-on .bk-key{display:flex;justify-content:center;gap:22px;margin-top:7px;font:500 14px/18px var(--sans);color:#fff2d6;text-shadow:0 1px 6px #0a1220;white-space:nowrap}
 """+A('Elections')+""".bk-on .bk-key{& span{display:inline-flex;align-items:center} & i{width:13px;height:13px} & i+i{margin-right:7px} & .bk-k-safe i{background:#2f74a6} & .bk-k-safe i+i{background:#a8472f} & .bk-k-lean i{background:#5ba6d3} & .bk-k-lean i+i{background:#d5714f} & .bk-k-near i{background:#a5d8f2;box-shadow:0 0 0 1.5px #fff6df} & .bk-k-near i+i{background:#f6b59b}}}
@media(min-width:1600px){"""+A('Elections')+""".bk-on .pc-arc>svg{width:min(408px,31vw)!important}
 """+A('Laws')+""".bk-on{& .ch67-bar{margin:-60px 0 0!important;padding-left:104px!important;position:relative;z-index:2;pointer-events:none} & .ch67-bar *{pointer-events:auto} & .ch67-search>span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)} & .ch67-row>:nth-child(3)::before{content:"Passed "} & .ch67-row>:nth-child(4)::after{content:" law"} & .ch67-row{grid-template-columns:84px 128px 96px minmax(0,1fr) 62px!important}}
 """+A('Justice')+""".bk-on{& .bk-prop>em{grid-column:3;font-size:14px!important;color:#3a3324!important} & .bk-prop>small,& .bk-prop>b{grid-row:1/3}}}
"""
c+='@media(min-width:1400px){'+A('Elections')+""".bk-on .bk-key span+span{margin-left:22px!important}}
@media(min-width:1600px){"""+A('Laws')+""".bk-on{& .ch67-row>*::after{color:inherit!important} & .ch67-row>:nth-child(4)::after{color:#2a2619!important} & .ch67-bar{margin-top:-53px!important} & .bk-pic{background-position:right 88%!important}}
 """+A('Justice')+""".bk-on{& .bk-prop>em{font-style:normal!important} & .bk-viol{display:none}}}
"""
c+=A('Elections')+""".bk-on .bk-us-map .bk-lit{opacity:.35}
@media(min-width:1400px) and (max-width:1599px){"""+A('Elections')+""".bk-on .bk-key{display:none} """+A('Justice')+""".bk-on .cpj-do button.bk-bill{padding-bottom:10px!important}}
@media(min-width:1400px){"""+A('Elections')+""".bk-on .bk-us-map text{font-size:36px}}
@media(min-width:1600px){"""+A('Laws')+""".bk-on{& .ch67-row{grid-template-rows:1fr auto!important} & .ch67-row>*{align-self:end!important} & .ch67-row>:is(.ch67-art,.ch67-t){align-self:start!important} & .ch67-row>*{line-height:22px} & .ch67-search input{background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18' fill='none' stroke='%23d9ccac' stroke-width='2'%3E%3Ccircle cx='7.5' cy='7.5' r='5.5'/%3E%3Cpath d='M12 12l5 5'/%3E%3C/svg%3E") 12px 50%/17px no-repeat #0c1624!important;padding-left:40px!important}}
 """+A('Justice')+""".bk-on .cpj-do button.bk-bill{padding-bottom:12px!important;padding-top:11px!important}}
"""
c+=A('Justice')+""".bk-on{& .bk-does strong{display:block;margin-top:3px;font-weight:600;color:#1b2430} & .bk-opens{font-style:normal}}
@media(max-width:1399px){"""+A('Justice')+""".bk-on .bk-opens{display:none}}
@media(min-width:1600px){"""+A('Justice')+""".bk-on{& .cpj-do>small{font-size:16px!important;color:#eef1ec!important} & .cpj-row>.cpj-s:nth-child(-n+5)>:is(span,em),& .bk-prop>:is(span,em){font-size:15px!important} & .cpj-hundred{padding-bottom:40px!important}}}
"""
c+='@media(min-width:1400px) and (max-width:1599px){'+A('Justice')+""".bk-on .cpj-row>.cpj-warn:nth-child(7)>em{right:14px;bottom:-16px;font-size:12px!important;padding:4px 7px!important}}
"""
# the chamber: the room itself across the top, its carpet under the seats and the bills as sheets of paper
c+=A('Legislature')+""".bk-on{isolation:isolate;background:#10212a!important;
  & >.bk{position:absolute!important;inset:0!important;z-index:-1!important;overflow:hidden;pointer-events:none;display:block!important;margin:0!important;padding:0!important;width:auto!important;max-width:none!important}
  & .bk-wall{position:absolute;left:0;right:0;top:0;height:var(--edge,140px);background:#1b2a28 right bottom/cover no-repeat}
  & .bk-wall::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#0b131aee 0,#0b131ae0 46%,#0b131a8c 60%,#0b131a14 74%,#0b131a00 80%)}
  & .bk-top{position:absolute;left:0;right:0;top:var(--edge,140px);bottom:0;background:radial-gradient(1000px 620px at 34% 420px,#2c5a61 0,#1c3c47 46%,#10212a 100%)!important}
  & .bk-top::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#0007 0,#0000 34px),repeating-linear-gradient(90deg,#ffffff05 0 2px,#0000 2px 6px)}
  & .bk-top::after{content:"";position:absolute;inset:0 0 auto;height:5px;background:linear-gradient(#b0774c,#5d3520)}
  & .cir-plate{display:none!important} & .cir-mast{background:none!important;border:0!important;box-shadow:none!important}
  & .ch70-board :is(.lgx-seating,.lgx-biz,.lgx-own){background:none!important;border:0!important;box-shadow:none!important}
  & .ch70-board .lgx-seating{border-right:0!important}
  & .lgx-biz-row{background:#f6ecd6!important;border:0!important;border-radius:3px!important;box-shadow:0 12px 18px -9px #000c,0 1px 3px #0007!important}
  & .lgx-biz-row.shown{background:#fff6df!important;box-shadow:0 0 0 2px #ecc77c,0 12px 18px -9px #000c!important}
  & .lgx-stage{background:none!important;border:0!important;padding:0!important;color:#6d3d12!important;font:600 14px/1.3 var(--sans)!important;white-space:nowrap}
  & .lgx-swing button{background:#f6ecd6!important;border-color:#f6ecd6!important}
  & .hemi .seat-tile[fill="#26323e"]{fill:#1c2933}
}
"""
# bills waiting for a signature, folded to one line where the page has another subject
c+=A('Legislature')+" .bill-fold,"+A('Executive')+""" .bill-fold{display:block!important;margin:0 0 18px!important;padding:0!important;border:0!important;background:none!important;box-shadow:none!important;
  & >summary{display:flex!important;align-items:baseline;gap:6px 18px;flex-wrap:wrap;cursor:pointer;list-style:none;padding:13px 20px!important;border-radius:3px!important;background:#f6ecd6!important;color:#1d2530!important;box-shadow:0 12px 18px -9px #000c,0 1px 3px #0007}
  & >summary::-webkit-details-marker{display:none} & >summary::before{content:none!important}
  & >summary>b{font:500 21px/1.2 var(--serif)!important;color:#1d2530!important} & >summary>span{flex:1 1 300px;font:400 15px/1.4 var(--sans)!important;color:#4d4431!important}
  & >summary>em{font:600 15px/1.3 var(--sans)!important;color:#7c2821!important} & >summary>em::after{content:" ▾"} &[open]>summary>em::after{content:" ▴"}
  & >summary:is(:hover,:focus-visible){outline:2px solid #ecc77c;outline-offset:1px} &[open]>summary{margin-bottom:12px!important}}
"""
# courts: the headline stays off the pale columns, the way to the case is a button
c+=A('Courts')+""".bk-on{
  & .bk-pic::after{background:linear-gradient(90deg,#0a1220ec 0,#0a1220dc 38%,#0a12208c 46%,#0a122010 56%,#0a122000 60%),linear-gradient(180deg,#0a122000 78%,#0c1420 100%)}
  & .ct-lead p{max-width:560px!important} & .ct-open{margin:12px 0 0!important;padding:10px 20px!important;border:0!important;border-radius:3px!important;background:#ecc77c!important;color:#1b2430!important;font:600 16px/1.2 var(--sans)!important;box-shadow:0 8px 14px -6px #000a!important}
  & .ct-open:is(:hover,:focus-visible){background:#f6d894!important}
  & .judicial-bench .jus .jus-chief{top:auto!important;transform:translate(-50%,-100%)!important} & .judicial-bench .judicial-profile-meta>small{min-height:2.8em!important;display:block!important}
}
"""
# economy: the headline keeps clear of the buildings
c+=A('Economy')+""".bk-on{
  & .cp-econ>header h2{font-size:clamp(34px,2.7vw,48px)!important;max-width:820px!important;text-wrap:balance}
  & .cp-valmap figcaption{display:flex!important;flex-wrap:wrap;align-items:center;gap:6px 12px} & .cp-valmap{display:flex!important;flex-direction:column}
  & .cpv-t{flex:0 0 100%;order:-1;font:500 19px/1.25 var(--serif)!important;color:#1b2430!important;text-align:left}
  & .cp-bigchart .cp-vs{stroke:#8a4b2c!important} & .cp-bigchart .cp-vs-t{fill:#8a4b2c!important}
}
"""
c+=A('Courts')+""".bk-on{
  & .ct-lead{display:grid!important;grid-template-columns:minmax(0,1fr) auto;column-gap:26px;align-items:end;max-width:600px!important;margin:6px 0 14px!important} & .ct-lead>:is(.command-kicker,h3){grid-column:1/-1} & .ct-lead>p:last-child{grid-column:1/-1}
  & .ct-open{margin:0 0 4px!important}
}
"""
c+=A('Economy')+""".bk-on{
  & .cp-econ>header{display:flex!important;flex-wrap:wrap;align-items:center;gap:6px 24px} & .cp-econ>header>:is(.cp-kick,h2){flex:0 0 100%!important} & .cp-econ>header>.cp-verdict-sub{flex:0 1 auto!important;max-width:600px!important;margin:0!important}
  & .cpv-key{flex:0 0 100%!important} & .cp-econ{margin-top:-14px!important}
}
"""
# a story in a smaller window: its words reach further over the picture, so the dark does too
c+="""@media(max-width:1299px){"""+A('Stories')+""".bk-on .bk-pic::after{background:linear-gradient(90deg,#0a1220f5 0,#0a1220ee 60%,#0a1220c4 72%,#0a122059 86%,#0a122014 100%),linear-gradient(180deg,#0a122000 66%,#0c1420 100%)!important}}
"""
# Elections: the home district and the campaign office
c+=A('Elections')+""".bk-on:is([data-bk=district],[data-bk=campaign])[data-bk]{isolation:isolate;
  & .bk-pic{position:absolute;left:0;right:0;top:0;height:var(--edge,420px);background:#1b2432 center bottom -14px/auto 490px no-repeat}
  & .bk-pic::after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse 52% 62% at 50% 24%,#0a1220cc 30%,#0a122000 100%),linear-gradient(180deg,#0a122000 82%,#0a1220a6 88%,#0c1420 100%)}
  & .el-vs{background:none!important;border:0!important;box-shadow:none!important}
  & .vs-verdict{text-shadow:0 2px 12px #0a1220} & .vs-note,& .vs-when,& .vs-kick{color:#f4e9d0!important;text-shadow:0 1px 6px #0a1220}
}
@media(min-width:1400px){"""+A('Elections')+""".bk-on[data-bk=district][data-bk]{& .vs-mid{justify-content:flex-start!important;gap:0;padding-top:0!important;margin-top:-20px} & .vs-verdict{margin:0 0 10px!important} & .vs-bar{margin:0!important;height:28px!important} & .vs-note{margin-top:7px!important}
  & .rk-phase{align-items:center!important;grid-template-columns:minmax(0,1fr) 340px!important;gap:16px!important;height:72px;padding:0!important;transform:translateY(12px)} & .rk-track{width:340px!important} & .rk-track li>:is(b,small){display:block!important;margin-left:0!important} & .rk-phase h2{font-size:22px!important;line-height:28px!important;white-space:nowrap}}}
"""+A('Elections')+""".bk-on[data-bk=campaign][data-bk]{
  & .bk-pic{background-position:right top;background-size:auto max(104%,570px);background-position:right -16px}
  & .bk-pic::after{background:linear-gradient(90deg,#0a1220f5 0,#0a1220f0 37%,#0a1220a6 46%,#0a122000 57%),linear-gradient(180deg,#0a122000 84%,#0c1420 100%)}
  & .bk-off{display:none!important}
  & .rk-next{display:block!important;background:none!important;border:0!important;box-shadow:none!important;padding:8px 0 0!important;min-height:clamp(300px,46vh,424px)} & .rk-next-pa{display:none!important}
  & .rk-next>div{max-width:650px} & .rk-next h2{font-size:clamp(30px,2.7vw,44px)!important;line-height:1.14!important;margin:6px 0 12px!important} & .rk-next p{font-size:17px!important;line-height:26px!important;color:#f4e9d0!important}
  & .rk-next-go{display:flex!important;flex-wrap:wrap;gap:12px;margin-top:18px!important;justify-content:flex-start!important}
  & .bk-figs{display:flex!important;gap:32px;margin-top:20px} & .bk-figs .elh-fig{display:flex;align-items:baseline;gap:8px;background:none!important;border:0!important;padding:0!important;min-width:0} & .bk-figs b{font-size:24px!important} & .bk-figs small{font-size:15px!important;color:#f4e9d0!important}
}
"""
c+=A('Elections')+""".bk-on[data-bk=district][data-bk] .cp-inst{margin:0 0 8px!important;width:100%!important;max-width:none!important;text-align:left!important;left:0!important;justify-self:start!important}
"""+A('Elections')+""".bk-on[data-bk=campaign][data-bk]{& .bk-figs b{font-family:var(--serif)!important;font-size:28px!important}
  & .cp-road{"""+PAPER+""";border:0!important;border-radius:3px!important;box-shadow:0 18px 40px #0009!important;padding:14px 24px 14px!important;color:#2a2619!important}
  & .cp-road .cp-map,& .cp-road .cp-kick{display:none!important} & .cp-road h2{color:#1d2a3a!important;font-size:25px!important;margin:0!important} & .cp-road-h{margin:0 0 4px!important;min-height:0!important}
  & .cp-road tr>:first-child{width:400px!important} & .cp-road :is(th,td){color:#2a2619!important;border-color:#b9a87c!important} & .cp-road :is(th b,th small,th span){color:#2a2619!important;text-transform:none!important;letter-spacing:0!important} & .cp-road tbody th b{font-size:16px!important} & .cp-road thead th{font-size:15px!important;letter-spacing:0!important} & .cp-road thead th.now{color:#8a3a22!important;font-weight:700!important} & .cp-road .now{background:#d9a84433!important}
  & .cp-leg :is(span,small),& .cp-leg{color:#4a4030!important} & .cp-dot.cp-held{background:#b3541e!important;border-color:#b3541e!important;box-shadow:none!important} & .cp-dot.cp-open{background:#1f6b5c!important;border-color:#1f6b5c!important} & .cp-dot.cp-fix{border-color:#8a5a12!important;background:#fff6df!important} & .cp-dot.cp-barred{border-color:#8a8069!important}}
"""
# History: the record open on the table of the archive
c+=A('History')+""".bk-on{isolation:isolate;position:relative!important;background:#24150c!important;
  & >.bk{position:absolute!important;inset:0!important;z-index:-1!important;overflow:hidden;pointer-events:none;display:block!important;margin:0!important;padding:0!important;width:auto!important;max-width:none!important}
  & .bk-wall{position:absolute;left:0;right:0;top:0;height:var(--edge,150px);background:#22160e right bottom/cover no-repeat}
  & .bk-wall::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#120a06f0 0,#120a06dc 30%,#120a0666 48%,#120a0600 62%)}
  & .bk-top{position:absolute;left:0;right:0;top:var(--edge,150px);bottom:0;background:#24150c 0 0/100% 1100px no-repeat}
  & .bk-top::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#ffdf9e59 0,#ffdf9e00 60px),linear-gradient(75deg,#0a0503b8 0,#0a050300 60%)}
  & .bk-top::after{content:"";position:absolute;inset:0 0 auto;height:3px;background:#c98f55}
  & .report-hero{background:none!important;border:0!important;box-shadow:none!important} & .report-hero>:not(.report-hero-heading){display:none!important}
  & .bk-off{display:none!important}
  & section.cp:is(.cp-record,.cp-first){"""+PAPER+""";color:#2a2619!important;padding:22px 26px!important}
  & .cp :is(h2,h3){color:#1d2a3a!important} & .cp :is(p,.cpr-sub,dd,small,.cpr-t){color:#3b3424!important} & .cp :is(b,dt,.cp-kick){color:#2a2619!important} & .cp .cp-kick,& .cp-first dt{color:#7a3d14!important}
  & .cp .cpr-plate :is(b,em):is(b,em){color:#fff6df!important} & .cpr-mk{text-shadow:none!important} & .cpr-mk b{color:#7a3d14!important}
  & .cpr-g{border-color:#b9a87c!important} & .cpr-g b{color:#5a4d33!important} & .cp-line{stroke:#1f6b5c!important;stroke-width:3px!important} & .cpr-ln{border-color:#8a5a12!important;background:#8a5a1299!important}
  & .cpr-face.cpr-badge{background:#1d2a3a!important} & i.cpr-pt{border-color:#f0e6cf!important;background:#b3541e!important} & i.cpr-pt.cpr-w{background:#1f6b5c!important} & i.cpr-pt.cpr-l{background:#a8392f!important}
  & .cpr-y{position:absolute;left:var(--x);top:calc(100% + 6px);transform:translateX(-50%);font:600 14px/18px var(--sans);color:#5a4d33;text-decoration:none} & .cpr-plot{margin-bottom:32px!important}
  & .cpf-card{background:#fffaf0!important;box-shadow:0 8px 16px -8px #0006!important} & .cpf-card :is(li,h3){border-color:#d3c39a!important}
  & .cpr-next :is(li,h3){border-color:#b9a87c!important}
  & .cpf-road li>.cpf-ic{background:#f0e6cf!important;color:#1d2a3a!important;border-color:#8a8069!important} & .cpf-road li.done>.cpf-ic{background:#1d2a3a!important;color:#fff2d6!important;border-color:#1d2a3a!important} & .cpf-road li.now>.cpf-ic{background:#b3541e!important;color:#fff6df!important;border-color:#b3541e!important}
}
"""
c+='@media(min-width:1300px) and (min-height:781px){'+A('History')+""".bk-on .cp-record:has(>.cpr-poster){& .cpr-plot{--ph:150px!important;--band:216px!important} & .cpr-plot.cpr-3{--ph:120px!important;--band:312px!important} & .cpr-poster{width:232px!important} & .cpr-mk.cpr-r1{--top:106px!important;top:106px!important} & .cpr-mk.cpr-r2{--top:208px!important;top:208px!important}}}
"""+A('History')+""" .cpr-mk :is(b,.cpr-t):is(b,span,#_#_#_){background:#ede3ca!important}
"""
c+='@media(max-width:1399px){'+A('Elections')+""".bk-on[data-bk=campaign][data-bk]{& .rk-next>div{max-width:54%} & .rk-next p{font-size:16px!important;line-height:23px!important} & .bk-pic::after{background:linear-gradient(90deg,#0a1220f8 0,#0a1220f2 50%,#0a1220a6 60%,#0a122000 72%),linear-gradient(180deg,#0a122000 84%,#0c1420 100%)} & .rk-next{min-height:270px} & .bk-figs{margin-top:14px} & .bk-pic{background-position:left -300px top -16px}}}
"""
c+='@media(max-width:1399px){'+A('Courts')+""".bk-on .judicial-bench .jus .jus-chief{padding:1px 2px!important;font-size:11px!important;letter-spacing:-.2px!important;max-width:100%}}
"""
c+='@media(min-width:1400px) and (max-width:1599px){'+A('Office')+""".bk-on .dk-hero{& >.office-head-copy{max-width:500px!important} & >.office-head-figs{gap:14px!important} & .office-head-figs dd{font-size:20px!important;white-space:nowrap}}}
"""
c+='@media(min-width:1400px){'+A('Stories')+""".bk-on{& .bk-pic{background-size:auto 660px!important;background-position:right top!important} & .bk-pic::after{background:linear-gradient(90deg,#0a1220f0 0,#0a1220e6 50%,#0a1220b0 64%,#0a122026 78%,#0a122000 86%),linear-gradient(180deg,#0a122000 500px,#0c1420 655px)!important}}}
"""
c+=A('Economy')+""".bk-on header:has(.cp-econ-go) h2{max-width:none!important;padding-right:max(228px,calc(100% - 820px))!important;flex:0 0 100%!important}
"""+A('Economy')+""".bk-on header:has(.cp-econ-go) .cp-verdict-sub{flex:0 0 100%!important;max-width:none!important;padding-right:max(228px,calc(100% - 700px))!important;margin:6px 0 0!important}
"""+A('Legislature')+""".bk-on .hemi .seat-tile[fill="#26323e"]{fill:#31424f!important;stroke:#e6edf3!important;stroke-width:2.2px!important}
"""
# People: a corridor of the capitol, where members are met
BK='& >.bk{position:absolute!important;inset:0!important;z-index:-1!important;overflow:hidden;pointer-events:none;display:block!important;margin:0!important;padding:0!important;width:auto!important;max-width:none!important}'
c+=A('People')+""".bk-on{isolation:isolate;position:relative!important;background:#0c1420!important;
  """+BK+"""
  & .bk-pic{position:absolute;left:0;right:0;top:0;height:var(--edge,540px);background:#3a2c1e right 62%/cover no-repeat}
  & .bk-pic::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#0a1220d9 0,#0a1220d4 46%,#0a1220a8 58%,#0a12203d 76%,#0a122026 100%),linear-gradient(180deg,#0a122080 0,#0a122000 90px,#0a122000 84%,#0c1420 100%)}
  & header.scene{background:none!important;border:0!important;box-shadow:none!important} & header.scene>.scene-paint{display:none!important}
  & .bst-people{background:none!important;border:0!important;box-shadow:none!important} & .bst-people>.bst-art,& .bst-people::before,& .bst-people::after{display:none!important}
  & .bst-t{text-shadow:0 1px 8px #0a1220}
}
"""
# a legislator's view of the executive: the cabinet room, its members as papers on the table
c+=A('Executive')+""".bk-on[data-bkx~=chief][data-bk=cabinet][data-bk]{isolation:isolate;position:relative!important;background:#24150c!important;
  """+BK+"""
  & .bk-wall{position:absolute;left:0;right:0;top:0;height:var(--edge,150px);background:#20423f right bottom/cover no-repeat}
  & .bk-wall::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#0c1614f2 0,#0c1614e0 38%,#0c161480 50%,#0c161400 64%)}
  & .bk-top{position:absolute;left:0;right:0;top:var(--edge,150px);bottom:0;background:#24150c 0 0/100% 1100px no-repeat}
  & .bk-top::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#ffdf9e59 0,#ffdf9e00 60px),linear-gradient(75deg,#0a0503b8 0,#0a050300 60%)}
  & .bk-top::after{content:"";position:absolute;inset:0 0 auto;height:4px;background:#c98f55}
  & .xhero{background:none!important;border:0!important;box-shadow:none!important} & .xhero .scene-paint{display:none!important}
  & .xg-sec{background:none!important;border:0!important;box-shadow:none!important;padding-left:0!important;padding-right:0!important}
  & .xg-from{margin-top:14px!important} & .xg-from h3{font-size:30px!important;color:#fff6df!important} & .xg-from p{font-size:16px!important;color:#f4e9d0!important}
  & .xm-card{"""+PAPER+"""} & .xm-card :is(b,h3,h4,p,span,small,em,button,a,summary,dt,dd):not(.pb){color:#2a2619!important} & .xm-card :is(h3,h4){color:#1d2a3a!important}
  & .xg-levers .c{background:#f0e6cf!important;border:0!important;border-radius:3px!important} & .xg-levers .c :is(*){color:#2a2619!important}
}
"""
c+=A('Executive')+""".bk-on[data-bk=cabinet][data-bk]{& .xg-bar{background:#cbbd95!important;border:0!important} & .xg-bar>i{background:#9a6a14!important} & .xg-bar>i:is(.good,.hi,.g,.up,.strong){background:#1f6b5c!important}
  & .xm-card.bk-low{box-shadow:0 0 0 3px #b3541e,0 16px 28px -10px #000c!important;position:relative} & .xm-card.bk-low::after{content:"Weakest";position:absolute;right:12px;top:12px;padding:2px 9px;background:#b3541e;color:#fff6df;font:600 13px/20px var(--sans);border-radius:2px} & .xm-card.bk-low .xg-bar>i{background:#b3541e!important}}
"""+A('People')+""".bk-on{& .bk-pic::after{background:linear-gradient(90deg,#0c1017e6 0,#0c1017de 46%,#0c101799 60%,#0c10171f 76%,#0c101700 100%),linear-gradient(180deg,#0c1017a6 0,#0c101700 120px,#0c101700 84%,#0c1420 100%)}}
"""
# the two comparisons of the states, on paper like the rest
S50=':is(.c107-map,.c107-record,.j109-pair,.j109-ranks)'
c+=",".join(A(k)+".bk-on" for k in ['Energy','Justice'])+"{& "+S50+"{"+PAPER+"""}
  & """+S50+""" :is(h3,h4,p,span,small,b,td,th,label,li,summary,div){color:#2a2619!important} & """+S50+""" h3{color:#1d2a3a!important;font-size:23px!important}
  & """+S50+""" :is(table,thead,tbody,tr,th,td){background:none!important;border-color:#b9a87c!important} & """+S50+""" .c107-why{color:#7a3d14!important;font-size:16px!important}
  & """+S50+""" select{background-color:#fffaf0!important;color:#2a2619!important;border:1px solid #8a8069!important}
  & """+S50+""" svg{background:#c9d8cd!important;border-color:#8a8069!important} & """+S50+""" svg rect{fill:#c9d8cd!important}
  & .j109-ranks button.s{background:#fffaf0!important;color:#1d2a3a!important;border-color:#b9a87c!important} & .j109-track{background:#d8cba6!important} & .j109-track>i{background:#a3473a!important}
  & .c107-table td,& .j109-table td{font-size:16px!important;font-variant-numeric:tabular-nums}
}
@media(min-width:1400px){"""+A('Energy')+""".bk-on{& .c107-map{display:grid!important;grid-template-columns:1fr auto;align-items:center;padding:14px 20px!important} & .c107-map>:not(h3,label){grid-column:1/-1} & .c107-map>h3{margin:0!important} & .c107-map>label{grid-row:1;grid-column:2;margin:0!important;width:330px} & .c107-map>svg{max-height:302px!important;margin:8px 0!important}
  & .c107-layout{margin-top:0!important} & .c107-table :is(th,td){padding-top:5px!important;padding-bottom:5px!important} & .c107-record{padding:14px 20px!important} & .ch76-lead.en-natl{margin-bottom:0!important}}}
"""+A('Justice')+""".bk-on .j109-mapside p.m::before{content:"";display:inline-block;width:150px;height:10px;margin-right:10px;border-radius:2px;background:linear-gradient(90deg,#2f8f8a,#cfc07a,#d2584c)}
"""
c+=A('Executive')+""".bk-on .xm-card.bk-high .xg-bar>i{background:#1f6b5c!important}
"""+A('News')+""".bk-on .mp-index>button.bk-open{padding-top:8px!important;padding-bottom:8px!important;& .mp-kicker{display:none!important} & strong{font:500 15px/20px var(--sans)!important;color:#5a4d33!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:0!important} & strong::before{content:"Open now: ";color:#8a2f26}}
"""
# the top bar: a figure never touches the line under it
c+="""html body .shell header.top.dossier-ribbon:is(header,#_#_#_#_) .dossier-metric:has(>.dossier-meter){& .dossier-label{transform:translateY(-1px)} & .dossier-value{transform:translateY(-3px)}}
"""
# three people to choose from stand on solid cards, and their buttons above the bottom bar
c+=A('Stories')+""".bk-on .pp-c{background:#0d1724f0!important}
@media(max-height:780px){"""+A('Stories')+""".bk-on .bst-t:has(.pp-c){& .pp-wrap{margin-top:0!important;padding-top:0!important} & .pp{margin-top:0!important} & .dec{margin-top:10px!important;padding-top:0!important}}}
"""
c+='@media(max-width:1399px){'+A('People')+""".bk-on .bk-pic::after{background:linear-gradient(90deg,#0c1017e6 0,#0c1017de 62%,#0c1017b8 84%,#0c101766 100%),linear-gradient(180deg,#0c1017a6 0,#0c101700 120px,#0c101700 84%,#0c1420 100%)}"""+A('Executive')+""".bk-on[data-bk=cabinet][data-bk] .bk-wall::after{background:linear-gradient(90deg,#0c1614f2 0,#0c1614e6 60%,#0c161466 76%,#0c161400 90%)}}
"""
c+='@media(max-height:700px){'+A('Elections')+""".bk-on[data-bkx~=ev]{& .camp-plan>div:first-child{min-height:0!important} & .pc-arc>svg{width:min(206px,24vw)!important} & .camp-plan>div>small{line-height:18px!important} & .pc-ev{padding-top:0!important;padding-bottom:0!important}}}
"""
c+=A('Draft')+""".bk-on .dfx-tray .dfx:is(*,:nth-of-type(odd),:nth-of-type(even)){transform:none!important}
@media(min-width:1400px) and (max-height:910px){"""+A('Elections')+""".bk-on[data-bkx~=ev] .rk-plans{margin-top:-8px!important}}
"""
c+='@media(min-width:1400px){'+A('Office')+""".bk-on{
  & .dk-read{position:relative}
  & .bk-says{position:absolute;left:4px;top:356px;width:236px;display:grid;gap:12px;z-index:2}
  & .bk-says>.say{margin:0!important;padding:12px 14px 13px!important;background:#fbf5e2!important;color:#33291a!important;border-radius:1px;box-shadow:0 8px 14px -7px #000c,0 1px 0 #fff8 inset;font:italic 400 15px/21px var(--serif)!important}
  & .bk-says>.say:first-child{transform:rotate(-1deg)} & .bk-says>.say+.say{transform:rotate(.7deg);margin-left:10px!important}
  & .bk-says>.say>b{display:block;font:600 13px/17px var(--sans);color:#7a4a12;margin-bottom:3px}
  & .dk-read.dk-staged:has(.bk-says):has(>.bst-p)::after{content:none!important}
  & .bk-many{grid-template-columns:1fr 1fr!important;gap:10px!important;grid-auto-rows:auto!important} & .bk-many>.chx{min-height:0!important;padding-bottom:10px!important}
  & .bk-many>.chx>button{min-height:0!important;height:auto!important;padding:7px 12px!important;font-size:17px!important;line-height:22px!important}
  & .bk-many .chx-f{padding:6px 14px 0!important} & .bk-many .chx-f p,& .bk-many .chx-f li{font-size:15px!important;line-height:20px!important;margin:0!important}
  & .dk-read .chx.bk-alt:not(.bk-yes,.bk-no):has(>button){background:none!important;border:0!important;box-shadow:none!important;padding:0!important} & .chx.bk-alt>button{min-height:0!important;height:36px!important;padding:6px 14px!important;font-size:16px!important;border:1.5px solid #8d7b55!important;background:#fffaf0!important}
  & .chx.bk-alt .chx-aim{display:none!important} & .chx-g:has(.bk-alt)>.chx{min-height:0!important} & .chx.bk-alt .chx-f{min-height:0!important;padding:5px 2px 0!important;font-size:14px!important} & .chx.bk-alt .chx-f :is(p,li,ul){margin:0!important;font-size:14px!important;line-height:19px!important}
}}
"""
c+=A('Courts')+""".bk-on .ct-lead:has(>.ch63-docket-empty){display:block!important}"""
c+=A('Draft')+""".bk-on{& .dfh{margin:0!important;display:grid;gap:0} & .dfh>div{display:grid;grid-template-columns:74px 1fr;gap:10px} & .dfh dt{font:600 15px/27px var(--sans)!important;color:#7c2821!important} & .dfh dd{margin:0!important;font:400 16px/27px var(--serif)!important;color:#33291a!important} & .draft-analysis>.c:not(:has(h3)):first-child:has(+.c h3){display:none!important}}"""
c+=A('Energy')+""".bk-on{& .bk-blue .cpe-track{border-style:solid!important;border-color:#cfe3f340!important} & .bk-blue .cpe-scale .cpe-track{position:relative;border:0!important;overflow:visible!important;height:18px!important} & .bk-blue .cpe-scale u{position:absolute;top:0;bottom:auto;background:none!important;color:#e4f0fa!important;font:400 13px/18px var(--sans)!important;transform:translateX(-50%);white-space:nowrap;text-decoration:none} & .bk-blue .cpe-scale u:first-child{transform:none} & .bk-blue .cpe-scale u:last-child{transform:translateX(-100%)}}"""
c+=A('Executive')+""".bk-on .bk-speech .bst-b>.dk-kick,"""+A('Executive')+""".bk-on .bk-speech .bst-k{display:none!important}"""
c+='@media(min-width:1000px){'+A('Executive')+""".bk-on[data-bkx~=speech] .xhero{min-height:0!important;height:auto!important;padding-top:14px!important;padding-bottom:2px!important}}"""
# Press: the picture takes the first cell of the page's own grid instead of hanging from a positioned page. A positioned page that holds a size-measuring newspaper is laid out twice on every draw.
c+=A('News')+""".bk-on{position:static!important;background:#24150c!important;& >header.scene{grid-area:1/1!important} & >.bk{position:relative!important;inset:auto!important;grid-area:1/1!important;align-self:start!important;width:auto!important;height:0!important;overflow:visible!important;margin:-22px -24px 0!important} & .bk-top{bottom:auto;height:1100px}}
@media(min-width:1600px){"""+A("News")+""".bk-on>.bk{margin:-26px -34px 0!important}}
"""
# Words over a picture read at 4.5 to 1 or better at 1400 to 1599 too; nothing asked for reaches under the bottom bar
def SH2(k,g): return A(k)+'.bk-on .bk-pic::after{background:linear-gradient(90deg,'+g+'),linear-gradient(180deg,#0a122000 72%,#0c1420 100%)!important}\n'
c+='@media(min-width:1400px) and (max-width:1599px){'+SH2('Justice','#0a1220f0 0,#0a1220ec 44%,#0a1220dc 51%,#0a122040 60%,#0a122000 66%')+SH2('Economy','#0a1220f0 0,#0a1220ea 52%,#0a1220dc 60%,#0a122040 70%,#0a122000 78%')+SH2('Energy','#0a1220e6 0,#0a1220d6 42%,#0a1220c4 52%,#0a122026 64%,#0a122000 70%')+'}\n'
c+='@media(min-width:1300px) and (max-width:1599px){'+SH2('Stories','#0a1220f2 0,#0a1220ea 58%,#0a1220d0 76%,#0a122070 88%,#0a12201a 100%')+'}\n'
c+=A('Justice')+""".bk-on .cpj-row.bk-file>.cpj-s.cpj-warn:is(li,.cpj-s)>em:is(em,.cpj-s){transform:rotate(-1.6deg)!important;padding:8px 14px!important}
@media(min-width:1400px) and (max-height:910px){"""+A('Justice')+""".bk-on .cp-justice{margin-top:-22px!important}}
"""+A('Courts')+""".bk-on :is(.court-nav,header) time,"""+A('Office')+""".bk-on .dk-hero .office-head-copy :is(p,small,.office-head-line){color:#eef1f4!important}
@media(min-width:1000px) and (max-width:1399px) and (max-height:780px){"""+A('State')+""".bk-on{& .cp-nation.bk-report .cpn-next{display:flex!important;align-items:center;justify-content:space-between;margin:2px 0 0!important} & .cp-nation.bk-report .cpn-go{min-height:34px!important;padding:6px 12px!important} & .bk-report>ul{margin-top:4px!important} & .bk-report li:nth-child(-n+2)>b{font-size:32px!important;line-height:36px!important} & .bk-report li:nth-child(-n+2)>small{line-height:16px!important} & .bk-report li:nth-child(n+3){padding-block:5px!important} & .bk-report li:nth-child(n+3)>small{padding-top:0!important}}}
"""
c+=A('Energy')+""".bk-on .bk-blue.bk-blue.bk-blue{padding:18px 22px!important;& :is(h3,p,li,span,small){color:#eaf3fb!important;opacity:1!important}}
"""+A('Justice')+""".bk-on .cpj-row.bk-file>.cpj-s.cpj-warn:is(li,.cpj-s)>em:is(em,.cpj-s){margin:2px 0 0!important}
@media(min-width:1400px){"""+A("Justice")+""".bk-on .cpj-row.bk-file>.cpj-s.cpj-warn:is(li,.cpj-s):is(li,.cpj-s)>em:is(em,.cpj-s){top:100%!important;bottom:auto!important}}
"""
c+='@media(min-width:1600px){'+A('News')+'.bk-on .mp-nav nav{gap:5px!important}}'
c+=A('Office')+""".bk-on[data-bkx~="arr"]>.bk i{background-image:none!important}
"""+A('News')+""".bk-on section.mp-A .mp-nav nav button[aria-pressed="false"]:hover{background-color:#e9dcb8!important}
"""
c+='@media(min-width:1400px) and (max-height:910px){'+A('Justice')+""".bk-on{& .cp-justice{margin-top:-45px!important} & .cpj-weak>h2{font-size:43px!important;margin:6px 0 8px!important} & .cpj-do{margin-top:8px!important;row-gap:6px!important} & .cpj-do button.bk-bill{padding-bottom:4px!important;padding-top:9px!important} & .cpj-row.bk-file{margin-top:25px!important;padding-top:22px!important;padding-bottom:18px!important} & .cpj-row>.cpj-s:nth-child(-n+5):is(.cpj-ok,.cpj-s){padding-top:4px!important;padding-bottom:4px!important}}}
"""
c+='@media(min-width:1400px) and (max-width:1599px){'+A('Justice')+""".bk-on .cpj-hundred{width:396px!important;justify-self:end!important}}
"""
c+='@media(min-width:1000px){'+A('State')+""".bk-on .bk-report{& ul:is(ul,.cpn-l){grid-template-columns:minmax(0,1fr)!important} & li:nth-child(n):nth-child(n):nth-child(n){display:grid!important;grid-column:1/-1!important;grid-template-columns:minmax(0,.74fr) minmax(0,1fr)!important;grid-template-rows:auto auto!important;column-gap:18px!important;row-gap:1px!important;align-items:center!important;padding-block:8px!important} & li:nth-child(n):nth-child(n):nth-child(n)>.cpn-l{grid-area:1/1!important} & li:nth-child(n):nth-child(n):nth-child(n)>b{grid-area:2/1!important;font-size:25px!important;line-height:28px!important;white-space:nowrap} & li:nth-child(n):nth-child(n):nth-child(n)>.cpn-track{display:block!important;grid-area:1/2!important;margin:3px 0 0!important;align-self:center!important} & li:nth-child(n):nth-child(n):nth-child(n)>small{grid-area:2/2!important;background:none!important;padding:0!important;letter-spacing:-.1px;font-size:13px!important;align-self:center!important;white-space:nowrap}}}
@media(min-width:1000px) and (max-width:1399px){"""+A('State')+""".bk-on .bk-report{& li:nth-child(n):nth-child(n):nth-child(n){padding-block:3px!important;grid-template-columns:118px minmax(0,1fr)!important;row-gap:0!important} & li:nth-child(n):nth-child(n):nth-child(n)>.cpn-track{display:none!important} & li:nth-child(n):nth-child(n):nth-child(n)>b{grid-area:1/2!important;font-size:21px!important;line-height:21px!important} & li:nth-child(n):nth-child(n):nth-child(n)>small{grid-area:2/1/3/3!important;font-size:13px!important;line-height:16px!important;padding:0 0 0 17px!important;background:radial-gradient(circle at 5px 50%,var(--dot,#8fb7d6) 4.5px,#0000 5.1px) no-repeat!important} & .cpn-next.cpn-next{flex-wrap:nowrap!important;gap:10px!important} & .cpn-next p{min-width:0}}}
"""
c+='@media(min-width:1000px) and (max-width:1399px) and (max-height:780px){'+A('State')+""".bk-on .bk-report{& .cpn-next.cpn-next p{font-size:14px!important;line-height:17px!important} & .cpn-go.cpn-go{font-size:13.5px!important;padding:5px 10px!important;min-height:32px!important} & li"""+':nth-child(n)'*4+"""{padding-block:2px!important}}}
"""
c+='@media(min-width:1000px) and (max-width:1279px){'+A('State')+""".bk-on>header.scene{& h2:is(h2,.x){font-size:24px!important} & time{font-size:14px!important}}}
"""
c+='@media(min-width:1000px) and (max-width:1399px) and (max-height:800px){'+A('Elections')+""".bk-on{& .vs-kick{display:none!important} & .vs-top{justify-content:center!important} & .vs-when{text-align:center;font-size:13.5px!important} & .vs-verdict{margin-top:14px!important;font-size:25px!important;line-height:27px!important} & .vs-bar{height:24px!important;margin-top:8px!important}
 & .vs-row{grid-template-columns:206px minmax(0,1fr) 206px!important;align-items:stretch!important} & .vs-c{display:grid!important;grid-template:auto auto 1fr/92px minmax(0,1fr)!important;width:206px!important;column-gap:10px;text-align:left!important;align-items:start!important} & .vs-c>.vs-face{grid-area:1/1/4/2!important;width:92px!important;height:100%!important;min-height:112px;margin:0!important} & .vs-c>.vs-face :is(img,svg,span,div){width:92px!important;height:100%!important;min-height:112px;object-fit:cover!important;object-position:50% 0!important} & .vs-c>.vs-name{grid-area:1/2!important;white-space:normal!important;padding-top:4px;text-align:left!important;font-size:17px!important;line-height:20px!important} & .vs-c>small{grid-area:2/2!important;justify-self:start;justify-content:flex-start!important;text-align:left} & .vs-c>.vs-fig{grid-area:3/2!important;align-self:end!important;justify-self:start!important;font-size:27px!important;line-height:32px!important} & .vs-note{font-size:13px!important}
 & .career-brief-head p b{font-size:13.5px!important;white-space:nowrap} & .rk-plans{margin-top:-6px!important}}
 """+A('Draft')+""".bk-on{& .bill-mast{margin-bottom:6px!important} & #tx#tx#tx{height:84px!important;min-height:84px!important} & .draft-actions{margin-top:0!important;padding-top:10px!important;column-gap:12px} & .draft-actions>select{flex:0 1 158px!important;width:158px!important;font-size:16px!important;padding-right:20px!important;min-width:0!important}}
 """+A('Executive')+""".bk-on[data-bk=cabinet][data-bk] .bk-wall.bk-wall::after{background:linear-gradient(90deg,#0c1614f2 0,#0c1614ea 64%,#0c16148c 78%,#0c161400 94%)!important} """+A('Executive')+""".bk-on .xg-pt{margin-left:10px}
 """+A('Executive')+""".bk-on[data-bk]:not([data-bk=cabinet]) .bk-stage .bk-pic.bk-pic::after{background:linear-gradient(90deg,#0a1220ee 0,#0a1220e0 62%,#0a122094 100%),linear-gradient(180deg,#0a122000 66%,#0c1420 100%)!important}}
"""
c+='@media(min-width:1000px) and (max-width:1399px) and (max-height:800px){'+A('Elections')+""".bk-on .vs-c.vs-c>.vs-face.vs-face>img.pt.pf,"""+A("Elections")+""".bk-on .vs-c.vs-c>.vs-face.vs-face{height:151px!important;max-height:none!important;min-height:0!important;width:96px!important;background:none!important}}
"""
c+='@media(min-width:1400px){'+A('Executive')+""".bk-on[data-bk]:not([data-bk=cabinet]):not([data-bkx~=speech]) .bk-stage .bk-pic.bk-pic::after{background:linear-gradient(90deg,#0a1220e6 0,#0a1220bd 34%,#0a12202e 58%,#0a122000 66%),linear-gradient(180deg,#0a122000 235px,#0a1220d9 330px,#0a1220e6 440px,#0c1420 100%)!important}}
"""
# Out of office: the kitchen table, and the petition
c+=A('Office')+""".bk-on.bk-homely{
  & .office-head{background:none!important;border:0!important;box-shadow:none!important} & .office-head::before,& .office-head::after{display:none!important} & .office-head :is(p,h1,small){text-shadow:0 1px 8px #0a1220}
  & .office-head-portrait img{border:4px solid #f0e6cf!important;border-radius:2px!important;box-sizing:border-box}
  & :is(.office-desk,.office-path,.office-brief,.office-main>.c,.office-rail>.c){"""+PAPER+""";color:#1b2430!important}
  & :is(.office-desk,.office-path,.office-main>.c,.office-rail>.c) :is(p,span,b,h2,h3,small,summary,div,li):not(.s,button *,.pb){color:#2a3040!important;text-shadow:none!important}
  & :is(.office-desk,.office-path,.office-main>.c,.office-rail>.c) :is(.command-kicker,.pet-kick,.dk-kick,small.kick){color:#7a3d14!important}
  & .office-front .office-desk.office-desk{background:#fffaf0!important} & .office-desk .office-lead{background:none!important;box-shadow:none!important;border:0!important;border-bottom:1px solid #cdbd95!important;border-radius:0!important;padding-bottom:18px!important} & .office-desk .office-row+.office-row{border:0!important;background:none!important}
  & .office-path .step::before{background:#1c3a5c!important;color:#fffaf0!important;border-color:#1c3a5c!important} & .office-path .step.done::before{background:#1f6b5c!important;border-color:#1f6b5c!important}
  & .office-front .office-brief.office-brief{background:#f5e58f linear-gradient(90deg,#0000 38px,#c9524a 38px 39px,#0000 39px 42px,#c9524a 42px 43px,#0000 43px) 0 0/100% 100% no-repeat!important;border-top:12px solid #8c2f2c!important;padding:10px 10px 12px 46px!important} & .office-brief :is(p,b,div){color:#2a2619!important;background:none!important;border:0!important;box-shadow:none!important}
  & .office-brief .dateline{color:#7a2a20!important}
  & .pwr .mtb{background:#cbbd95!important} & .office-rail h3,& .office-sec-head h3{color:#1b2430!important}
  & .plat-chip{background:#fffaf0!important;color:#1b2430!important;border:1px solid #8a7b5c!important} & .plat-chip.on{background:#1c3a5c!important;color:#fffaf0!important;border-color:#1c3a5c!important}
  & .office-press :is(a,button:not(.s),.lnk,h4,strong){color:#1c3a5c!important} & .row.crew-open{border-color:#cdbd95!important}
}
"""+A('Elections')+""".bk-on[data-bk=district]{
  & .bk-pets .bk-pic::after{background:linear-gradient(90deg,#0a1220e6 0,#0a1220cc 30%,#0a122040 56%,#0a122000 70%),linear-gradient(180deg,#0a122000 78%,#0c1420 100%)!important}
  & .bk-pets .bk-pic{background-size:auto 300px!important;background-position:right bottom -8px!important}
  & .rk-next-pet{background:none!important;border:0!important;padding:0!important}
  & #petition.fd.fd{"""+PAPER+""";padding:22px 30px 24px!important;color:#1b2430!important}
  & #petition.fd.fd :is(div,span,h2,h3,p,strong,small,b,em):not(.fd-grid *){color:#1b2430!important;background-color:#0000} & #petition.fd.fd .command-kicker{color:#7a3d14!important} & #petition.fd.fd .fd-last.fd-last{color:#a02c22!important;border:2px solid #a02c22;padding:4px 12px;transform:rotate(-1.5deg);border-radius:3px;font-weight:700}
  & #petition.fd.fd h3{font-size:30px!important;line-height:1.2!important}
  & .bk-sigs{display:block;margin:8px 0 4px} & .bk-sigs svg{display:block;width:100%;height:auto;max-height:150px} & .bk-rule{stroke:#a99868;stroke-width:1;fill:none} & .bk-ink{stroke:#1c3a5c;stroke-width:1.9;fill:none;stroke-linecap:round;stroke-linejoin:round}
  & #petition.fd:has(.bk-sigs) .fd-track{position:absolute!important;width:1px;height:1px;overflow:hidden;opacity:0;margin:0!important}
  & #petition.fd.fd .fd-plan{background:none!important;border:0!important;padding:0!important;font-weight:600;margin:6px 0 12px!important}
  & #petition.fd .fd-grid>button{background:#fffaf0!important;border:1px solid #cdbd95!important;border-radius:3px!important;box-shadow:0 6px 12px -6px #0006!important} & #petition.fd .fd-grid>button :is(b,strong,span,small,em,p,div){color:#1b2430!important} & #petition.fd .fd-grid>button.best{border:2px solid #1f6b5c!important}
  & #petition.fd .fd-grid>button:disabled{background:#e6dabb!important;box-shadow:none!important;opacity:1!important;border-style:dashed!important}
}
"""
c+=A('Elections')+""".bk-on[data-bk=district] .bk-pets .bk-pic::after{background:linear-gradient(90deg,#0c1420 0,#0c1420 28%,#0c142099 40%,#0c142000 58%),linear-gradient(180deg,#0a122000 78%,#0c1420 100%)!important}
@media(max-height:800px){"""+A('Elections')+""".bk-on[data-bk=district]:has(>.bk-pets){& .el-hero{margin-top:-8px!important;padding-block:4px!important;min-height:0!important} & .elh-face img,& .elh-face{height:72px!important;width:60px!important} & .elh-t h2{font-size:25px!important;margin:0!important;line-height:30px!important}
 & #petition.fd.fd{position:relative;padding:14px 24px 16px!important} & #petition.fd.fd .fd-top{position:absolute;right:24px;top:14px} & #petition.fd.fd .fd-top .command-kicker{display:none!important} & #petition.fd.fd h3{font-size:25px!important;margin:0!important} & #petition.fd.fd .fd-head{margin:0!important;padding-right:160px} & #petition.fd.fd .fd-line{margin:4px 0 0!important} & .bk-sigs{margin:2px 0} & .bk-sigs svg{max-height:40px} & #petition.fd.fd .fd-res{float:right;margin:4px 0 0!important} & #petition.fd.fd .fd-plan{margin:4px 0 8px!important} & #petition.fd.fd .fd-grid{clear:both} & #petition.fd.fd .fd-grid>button{padding:8px 12px!important;min-height:0!important;gap:1px!important}}}
"""
c+=A('Legislature')+""".bk-on .cir-mast-tabs.cir-mast-tabs{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
"""
c+='@media(min-width:1000px) and (max-width:1399px){'+A('Justice')+""".bk-on .cpj-row.bk-file>.cpj-s.cpj-warn:is(li,.cpj-s):is(li,.cpj-s)>em:is(em,.cpj-s){top:calc(100% + 1px)!important;bottom:auto!important;right:6px!important}}
"""
c+=A('News')+""".bk-on[data-bkx~="note"]{& >.c{grid-area:1/1!important;z-index:2;margin:0 0 12px!important} & >.bk{grid-area:1/1!important} & >header.scene{grid-area:2/1!important} & >:is(.mp,.press,section){grid-row:3!important}}
"""
c+='@media(min-width:1700px) and (min-height:918px){'+A('Elections')+""".bk-on .career-tasks[data-n="5"]{& .camp-plan{display:flex!important;flex-direction:column;padding:104px 14px 6px!important;background:#f0e6cf url("../assets/scenes/wide-paper.webp") 0 0/900px!important} & .camp-plan .cp-art{width:100%!important;height:96px!important} & .camp-plan>div:first-child{min-height:0!important;flex:1 0 auto} & .camp-plan>div>b:first-child{padding:0!important;min-height:0!important} & .camp-plan>button{margin:8px 0 0!important;width:100%!important;background:radial-gradient(circle at 0 50%,#f0e6cf 7px,#0000 7.5px),radial-gradient(circle at 100% 50%,#f0e6cf 7px,#0000 7.5px),#17375c!important;color:#fff6df!important} & .camp-plan .cp-why>summary{color:#4a3208!important}}}
"""
c+=A('Elections')+""".bk-on .camp-plan.rk-op:is(.rk-op){padding:14px 16px 12px!important;background:#f0e6cf url("../assets/scenes/wide-paper.webp") 0 0/900px!important;& >div:first-child{min-height:0!important} & >div>b:first-child{padding:0!important} & >button{margin:10px 0 0!important;width:100%!important;background:#17375c!important;color:#fff6df!important} & .cp-why>summary{color:#4a3208!important}}
"""
c+='@media(min-width:1000px) and (max-width:1399px){'+A('Draft')+""".bk-on .draft-actions:is(div){column-gap:8px!important;font-size:0!important;& >select{flex:0 1 146px!important;width:146px!important;padding-right:6px!important} & >button:first-of-type{font-size:18px!important;padding-inline:14px!important;margin-right:8px!important} & >button:not(:first-of-type){padding-inline:8px!important} &::before,&::after{content:none!important;display:none!important}}}
"""
c+='@media(min-width:1400px) and (max-width:1599px){'+A('People')+""".bk-on .bk-pic::after{background:linear-gradient(90deg,#0c1017e6 0,#0c1017de 64%,#0c1017b8 84%,#0c101766 100%),linear-gradient(180deg,#0c1017a6 0,#0c101700 120px,#0c101700 84%,#0c1420 100%)}"""+A('Elections')+""".bk-on .career-brief-head>div:first-child{column-gap:14px;& >p{font-size:14px!important}}"""+A('Office')+""".bk-on .dk-id.dk-hero>.office-head-figs:is(*,:not(:has(>:nth-child(2)))){margin-left:3px!important}}
"""
c+='@media(min-width:1600px){'+A('People')+""".bk-on .bk-pic::after{background:linear-gradient(90deg,#0c1017e6 0,#0c1017de 54%,#0c1017a8 70%,#0c10172e 84%,#0c101700 100%),linear-gradient(180deg,#0c1017a6 0,#0c101700 120px,#0c101700 84%,#0c1420 100%)}}
"""
c+=A('Executive')+""".bk-on[data-bk=cabinet]{& .xm-role{max-width:min(520px,44vw)!important} & .graphics-cabinet>.xg-sh>small{background:#1c110ad9!important;color:#f6ead0!important;padding:2px 10px!important;border-radius:3px}}
@media(min-width:1600px){"""+A('Executive')+""".bk-on[data-bk=cabinet]{& .xhero{margin-bottom:4px!important} & .xg-from{margin:0 0 6px!important;padding:2px 0!important} & .graphics-cabinet{padding-top:4px!important} & .xm-cab{row-gap:8px!important}}}
"""
c+=A('People')+""".bk-on .r80-list>li:is(li,.cp-r){contain-intrinsic-block-size:auto 58px!important}
@media(max-width:999px){"""+A('People')+""".bk-on .r80-list>li:is(li,.cp-r){contain-intrinsic-block-size:auto 61px!important}}
"""
c+=A('Energy')+""".bk-on .bk-blue :is(ul>li,.cpe-scale){display:grid!important;gap:10px!important;grid-template-columns:minmax(150px,1fr) minmax(90px,1.4fr) 76px minmax(200px,1.5fr)!important}
"""+A('Energy')+""".bk-on .bk-blue .cpe-scale{margin-top:7px}
@media(max-width:999px){"""+A('Energy')+""".bk-on .bk-blue :is(ul>li,.cpe-scale){grid-template-columns:minmax(120px,1fr) minmax(70px,.8fr) 72px minmax(180px,1.6fr)!important}}
"""+A('Legislature')+""" .ch70-col>:is(.lgx-own,.lgx-biz):is(section,.lgx-panel){background:#16363e!important;border-radius:4px!important;box-shadow:0 0 0 10px #16363e!important}
"""
c+=A('Draft')+""".bk-on .draft-analysis:not(.bk-desk-help)~.bk-deskpen,"""+A('Draft')+""".bk-on .draft-columns:is(div).bk-read .bk-deskpen{display:none!important}
"""+A('Draft')+""".bk-on :is(.draft-analysis:not(.bk-desk-help),.draft-columns>.stack){--ink:#1b2430;& >:is(.c,.doc,.cp-draft){"""+PAPER+""";margin:0!important;padding:18px 24px!important;max-width:none!important}
 & >:is(.c,.doc,.cp-draft) :is(p,span,b,small,h3,h4,li,dt,dd,td,th,label,summary,i,strong,em,div):not(.pb,.tg,.win,button,button *){color:#1b2430!important} & >:is(.c,.doc,.cp-draft) h3{font:600 21px/1.25 var(--serif)!important;letter-spacing:0!important;text-transform:none!important;border:0!important;margin:0 0 4px!important;padding:0!important;justify-content:flex-start!important;text-align:left!important} & >:is(.c,.doc) h3 svg{display:none!important}
 & >:is(.c,.doc) :is(.n,.it){background:none!important;border:0!important;border-top:1px solid #1b243026!important;box-shadow:none!important;border-radius:0!important;padding:10px 0!important}}
"""+A('Draft')+""".bk-on .draft-analysis:not(.bk-desk-help){padding:16px 16px 18px!important;display:flex!important;flex-direction:column;gap:12px!important;& >.dfhead{background:none!important;box-shadow:none!important;padding:6px 8px 0!important} & >.dfhead :is(h3,span,b,small,div):is(*,#_){color:#f4ead0!important}}
"""+A('Draft')+""".bk-on .draft-columns>.stack{display:grid!important;gap:14px!important}
"""
c+=A('Draft')+""".bk-on :is(.draft-analysis:not(.bk-desk-help),.draft-columns>.stack){& >:is(.doc,.cp-draft):is(div,section,details) .ch{font:600 21px/1.25 var(--serif)!important;letter-spacing:0!important;text-transform:none!important;border:0!important;margin:0 0 4px!important;padding:0!important;&>svg{display:none!important} &>small{font:400 14px/1.4 var(--sans)!important}}
 & .ch+.n,& h3+.n{border-top:0!important}}
"""+A('Draft')+""".bk-on .draft-analysis:not(.bk-desk-help){& >.dfhead .ch{font:600 19px/1.3 var(--serif)!important;letter-spacing:0!important;text-transform:none!important} & .cpd-cost>b{font:400 38px/1.15 var(--serif)!important} & .cpd-cost small,& .cpd-vote small,& .cpd-win>small{font-size:15px!important;line-height:21px!important} & .cpd-vote>b{font:600 20px/1.5 var(--serif)!important} & .cpd-bar{background:#cdbf9c!important;border-radius:2px!important;height:14px!important} & .cpd-bar i{height:14px!important;background:#1f4e79!important;border-radius:2px!important} & .cpd-bar u{background:#9c2b26!important;height:22px!important;top:-4px!important;width:3px!important}
 & .cpd-axis{background:#d9ccab!important;border-radius:2px!important} & .splitnote{margin-top:10px!important;border-top:1px solid #1b243026!important;padding-top:12px!important} & .splitnote b{font:600 16px/1.45 var(--sans)!important} & .splitnote>b{font:600 18px/1.4 var(--serif)!important} & .splitnote ul{margin:8px 0 0!important;padding-left:20px!important} & .splitnote li{font-size:15px!important;line-height:1.5!important;& small{font-size:15px!important}}
 & .cpd-vitals{border-top:1px solid #1b243026!important;padding-top:12px!important;gap:34px!important} & .cpd-v{border:0!important;padding:0!important} & .hb{background:#d9ccab!important;border:0!important;border-radius:2px!important} & b.dn:is(b,#_){color:#98251f!important} & b.up:is(b,#_){color:#1e6a3a!important} & span.dn:is(span,#_){color:#98251f!important} & span.up:is(span,#_){color:#1e6a3a!important}}
"""
c+='@media(min-width:1000px) and (max-width:1599px){'+A('Executive')+""".bk-on[data-bk=cabinet] .xm-role{max-width:430px!important}"""+A('Elections')+""".bk-on .rk-bar-head :is(div,h2,#_){white-space:normal!important;font-size:19px!important;line-height:23px!important;text-wrap:balance;max-width:330px}"""+A('Office')+""".bk-on .office-head .office-head-line{max-width:430px!important}}
"""
c+=A('Elections')+""".bk-on[data-bk=district] .bk-vs:not(.bk-pets) .bk-pic{-webkit-mask-image:linear-gradient(#0000 112px,#000 220px)!important;mask-image:linear-gradient(#0000 112px,#000 220px)!important}
"""
# Election night, the big-moment pop-ups and the quarter report: whole-window pages and plain paper, in the same flat style as the rooms.
import re
N='html body .night.nv-a.nv-a:not(#_#_#_#_)'
def R(body,N=N):
    """each line: sel1, sel2 {decls} ; prefix added, !important added"""
    def rule(m):
        sels=m.group(1).strip();d=[x.strip() for x in m.group(2).split(';') if x.strip()]
        sel=','.join((N+s.strip() if s.strip().startswith(('>',':')) or s.strip()=='' else N+' '+s.strip()) for s in re.split(r',(?![^(]*\))',sels))
        sel=sel.replace(N+' @self',N)
        return sel+'{'+';'.join(x+'!important' for x in d)+'}'
    lines=body.strip().split('\n');i=0;res=[]
    for l in lines:
        l=l.strip()
        if not l: continue
        if l.startswith('@media'): res.append(l);continue
        if l=='}': res.append('}');continue
        res.append(re.sub(r'([^{}]+)\{([^{}]*)\}',rule,l))
    return '\n'.join(res)+'\n'
BL,RD,PL='#2c568f','#a23b34','#694878'
NIGHT=R("""
@self{background:#0d1a2a url(../assets/scenes/wide-hall.webp) 50% 0/cover no-repeat;padding:0;display:block;overflow:auto;color:#f3e8cf}
.nva-desk{--nvx:max(28px,calc(50% - 600px));width:100%;max-width:none;min-height:100%;margin:0;padding:0 0 28px;background:none;border:0;border-radius:0;box-shadow:none;max-height:none}
.nva-desk>*{margin-inline:var(--nvx)}
.nva-mast{margin:0;padding:11px var(--nvx);background:#0d1a2a;border:0;flex-wrap:nowrap}
.nva-brandname{color:#f3e8cf}
.nva-brandname small{color:#d9ccae}
.nva-live{background:#a23b34;border:0;border-radius:3px;padding:6px 10px;color:#fff;font:700 13px/1 var(--sans);letter-spacing:.03em}
.nva-live i{display:none}
.nva-live.final{background:#e8c476;color:#1c1508}
.nva-edition{font:500 14px/1.3 var(--sans);letter-spacing:0;color:#d9ccae}
.nva-race{margin:0;padding:14px var(--nvx) 12px;background:#16293f;align-items:center;flex-wrap:nowrap;gap:28px;display:flex}
.nva-race>div:first-child{flex:1 1 auto;min-width:0}
.nva-kicker{font:600 14px/1.3 var(--sans);letter-spacing:0;text-transform:none;color:#e8c476}
.nva-race h2{font:600 clamp(26px,2.5vw,36px)/1.12 var(--serif);color:#fbf3df;margin:2px 0 0;max-width:none;text-shadow:none}
.nva-place{font:500 15px/1.35 var(--sans);letter-spacing:0;text-transform:none;color:#d9ccae;margin:3px 0 0}
.nva-batch{display:none}
.nva-actions{margin:0;flex:none;flex-wrap:nowrap}
.nv-btn{min-height:46px;padding:10px 22px;border-radius:5px;font:600 15px/1.2 var(--sans);background:transparent;border:1px solid #8fa3b8;color:#f3e8cf;box-shadow:none}
.nv-btn.nv-primary{background:#e8c476;border-color:#e8c476;color:#1c1508}
.nv-btn.nv-primary:hover{background:#f4d690;color:#1c1508}
.nv-btn.nv-ghost:hover{background:#223a56}
.nva-report{margin:0;padding:0 var(--nvx) 14px;background:#16293f;border:0;border-radius:0;box-shadow:none;display:grid;grid-template-columns:auto minmax(120px,1fr) auto;gap:18px;align-items:center}
.nva-report-head{display:contents}
.nva-report-head>div:first-child{display:flex;align-items:baseline;gap:8px;order:1;flex-direction:row-reverse}
.nva-report-head strong{font:700 17px/1.2 var(--sans);color:#fbf3df}
.nva-report .nva-kicker{color:#d9ccae;font-weight:500}
.nva-report-status{order:3;max-width:46ch;text-align:right}
.nva-flag{display:none}
.nva-report-status p{margin:0;font:500 14px/1.35 var(--sans);color:#f3e8cf}
.nva-report .nva-meter{order:2;height:10px;margin:0;border:0;border-radius:0;background:#0a1422;box-shadow:none}
.nva-meter i{background:#e8c476;box-shadow:none;border-radius:0}
.nva-stage{margin:34px var(--nvx) 0;padding:0;background:none;border:0;border-radius:0}
.nva-st-row{display:flex;align-items:stretch;gap:0;justify-content:center}
.nva-st{flex:1 1 0;display:grid;grid-template-columns:200px minmax(0,1fr);gap:0;align-items:stretch;text-align:left;background:#3a4657;min-width:0}
.nva-st.nva-p-d{background:%(BL)s}
.nva-st.nva-p-r{background:%(RD)s}
.nva-st.nva-p-i{background:%(PL)s}
.nva-st:last-child{grid-template-columns:minmax(0,1fr) 200px;text-align:right}
.nva-st:last-child .nva-face{order:2}
.nva-st .nva-face{width:200px;height:250px;margin:0;border:6px solid #f3e8cf;border-radius:0;box-shadow:none;background:#d9ccae}
.nva-face img{width:100%;height:100%;object-fit:cover;object-position:50% 0;border-radius:0}
.nva-st-txt{align-items:flex-start;text-align:left;display:flex;flex-direction:column;justify-content:center;padding:14px 26px;min-width:0}
.nva-st-name{font:600 clamp(22px,2.1vw,31px)/1.12 var(--serif);color:#fff;margin:0;overflow-wrap:anywhere}
.nva-st small{font:500 15px/1.35 var(--sans);letter-spacing:0;text-transform:none;color:#fbf3df;margin-top:4px}
.nva-st-pct{font:600 clamp(58px,6.4vw,92px)/1 var(--serif);color:#fff;margin:10px 0 0}
.nva-st-pct em{font-size:.5em;margin-left:3px}
.nva-vs{display:grid;place-items:center;align-self:stretch;width:46px;flex:none;padding:0;background:#0d1a2a;color:#e8c476;font:italic 600 20px/1 var(--serif)}
.nva-wide{height:30px;margin:0;border:0;border-radius:0;background:#0d1a2a;position:relative}
.nva-wide::after{content:"";position:absolute;left:calc(50% - 1px);top:0;bottom:0;width:2px;background:#f3e8cf}
.nva-wide i{background:#3a4657;box-shadow:none}
.nva-wide i.nva-p-d,.nva-evbar-d,.nva-split-d{background:#5f93d6}
.nva-wide i.nva-p-r,.nva-evbar-r,.nva-split-r{background:#dd766c}
.nva-wide i.nva-p-i,.nva-evbar-i,.nva-split-i{background:#a583b5}
.nva-wide.is-empty i{opacity:.35}
.nva-st-lead{margin:0;padding:12px 20px 13px;background:#0d1a2a;text-align:center;font:600 21px/1.3 var(--serif);color:#f3e8cf}
.nva-st-lead b{color:#fff;font-weight:600}
.nva-grid{margin:20px var(--nvx) 0;gap:20px}
.nva-board,.nva-chart-card,.nva-side>section{background:#efe4cc;border:0;border-radius:0;padding:16px 22px 14px;box-shadow:none;color:#1f2a37}
.nva-map-card{background:#16293f;border:0;border-radius:0;padding:16px 20px;box-shadow:none}
.nva-chart-card>header,.nva-map-card>header,.nva-board>header{margin:0 0 6px}
h3{font:600 20px/1.25 var(--serif);letter-spacing:0;text-transform:none;color:#1f2a37}
.nva-map-card h3{color:#fbf3df}
.nva-board>header span,.nva-chart-card>header span{font:500 14px/1.3 var(--sans);color:#4a5361}
.nva-map-card>header span{font:500 14px/1.3 var(--sans);color:#d9ccae}
.nva-chart-svg{background:none;border:0;border-radius:0}
.nva-chart-svg path{stroke-width:3}
.nva-chart-svg path[stroke="#82b5ee"]{stroke:%(BL)s}
.nva-chart-svg path[stroke="#e9968f"]{stroke:%(RD)s}
.nva-chart-svg path[stroke="#dcc38d"]{stroke:%(PL)s}
.nva-chart-svg circle{stroke:#efe4cc}
.nva-chart-svg circle[fill="#82b5ee"]{fill:%(BL)s}
.nva-chart-svg circle[fill="#e9968f"]{fill:%(RD)s}
.nva-chart-svg circle[fill="#dcc38d"]{fill:%(PL)s}
.nva-axis{fill:#4a5361;font-size:8px}
.nva-chart-mid{stroke:#8a7a58}
.nva-axis-line{stroke:#8a7a58}
.nva-chart-key{color:#1f2a37;font:500 14px/1.4 var(--sans);flex-direction:row;gap:6px 22px}
.nva-chart-key i{width:16px;height:5px;border-radius:0}
.nva-chart-key i[style*="82b5ee"],.nva-chart-key i[style*="130, 181"]{background:%(BL)s}
.nva-chart-key i[style*="e9968f"],.nva-chart-key i[style*="233, 150"]{background:%(RD)s}
.nva-chart-key i[style*="dcc38d"],.nva-chart-key i[style*="220, 195"]{background:%(PL)s}
.nva-chart-empty{background:none;border:0;grid-column:1/-1;text-align:left;padding:4px 0 6px}
.nva-chart-empty span{display:none}
.nva-chart-empty p{font:500 15px/1.45 var(--sans);color:#1f2a37;margin:0}
.nva-second{margin:20px var(--nvx) 0;padding:18px 24px;background:#efe4cc;border:0;border-radius:0;color:#1f2a37;box-shadow:none}
.nva-second .nva-kicker,.nva-second small,.nva-second p{color:#1f2a37;font-size:15px}
.nva-second b{color:#1f2a37}
.nva-second .nva-face{width:64px;height:80px;border:3px solid #fffaf0;border-radius:0}
.nva-second .nva-vs{background:none;color:#1f2a37}
.nva-ev-wrap,.nva-final-ev{margin:22px var(--nvx) 0}
.nva-final-ev{margin:0}
.nva-ev{gap:0;grid-template-columns:minmax(0,1fr) 250px minmax(0,1fr)}
.nva-ev-side{display:grid;grid-template-columns:112px minmax(0,1fr);grid-template-rows:auto 1fr auto;column-gap:20px;padding:0;border:0;border-radius:0;text-align:left;align-items:center}
.nva-ev-d{background:%(BL)s}
.nva-ev-r{background:%(RD)s;grid-template-columns:minmax(0,1fr) 112px;text-align:right}
.nva-ev-side .nva-face{grid-row:1/4;grid-column:1;width:112px;height:140px;margin:0;border:5px solid #f3e8cf;border-radius:0;box-shadow:none}
.nva-ev-r .nva-face{grid-column:2}
.nva-ev-side small{grid-column:2;grid-row:1;font:600 17px/1.25 var(--serif);color:#fff;padding-top:12px}
.nva-ev-side strong{grid-column:2;grid-row:2;font:600 64px/1 var(--serif);color:#fff;margin:0}
.nva-ev-side span:not(.nva-face){grid-column:2;grid-row:3;font:500 14px/1.3 var(--sans);color:#fbf3df;padding-bottom:12px}
.nva-ev-r small,.nva-ev-r strong,.nva-ev-r span:not(.nva-face){grid-column:1;padding-left:16px}
.nva-ev-d small,.nva-ev-d strong,.nva-ev-d span:not(.nva-face){padding-right:16px}
.nva-ev-mid{background:#0d1a2a;border:0;border-radius:0;padding:10px 16px}
.nva-ev-mid b{font:600 23px/1.2 var(--serif);color:#e8c476}
.nva-ev-mid small{font:500 14px/1.35 var(--sans);color:#f3e8cf}
.nva-evbar{height:26px;margin:0;border:0;border-radius:0;background:#0d1a2a}
.nva-evbar i{top:0;bottom:0;border-left:3px solid #f3e8cf;box-shadow:none}
.nva-pres-grid{margin:18px var(--nvx) 0;gap:18px}
.nva-map-note{font:500 14px/1.4 var(--sans);color:#d9ccae}
.nva-call{background:#fffaf0;border:0;border-radius:0;padding:9px 12px}
.nva-call span{overflow-wrap:normal;font:600 14px/1.3 var(--sans);color:#1f2a37}
.nva-call b{font:600 14px/1.3 var(--sans);color:#4a5361}
.nva-call.nva-p-d b{color:%(BL)s}
.nva-call.nva-p-r b{color:%(RD)s}
.nva-call-list{margin-top:8px;grid-template-columns:repeat(auto-fill,minmax(168px,1fr))}
.nva-state-list li{font:500 14px/1.35 var(--sans);color:#1f2a37;border-color:#cdbd99}
.nva-state-list b{color:#1f2a37;font-size:14px}
.nva-state-list small{color:#4a5361;font-size:14px}
.nva-side .nva-muted{color:#1f2a37;font-size:15px}
.nva-result{margin:34px var(--nvx) 0;padding:0;background:#efe4cc;border:0;border-radius:0;box-shadow:none;overflow:visible;color:#1f2a37;display:block}
.nva-result::before{display:none}
.nva-result-head{display:grid;grid-template-columns:auto minmax(0,1fr);gap:0 34px;padding:0;align-items:center;background:#3a4657}
.nva-w-d .nva-result-head{background:%(BL)s}
.nva-w-r .nva-result-head{background:%(RD)s}
.nva-w-i .nva-result-head{background:%(PL)s}
.nva-result-head>.nva-face{order:0;grid-column:1;grid-row:1;width:224px;height:280px;margin:0;border:7px solid #f3e8cf;border-radius:0;box-shadow:none}
.nva-result-head>div:first-child{grid-column:2;grid-row:1;padding:18px 0}
.nva-result-head:not(:has(>.nva-face))>div:first-child{grid-column:1/3;padding:28px 34px}
.broadcast-result-kicker{font:600 16px/1.3 var(--sans);letter-spacing:0;text-transform:none;color:#fbf3df}
.nva-result-head h3{font:600 clamp(40px,5.4vw,76px)/1.02 var(--serif);color:#fff;margin:8px 0 12px;text-shadow:none;max-width:none;animation:none}
.nva-personal{font:500 18px/1.45 var(--sans);color:#fff}
.nva-your-share{color:#fff}
.nva-your-share b{color:#fff}
.nva-final-stamp{display:none}
.nva-desk:has(.nva-result) .nva-report{display:none}
.nva-split{height:auto;min-height:0;margin:0;border-radius:0;box-shadow:none}
.nva-split i{flex-direction:row;flex-wrap:wrap;gap:2px 16px;padding:11px 20px;min-width:170px;justify-content:flex-start;background-image:none}
.nva-split i:last-child{justify-content:flex-end}
.nva-split-d{background:#1d3f6d}
.nva-split-r{background:#7d2a25}
.nva-split-i{background:#503560}
.nva-split b{font:600 30px/1 var(--serif);color:#fff;text-shadow:none}
.nva-split-who em{font:500 15px/1.3 var(--sans);color:#fff;opacity:1;white-space:normal}
.nva-split-who .nva-face{display:none}
.nva-result>.nva-poll,.nva-result>.nva-margin,.nva-result>.nva-close,.nva-result>.nva-outcome,.nva-result>.nva-also,.nva-result>.nva-final-shares,.nva-second-h{margin:0;padding:16px 30px 0;background:none;border:0;border-radius:0}
.nva-result>:last-child{padding-bottom:22px}
.nva-poll,.nva-margin,.nva-close,.nva-outcome p,.nva-detail p{font:500 16px/1.55 var(--sans);color:#1f2a37;max-width:96ch}
.nva-margin b,.nva-close b,.nva-margin span{color:#1f2a37;font:inherit;font-weight:700;text-transform:none;letter-spacing:0;display:inline}
.nva-close span{font:700 16px/1.4 var(--sans);letter-spacing:0;text-transform:none;color:#1f2a37}
.nva-outcome h4,.nva-final-shares h4,.nva-second-h{font:600 20px/1.25 var(--serif);letter-spacing:0;text-transform:none;color:#1f2a37}
.nva-outcome h4{margin:0 0 3px}
.nva-result>.nva-also{padding-top:12px}
.nva-also-wrap>summary{font:600 15px/1.4 var(--sans);letter-spacing:0;text-transform:none;color:#1f2a37;text-decoration:underline;text-underline-offset:3px}
.nva-also-wrap>summary b{background:none;padding:0;font-weight:600}
.nva-detail{border-color:#cdbd99}
.nva-detail summary{font:600 15px/1.4 var(--sans);color:#1f2a37}
.nva-rows .nva-row{border-color:#cdbd99;background:none;box-shadow:none}
.nva-row-id b{font:600 16px/1.3 var(--serif);color:#1f2a37}
.nva-row-id small{color:#4a5361;font-size:14px}
.nva-row-bar{height:14px;border:0;border-radius:0;background:#d6c8a5}
.nva-p-d .nva-row-bar i{background:%(BL)s}
.nva-p-r .nva-row-bar i{background:%(RD)s}
.nva-p-i .nva-row-bar i{background:%(PL)s}
.nva-row-share{color:#1f2a37}
.nva-row .nva-face{width:44px;height:55px;border:3px solid #fffaf0;border-radius:0}
.nva-board .nva-muted,.nva-muted{color:#1f2a37}
.nva-pres .nva-result{display:flex;flex-direction:column}
.nva-pres .nva-result>.nva-final-ev{order:-2}
.nva-pres .nva-result>.nva-result-head{order:-3}
.nva-pres .nva-result>.nva-final-shares{order:-1;padding-bottom:12px}
.nva-pres .nva-split{align-self:stretch}
.nva-map-frame,.nva-map-frame .usmap{border:0;background:none;border-radius:0}
.nva-final-shares .nva-margin{border:0;padding:0;margin:0}
.nva-final-shares .nva-margin span{display:none}
@media (max-height:960px){
.nva-st{grid-template-columns:176px minmax(0,1fr)}
.nva-st:last-child{grid-template-columns:minmax(0,1fr) 176px}
.nva-stage .nva-st .nva-face{width:176px;height:220px}
.nva-stage,.nva-result{margin-top:24px}
}
@media (max-height:760px){
.nva-mast{padding-block:7px}
.nva-race{padding-block:9px 8px}
.nva-report{padding-bottom:10px}
.nva-st{grid-template-columns:136px minmax(0,1fr)}
.nva-st:last-child{grid-template-columns:minmax(0,1fr) 136px}
.nva-stage .nva-st .nva-face{width:136px;height:170px;border-width:5px}
.nva-st-pct{font-size:60px;margin-top:6px}
.nva-stage,.nva-result{margin-top:16px}
.nva-st-lead{padding-block:9px;font-size:19px}
.nva-wide{height:22px}
.nva-grid{margin-top:14px}
.nva-result-head>.nva-face{width:160px;height:200px}
.nva-result-head h3{font-size:clamp(34px,4.6vw,54px);margin:4px 0 8px}
}
.nva-second-h{padding-bottom:12px}
.nva-st .nva-face>.nva-party{width:100%;height:100%;border:0;border-radius:0;background:#8a7a58;color:#fffaf0;font:600 64px/1 var(--serif);display:grid;place-items:center}
.nva-grid-solo .nva-chart-card{display:block}
.nva-st-row:has(.nva-st~.nva-st~.nva-st) .nva-st{grid-template-columns:136px minmax(0,1fr);text-align:left}
.nva-st-row:has(.nva-st~.nva-st~.nva-st) .nva-face{order:0;width:136px;height:170px;border-width:5px}
.nva-st-row:has(.nva-st~.nva-st~.nva-st) .nva-st-txt{padding:10px 16px}
.nva-st-row:has(.nva-st~.nva-st~.nva-st) .nva-st-name{font-size:21px}
.nva-st-row:has(.nva-st~.nva-st~.nva-st) .nva-st-pct{font-size:50px}
.nva-st-row:has(.nva-st~.nva-st~.nva-st) .nva-vs{width:6px;font-size:0}
@media (max-width:1180px){
.nva-st-row:has(.nva-st~.nva-st~.nva-st) .nva-st{grid-template-columns:112px minmax(0,1fr)}
.nva-st-row:has(.nva-st~.nva-st~.nva-st) .nva-face{width:112px;height:140px}
.nva-st-row:has(.nva-st~.nva-st~.nva-st) .nva-st-pct{font-size:42px}
}
@media (max-width:900px){
.nva-st{grid-template-columns:112px minmax(0,1fr)}
.nva-st:last-child{grid-template-columns:minmax(0,1fr) 112px}
.nva-stage .nva-st .nva-face{width:112px;height:140px}
.nva-st-txt{padding:10px 14px}
.nva-st-name{font-size:20px;overflow-wrap:normal}
.nva-st small{font-size:14px}
.nva-st-pct{font-size:44px}
.nva-vs{width:30px}
.nva-st-row:has(.nva-st~.nva-st~.nva-st) .nva-st{grid-template-columns:minmax(0,1fr);align-content:start}
.nva-st-row:has(.nva-st~.nva-st~.nva-st) .nva-face{width:88px;height:110px}
.nva-ev{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
.nva-ev-side strong{font-size:52px}
.nva-ev-side small{font-size:15px}
.nva-pres-grid{grid-template-columns:minmax(0,1fr)}
.nva-axis{font-size:13px}
.nva-result-head{gap:0 22px}
}
""".replace("%(BL)s",BL).replace("%(RD)s",RD).replace("%(PL)s",PL))
MM=R("""
@self{background:#0d1a2a;padding:20px;place-items:center;overflow:auto}
.mmc.mmc-cine{max-width:900px;width:100%;padding:0;margin:0;background:#efe4cc;border:0;border-radius:0;box-shadow:none;color:#1f2a37;display:block;overflow:visible}
.mmc::after,.mmc::before{display:none}
.mmh{height:auto;min-height:0;padding:300px 36px 0 272px;background:none;overflow:visible;position:relative;border:0}
.mmh::before{content:"";display:block;position:absolute;left:0;right:0;top:0;bottom:auto;width:auto;height:280px;background:#16293f url(../assets/scenes/wide-legislator.webp) 50% 40%/cover;opacity:1;inset:0 0 auto 0}
.mmh>.scene,.mmh-shade,.mmh-seal{display:none}
.mmh-face{position:absolute;left:36px;right:auto;top:36px;bottom:auto;width:200px;height:250px;margin:0;border:7px solid #fffaf0;border-radius:0;box-shadow:none;background:#d9ccae;overflow:visible;display:block;z-index:2}
.mmh-face img{width:100%;height:100%;object-fit:cover;object-position:50% 0;border-radius:0;border:0;box-shadow:none;display:block}
.mmh-face small{position:absolute;left:-7px;right:-7px;top:100%;margin:0;padding:8px 10px 9px;background:#fffaf0;color:#1f2a37;font:600 16px/1.2 var(--serif);letter-spacing:0;text-transform:none;text-align:center;text-shadow:none;display:block;max-width:none}
.mmh-t{position:static;padding:0;margin:0;background:none}
.mmh-t .kick{position:absolute;left:272px;top:280px;transform:translateY(-100%);padding:9px 16px;background:#e8c476;color:#1c1508;font:600 15px/1.25 var(--sans);letter-spacing:0;text-transform:none;text-shadow:none;border:0;margin:0}
.mmh-t h2{position:static;margin:0;font:600 40px/1.08 var(--serif);color:#1f2a37;text-shadow:none;max-width:none;text-wrap:balance}
.mmb{display:block;margin:0;padding:16px 36px 4px 272px;background:none;max-height:none;overflow:visible;min-height:0}
.mmt{background:none;border:0;border-top:1px solid #cdbd99;border-radius:0;box-shadow:none;padding:11px 0;margin:0}
.mmt p{font:500 16px/1.5 var(--sans);color:#1f2a37;margin:0}
.mmt p b{color:#1f2a37;font:700 16px/1.5 var(--sans);letter-spacing:0;text-transform:none;display:inline;margin:0}
.mmt-bar{display:block;height:12px;margin:8px 0 2px;border:0;border-radius:0;background:#c98a82;box-shadow:none;overflow:hidden}
.mmt-bar i{display:block;height:100%;background:#2c568f;border-radius:0;box-shadow:none}
.mmf{padding:12px 36px 26px 272px;margin:0;background:none;border:0;text-align:left;display:block}
.mmf button{margin:0;min-height:46px;min-width:160px;background:#1f3a5f;border:0;border-radius:5px;color:#fff;font:600 16px/1.2 var(--sans);box-shadow:none;text-shadow:none}
.mmf button:hover{background:#2c568f}
@media (max-height:760px){
.mmh{padding:184px 32px 0 240px}
.mmh::before{height:170px}
.mmh-face{top:24px;width:172px;height:215px}
.mmh-t .kick{top:170px;left:240px}
.mmh-t h2{font-size:32px}
.mmb{padding:12px 32px 2px 240px}
.mmf{padding:8px 32px 20px 240px}
.mmt{padding:8px 0}
}
""",'html body .mm[data-mood]:not(#_#_#_#_)')
for k,(w,p) in dict(veto=('governor','50% 40%'),office=('hall','100% 20%'),lose=('street','50% 60%'),removed=('corridor','50% 50%'),plain=('address','50% 50%')).items():
    MM+='html body .mm[data-mood="%s"]:not(#_#_#_#_) .mmh::before{background-image:url(../assets/scenes/wide-%s.webp)!important;background-position:%s!important}\n'%(k,w,p)
MM+='html body .mm:is([data-mood="lose"],[data-mood="removed"],[data-mood="veto"]):not(#_#_#_#_) .mmh-t .kick{background:#1f2a37!important;color:#f3e8cf!important}\n'
QR=R("""
@self{background:#0d1a2af0;backdrop-filter:none}
.qr{background:#efe4cc;border:0;border-radius:0;box-shadow:none;color:#1f2a37;padding:0 0 0;max-width:900px;width:min(900px,100%);opacity:1}
.qr>header{height:auto;min-height:0;margin:0;padding:22px 36px 20px;background:#16293f;border:0;border-radius:0;position:relative;display:block;overflow:hidden}
.qr-scene,.qr-shade{display:none}
.qr-ht{position:static;padding:0;margin:0}
.qr-ht small{font:600 15px/1.3 var(--sans);letter-spacing:0;text-transform:none;color:#e8c476;display:block}
.qr-ht h2{font:600 38px/1.1 var(--serif);color:#fbf3df;margin:3px 0 5px;text-shadow:none}
.qr-ht span{font:500 15px/1.35 var(--sans);color:#d9ccae;letter-spacing:0;text-transform:none}
.qr>:not(header):not(footer):not(.qr-figs){margin-left:36px;margin-right:36px}
.qr h3{font:600 22px/1.25 var(--serif);letter-spacing:0;text-transform:none;color:#1f2a37;margin-top:20px;margin-bottom:6px;border:0;padding:0}
.qr p,.qr li,.qr li b{color:#1f2a37}
.qr p{font:500 15.5px/1.5 var(--sans)}
.qr-figs{margin:0;padding:0 36px;gap:0;background:#fffaf0;border:0;border-radius:0;display:flex;flex-wrap:wrap}
.qr-fig{flex:1 1 0;min-width:150px;background:none;border:0;border-left:1px solid #d8c9a6;border-radius:0;padding:15px 18px 14px;box-shadow:none}
.qr-fig:first-child{border-left:0;padding-left:0}
.qr-fig small{font:600 14px/1.3 var(--sans);letter-spacing:0;text-transform:none;color:#4a5361}
.qr-fig b{font:600 34px/1.1 var(--serif);color:#1f2a37;display:block;margin:3px 0 2px}
.qr-fig span{font:600 14px/1.35 var(--sans);color:#4a5361}
.qr-fig.qr-up span{color:#22603c}
.qr-fig.qr-down span{color:#98332c}
.qr-fig span em{color:#4a5361;font-style:normal;font-weight:500}
.qr-why{font-size:14px;line-height:1.4;color:#1f2a37;margin:5px 0 0}
.qr-ev{padding:0;margin-top:0;list-style:none}
.qr-ev li{background:none;border:0;border-top:1px solid #cdbd99;border-radius:0;box-shadow:none;padding:13px 0;align-items:center}
.qr-ev li:first-child{border-top:0}
.qr-ev li b{font:600 17px/1.3 var(--serif);color:#1f2a37}
.qr-ev li p{margin:3px 0 0}
.qr-face{width:56px;height:70px;border:3px solid #fffaf0;border-radius:0;overflow:hidden;padding:0;box-shadow:none}
.qr-face img{width:100%;height:100%;border-radius:0;object-fit:cover;object-position:50% 0;border:0}
.qr-face>*{width:100%;height:100%;border-radius:0;display:grid;place-items:center}
.qr-stop{margin-top:14px;margin-bottom:14px}
.qr-dot{background:#1f3a5f;border:0;border-radius:0;color:#f3e8cf;box-shadow:none}
.qr-open,.qr-bill{background:transparent;border:1px solid #1f3a5f;color:#1f3a5f;border-radius:5px;font:600 15px/1.2 var(--sans);min-height:40px;padding:8px 16px;box-shadow:none}
.qr-open:hover,.qr-bill:hover{background:#fffaf0}
.qr-also li{color:#1f2a37;font:500 15.5px/1.5 var(--sans)}
.qr-more summary{color:#1f2a37;font:600 15px/1.4 var(--sans)}
.qr-stop{background:#fffaf0;border:0;border-radius:0;padding:12px 16px}
.qr>footer{background:#efe4cc;border:0;border-top:1px solid #cdbd99;margin:18px 0 0;padding:14px 36px 18px;box-shadow:none}
.qr-desk,.qr-desk b{color:#1f2a37;font-size:16px}
.qr>footer button{min-height:46px;border-radius:5px;font:600 16px/1.2 var(--sans);padding:10px 22px;box-shadow:none;text-shadow:none}
.qr>footer .qr-go{background:#1f3a5f;border:1px solid #1f3a5f;color:#fff}
.qr>footer .qr-ok{background:transparent;border:1px solid #1f3a5f;color:#1f3a5f}
@media (max-height:760px){
.qr>header{padding-block:14px 12px}
.qr-ht h2{font-size:30px}
.qr-fig{padding-block:10px}
.qr-fig b{font-size:28px}
}
""",'html body .qr-back:not(#_#_#_#_)')
c+=NIGHT+MM+QR
# your own bill after filing: one paper sheet on the solid teal board, no box inside a box
c+=A('Legislature')+""" .lgx>.lgx-own:is(section,#_#_#_){background:#16363e!important;border:0!important;border-radius:0!important;box-shadow:none!important;padding:18px 22px 22px!important}
"""+A('Legislature')+""" .lgx-own>.lgx-panel-head:is(header,#_#_#_){border:0!important;padding-bottom:12px!important}
"""+A('Legislature')+""" .lgx-own .lgx-bill-card:is(article,#_#_#_),"""+A('Legislature')+""" .lgx-own .bc:is(.bc,#_#_#_){border-radius:0!important;box-shadow:none!important}
"""+A('Legislature')+""" .lgx-own .path:is(.path,#_#_#_){border:0!important;border-radius:0!important;background:#f0dfb4!important;padding:14px 18px!important}
"""+A('Legislature')+""" .lgx-own .stg>span:is(span,#_#_#_){border-radius:0!important;font-size:14px!important}
"""+A('Legislature')+""" .lgx-own .whip:is(.whip,#_#_#_),"""+A('Legislature')+""" .lgx-own .whip i:is(i,#_#_#_){border-radius:0!important}
"""+A('Legislature')+""" .lgx-own .wt:is(.wt,#_#_#_){border-radius:0!important;box-shadow:none!important;border:1px solid #cdbd99!important}
"""+A('Legislature')+""" .lgx-own .pf img:is(img,#_#_#_){border-radius:0!important}
"""
# a long governor's name runs over the first window: the wall stays dark under it
c+='@media(min-width:1400px) and (max-width:1699px){'+A('Executive')+'.bk-on[data-bk=cabinet][data-bk] .bk-wall.bk-wall::after{background:linear-gradient(90deg,#0c1614f2 0,#0c1614e6 46%,#0c1614d1 56%,#0c161400 72%)!important}}\n'
# the first row on a citizen's desk lies on its own light sheet
c+=A('Office')+' .office-desk :is(.it,.office-row):is(div,article,li,#_#_#_){background:linear-gradient(#fffdf6,#fbf2de)!important}\n'
# the party word keeps its own dark tag wherever a long name puts it, and a letter's title in a small window is never cut
c+=A('Office')+' .dk-id h2>span:is(span,#_#_#_){background:#0c1219!important;color:#f3e8cf!important;padding:4px 10px 4px 6px!important;border-radius:3px!important;opacity:1!important}\n'+A('Office')+' .dk-triage>.dk-list .dk-q b:is(b,#_#_#_#_){display:block!important;-webkit-line-clamp:none!important;overflow:visible!important}\n'
c+='@media(max-width:1000px){'+A('Legislature')+'.bk-on .bk-wall.bk-wall::after{background:#0c1219cc!important}}\n'
# wide windows: the words stand on a dark side of the street, never on its windows
c+='@media(min-width:1400px){'+A('Stories')+'.bk-on.bk-on .bk-pic.bk-pic::after{background:linear-gradient(90deg,#0a1220f5 0,#0a1220f0 58%,#0a1220b8 68%,#0a122000 82%),linear-gradient(180deg,#0a122000 500px,#0c1420 655px)!important}'+A('Stories')+'.bk-on .bst-hero h2:is(h2,#_#_#_#_),'+A('Stories')+'.bk-on .bst h3:is(h3,#_#_#_#_){max-width:800px}\n'
c+=A('Elections')+'.bk-on[data-bk=campaign][data-bk] .bk-pic.bk-pic::after{background:linear-gradient(90deg,#0a1220f5 0,#0a1220eb 40%,#0a12208c 48%,#0a122000 56%),linear-gradient(180deg,#0a122000 84%,#0c1420 100%)!important}'+A('Elections')+'.bk-on[data-bk=campaign] .rk-next p:is(p,#_#_#_){max-width:560px!important}}\n'
c+='@media(min-width:1400px){'+A('Stories')+'.bk-on .bst-t>h3:is(h3,#_#_#_#_){font-size:43px!important;line-height:1.12!important;max-width:660px!important}'+A('Stories')+'.bk-on .bst-t>p:is(p,#_#_#_#_){max-width:620px!important}}\n'
# ROUND FIVE. One kit for every page: the main button is gold, the second one dark (ink outline on paper), corners are square, a page's switches look the same everywhere
def KP(s,n=46): return A(s,n)
KITP=[['Energy','Justice','Courts','Economy','Executive','Elections','Laws','Draft','State','News','Office','Stories','People','Legislature','History']][0]
def KT(pages,sel,body): return ','.join(KP(s)+' '+x for s in pages for x in (sel if isinstance(sel,list) else [sel]))+'{'+body+'}\n'
GOLD='-webkit-text-fill-color:currentColor!important;background:#efcf8a!important;color:#1c1508!important;border:0!important;border-radius:3px!important;box-shadow:inset 0 0 0 1px #a8843f,0 6px 10px -6px #000a!important;text-shadow:none!important;filter:none!important'
DARK='-webkit-text-fill-color:currentColor!important;background:#111b27!important;color:#f3ead6!important;border:0!important;border-radius:3px!important;box-shadow:inset 0 0 0 1px #8b99a8!important;text-shadow:none!important'
INK='-webkit-text-fill-color:currentColor!important;background:#0000!important;color:#1d2a3a!important;border:0!important;border-radius:3px!important;box-shadow:inset 0 0 0 1.5px #4a5564!important;text-shadow:none!important'
MAIN=[('Energy','.ch76-act .en-fit'),('Energy','.en-natl .jgo'),('Economy','.cp-econ-go'),('State','.cpn-go'),('Laws','.bst-c>button:not(.s)'),('People','.bst-c>button:not(.s)'),('Draft','.dfstart-card button.s'),('Draft','.draft-actions>button:not(.s)'),('Legislature','.lgx-empty .lgx-btn'),('History','.cpf-card>button'),('Executive','.xg-from-b>button:not(.s)'),('Courts','.ct-open')]
for s,x in MAIN: c+=KP(s)+' '+x+'{'+GOLD+'}\n'+KP(s)+' '+x+':is(:hover,:focus-visible){background:#f8dfa6!important}\n'
for s,x in [('Energy','.ch76-act .en-all'),('Laws','.bst-c>button.s'),('People','.bst-c>button.s'),('People','.r80-next>button'),('Executive','.xg-from-b>button.s'),('History','.ch70-chip')]: c+=KP(s)+' '+x+'{'+DARK+'}\n'+KP(s)+' '+x+':is(:hover,:focus-visible){background:#22303f!important}\n'
for s,x in [('Legislature','.lgx-biz-acts .lgx-btn.secondary'),('Justice','.jgo')]: c+=KP(s)+' '+x+'{'+INK+'}\n'+KP(s)+' '+x+':is(:hover,:focus-visible){background:#1d2a3a14!important}\n'
c+=KP('Legislature')+' .lgx-biz-row.shown .lgx-biz-acts .lgx-btn:first-child{background:#1f6b3f!important;color:#fffaf0!important;box-shadow:none!important}\n'
c+=KP('History')+' .ch70-chip.on{background:#2d2a20!important;color:#ffe6b0!important;box-shadow:inset 0 0 0 1px #b19359!important}\n'
# one switch: dark, a gold top edge on the one in use
for s in ['Justice','Energy','Economy','Courts','History']:
  c+=KP(s)+' .subnav:not(.c107-metrics)>button{'+DARK+';min-height:38px!important;padding:8px 14px!important;transform:none!important;font:600 14px/20px var(--sans)!important}\n'+KP(s)+' .subnav:not(.c107-metrics)>button::after{content:none!important}\n'+KP(s)+' .subnav:not(.c107-metrics)>button.on{background:#2d2a20!important;color:#ffe6b0!important;box-shadow:inset 0 2px 0 #efcf8a,inset 0 0 0 1px #b19359!important}\n'
# Sign and Veto: two plain buttons of the usual height, what each one does in ink beneath; three bills wait on one line
for s in ['Office','Executive','Legislature']:
  c+=KP(s)+""" .sgn{& .sgn-c{align-items:stretch!important;gap:12px!important;margin-top:auto!important} & .sgn-c>button{display:flex!important;flex-direction:column!important;align-items:stretch!important;justify-content:flex-start!important;gap:8px!important;padding:0!important;min-height:0!important;height:auto!important;background:none!important;border:0!important;box-shadow:none!important;border-radius:3px!important;text-align:left!important;color:#2a2619!important}
  & .sgn-c>button>b{display:block!important;padding:9px 12px!important;border-radius:3px!important;background:#1f6b3f!important;color:#fffaf0!important;font:600 20px/24px var(--serif)!important;text-align:center!important} & .sgn-c>button.s>b{background:#8c2529!important}
  & .sgn-c>button>span{display:block!important;color:#3a3222!important;font:400 14px/20px var(--sans)!important;text-wrap:pretty} & .sgn-c>button:is(:hover,:focus-visible)>b{filter:brightness(1.15)}
  & .sgn-f:has(.pf-plate){display:none!important} & header:has(.sgn-f .pf-plate){display:block!important}}
"""
c+=KP('Executive')+' .lgx-sheets:has(>.sgn:nth-child(2)),'+KP('Executive')+' .sgn-grid{align-items:stretch!important}\n'+KP('Executive')+""" .lgx-sheets>.sgn{display:flex!important;flex-direction:column!important;height:auto!important;& .sgn-r{flex:1 1 auto!important;display:flex!important;flex-direction:column!important} &:nth-child(n+2) .sgn-v>p{display:none!important}}
"""
c+=KP('Legislature')+' .bill-fold>summary>em{'+GOLD+';padding:9px 16px!important}\n'+KP('Legislature')+' .bill-fold>summary{align-items:center!important}\n'
# the top bar: every figure on one line, and a long label stays on one
c=c.replace('.dossier-metric:has(>.dossier-meter){& .dossier-label','.dossier-metric{& .dossier-label')
c+="""html body .shell header.top.dossier-ribbon:is(header,#_#_#_#_) .dossier-metric .dossier-label{white-space:nowrap!important;margin-right:-10px!important;letter-spacing:0!important}
html body #bar.cmd:is(#bar,#_#_#_#_):has(>.dec>b[data-n]:not([data-n="0"])) button.big:not(:disabled){background:#1a222c!important;color:#f4e3bd!important;box-shadow:inset 0 0 0 1.5px #c9a55f!important;border-color:#0000!important}
html body #bar.cmd:is(#bar,#_#_#_#_):has(>.dec>b[data-n]:not([data-n="0"])) button.big:not(:disabled):is(:hover,:focus-visible){background:#efcf8a!important;color:#1c1508!important}
"""
# small windows: the page's own subject stands whole in the first view
Z='@media(min-width:1000px) and (max-height:780px){'
c+=Z+KP('Draft')+""".bk-on{& .scene{height:54px!important;min-height:0!important} & .scene .cap{height:54px!important;min-height:0!important} & section.dfstart{padding:10px 20px 14px!important;margin-bottom:12px!important} & .dfstart .dfctl{display:none!important} & .dfstart>p.m{margin:0 0 8px!important} & .dfstart>h3{margin:0 0 2px!important;padding:0!important;border:0!important}
  & .dfstart-card{padding:9px 12px!important;gap:6px!important} & .dfstart-card>b{font-size:16px!important;line-height:20px!important} & .dfs-chair{display:none!important} & .dfs-vote>small{white-space:nowrap}}
"""+KP('Courts')+""".bk-on{& .judicial-bench .jus .pt{height:118px!important;object-fit:cover!important;object-position:50% 0!important}}
"""+KP('Legislature')+""".bk-on{& .lgx-visitor{display:none!important} & .lgx-seating .lgx-panel-head{flex-direction:row!important;flex-wrap:wrap;align-items:baseline!important;gap:4px 18px!important} & .lgx-legend-note{display:none!important} & .lgx-biz .lgx-sub{display:none!important}}
"""+KP('Energy')+""".bk-on{& .en-natl .jfed{display:none!important} & .en-natl{margin-bottom:0!important} & .en-natl h3{font-size:30px!important;line-height:36px!important} & .c107-metrics{margin-top:-8px!important}}
}
"""
c+=Z+KP('Courts')+""".bk-on{& .judicial-bench .jus>.pf{height:118px!important;min-height:0!important;aspect-ratio:auto!important;flex:0 0 118px!important;overflow:hidden!important} & .judicial-bench .jus h4{min-height:42px!important;margin:2px 0 0!important} & .judicial-bench .jus h4 .lnk{font-size:15px!important;line-height:19px!important;white-space:normal!important;padding:0 4px!important;text-align:center!important} & .judicial-profile-meta>small{min-height:0!important}}
"""+','.join(KP(s)+' .sgn .sgn-v>div>span:not(.sgn-b)' for s in ['Office','Executive','Legislature'])+"""{white-space:nowrap!important}
"""+KP('Executive')+""" .sgn .sgn-v>div{display:block!important} 
"""+KP('Executive')+""" .sgn .sgn-v>div>:is(b,small,span:not(.sgn-b)){display:block!important}
"""+KP('Draft')+""" .draft-actions{flex-wrap:nowrap!important;gap:10px!important;& select{width:120px!important;min-width:0!important} & button.s{white-space:nowrap!important;padding-inline:4px!important}}
"""+KP('Office')+""" .dk-tone,"""+KP('Office')+""" .bk-wall+* small{text-transform:none!important}
}
"""
c+=KP('Executive',60)+' .xg-sheets{align-items:stretch!important;grid-auto-rows:auto!important}\n'+KP('Executive')+""" .xg-sheets>li{display:flex!important;& >.sgn{flex:1 1 auto!important;height:auto!important;display:flex!important;flex-direction:column!important} & .sgn-l{flex:0 0 auto!important} & .sgn-r{flex:1 1 auto!important;display:flex!important;flex-direction:column!important;justify-content:flex-start!important} & .sgn-v{margin-top:auto!important} & .sgn-c{margin-top:0!important}}
"""+KP('Executive')+""" .xg-sheets>li:nth-child(n+2) .sgn-v>p{display:none!important}
"""
c+=KP('Justice')+""" .jfed{margin:0 0 -14px!important;padding:14px 20px!important;border:0!important;border-radius:3px 3px 0 0!important;background:#dfcfa8!important;box-shadow:none!important;color:#2a2619!important}
"""+KP('People')+""" .pc-who{"""+PAPER+"""}
"""+KP('Office')+""" .office-work{background:none!important;border:0!important;box-shadow:none!important;padding:10px 0 0!important;border-radius:0!important;& .command-kicker{display:none!important} & .x{} & .office-exec-grid{gap:0!important;border-top:1px solid #ffffff26} & .office-exec-grid>div{background:none!important;border:0!important;border-radius:0!important;box-shadow:none!important;padding:12px 18px 4px 0!important} & .office-exec-grid>div+div{border-left:1px solid #ffffff26!important;padding-left:18px!important} & .office-exec-grid small{font-size:14px!important;text-transform:none!important;letter-spacing:0!important} & .office-exec-grid span{font-size:14px!important} & .office-work-foot{padding-top:8px!important;font-size:15px!important}}
"""
c+=KP('Office')+""" .ohf dt{text-transform:none!important;letter-spacing:0!important;font-size:14px!important} """+KP('Office')+""" .ohf dt::first-letter{text-transform:uppercase!important}
"""
# A person's file: one sheet of paper, the person, where you stand with them and what you can do first. No box inside a box.
DN='html body .drawer[aria-label="Profile"]:not(.r80-doss *):not(#_#_#_#_#_#_)'
PROF=R("""
@self {background:#f0e6cf url("../assets/scenes/wide-paper.webp") 0 0/900px auto;color:#2a2619;border:0;border-radius:0;box-shadow:-18px 0 40px #000a;padding:30px 34px 40px;display:flex;flex-direction:column}
>* {order:9;flex:none}
>.x {position:absolute;right:16px;top:16px;order:0;background:#1d2a3a;color:#fffaf0;border:0;border-radius:3px;margin:0;box-shadow:none}
>.profile-identity {order:0;display:flex;align-items:flex-end;gap:24px;background:none;border:0;border-radius:0;box-shadow:none;padding:0 50px 18px 0;margin:0;border-bottom:2px solid #1d2a3a}
.profile-identity::before, .profile-identity::after {content:none}
.profile-portrait {width:150px;height:186px;flex:none;padding:7px;background:#fffaf0;border:0;border-radius:0;box-shadow:0 8px 16px -6px #0009}
.profile-portrait>.pt {width:136px;height:172px;border:0;border-radius:0;box-shadow:none;object-fit:cover}
.profile-identity .command-kicker {display:none}
.profile-identity .t {padding:0;align-self:flex-end;color:#2a2619;display:flex;flex-direction:column}
.profile-identity h2 {font:500 36px/1.1 var(--serif);color:#1d2a3a;margin:0 0 6px;text-shadow:none;order:1}
.profile-identity .t>div {order:3;font-size:15px;line-height:22px;color:#3a3222}
.profile-identity .t>.tag {order:2;align-self:flex-start;background:none;border:0;padding:0;margin:0 0 4px;color:#7c2821;font:600 17px/1.3 var(--sans);letter-spacing:0;text-transform:none}
.profile-identity .t :is(b,span.nw) {color:#3a3222;font-size:15px}
>.memo {order:5;font:400 16.5px/1.55 var(--serif);color:#2a2619;background:none;border:0;box-shadow:none;margin:0;padding:18px 0;border-top:1px solid #1d2a3a40}
>section {background:none;border:0;border-radius:0;box-shadow:none;padding:16px 0 18px;margin:0;border-top:1px solid #1d2a3a40}
>section::before, >section::after {content:none}
>.pro-stand {order:1;border-top:0}
>.pro-act {order:2}
>.pro-want {order:3}
>.pro-style {order:4}
>.pro-faces {order:6}
>.pro-more {order:7;background:none;border:0;border-top:1px solid #1d2a3a40;border-radius:0;padding:14px 0;margin:0;box-shadow:none}
.pro-more>summary {color:#1d2a3a;font:600 16px/1.4 var(--sans)}
section>.command-kicker, h3.ch, .pro-more h3.ch {display:block;color:#1d2a3a;font:600 18px/1.3 var(--serif);letter-spacing:0;text-transform:none;margin:0 0 8px;border:0;padding:0;background:none}
h3.ch::before, h3.ch::after, .command-kicker::before {content:none}
>h3.ch {border-top:1px solid #1d2a3a40;padding:16px 0 0;margin:14px 0 8px}
.chr-box {background:none;border:0;border-radius:0;box-shadow:none;padding:0;margin:0}
*:is(p,li,small,span,b,em,i,q,dt,dd,summary,.m,.n,.tl>div):not(.pb,button *,.pt *,.pro-track *,.hb *,.up,.dn,.y,.nn) {color:#3a3222}
section>p, .chr-box p, section p {font-size:16px;line-height:1.5}
.pro-stand h3 {font:500 22px/1.25 var(--serif);color:#1d2a3a;margin:8px 0 4px}
.pro-track {height:10px;border-radius:0;border:0;background:linear-gradient(90deg,#a8433c,#cdbf98 50%,#2f7a53)}
.pro-track>i {background:#1d2a3a;border:2px solid #fffaf0;border-radius:0;box-shadow:0 1px 3px #0008;width:10px}
.pro-scale span {font-size:13px}
.pro-act>button, .pro-me>button, .pro-act .pro-talk {background:#efcf8a;color:#1c1508;border:0;border-radius:3px;box-shadow:inset 0 0 0 1px #a8843f,0 6px 10px -6px #000a;width:auto;justify-self:start;text-align:left;padding:11px 18px;font:600 16px/1.35 var(--sans);text-shadow:none;max-width:100%}
.pro-act>button :is(b,small), .pro-me>button :is(b,small) {color:#1c1508;display:block}
.pro-act>button small {font:400 14px/1.4 var(--sans);margin-top:3px}
.pro-act>button.pro-lobby, .pro-act>button.s~button.s {background:#0000;box-shadow:inset 0 0 0 1.5px #4a5564}
.pro-act>button:is(:hover,:focus-visible), .pro-me>button:is(:hover,:focus-visible) {background:#f8dfa6}
.pro-faces>div {display:flex;gap:18px;flex-wrap:wrap}
.pro-face {background:none;border:0;border-radius:0;box-shadow:none;padding:0;color:#2a2619}
.pro-face :is(b,small) {color:#2a2619}
.pro-me {gap:20px 28px;margin:0 0 6px}
.pro-me section {background:none;border:0;padding:0}
.pro-me li {border-color:#1d2a3a33;color:#2a2619;font-size:16px}
.pro-me li small {font-size:14px}
.vr {border-color:#1d2a3a33;background:none}
.vr>b {font-size:13px;letter-spacing:0}
.vr>b.y {color:#1f6b3f}
.vr>b.nn {color:#8c2529}
.n {background:none;border:0;border-bottom:1px solid #1d2a3a26;border-radius:0;box-shadow:none;padding:8px 0}
.up {color:#1f6b3f}
.dn {color:#8c2529}
.profile-alignment {background:none;border:0;padding:0;box-shadow:none}
.profile-alignment .command-kicker {text-transform:none;letter-spacing:0;font-size:14px}
.profile-alignment-labels span {font-size:13px}
.tl, .tl>div {border-color:#1d2a3a40;font-size:15px}
input, select {background:#fffaf0;color:#1d2a3a;border:1px solid #a89a72}
""",DN)
c+=PROF+"""@media(max-height:780px){"""+R("""
@self {padding:20px 30px 26px}
.profile-portrait {width:124px;height:152px;padding:5px}
.profile-portrait>.pt {width:114px;height:142px}
.profile-identity h2 {font-size:30px}
>.profile-identity {padding-bottom:14px}
>section {padding:12px 0 13px}
""",DN)+"}\n"
# a short word from the game after a choice: a slip of paper at the top right
c+="""html body .toasts .toast:not(.toast-q):not(#_#_#_#_){background:#f0e6cf!important;color:#1d2a3a!important;border:0!important;border-radius:3px!important;box-shadow:0 14px 26px -8px #000d,0 2px 6px #0008!important;padding:12px 18px 12px 12px!important;font:400 16px/1.45 var(--serif)!important;max-width:460px!important}
html body .toasts .toast:not(.toast-q):not(#_#_#_#_) :is(span,b){color:#1d2a3a!important} html body .toasts .toast:not(.toast-q):not(#_#_#_#_) :is(img,svg){border-radius:0!important;border:3px solid #fffaf0!important}
html body .toasts .toast:not(.toast-who,.toast-q):not(#_#_#_#_){padding-left:18px!important}
"""
c+=R(""".chr-box h3.ch {display:none}
>.pro-me {order:4}
""",DN)
W='@media(min-width:1400px){'
# three bills beside each other: what it does, the count and the two buttons come first and stand on one line; the small print follows
c+='@media(min-width:1000px) and (min-height:781px){'+KP('Executive')+""" .xg-sheets:has(>li:nth-child(2))>li>.sgn{gap:12px!important;& :is(.sgn-l,.sgn-r){display:contents!important} & header{order:1;min-height:113px} & .sgn-p{order:2;min-height:56px;margin:0!important} & .sgn-v{order:3;margin:0!important} & .sgn-c{order:4;margin:0!important} & .sgn-c>button>span{min-height:80px} & .xg-ilv{order:5;margin:0!important} & .sgn-d{order:7;margin:0!important} & p.m{order:7;margin:0!important} & .sgn-u{order:6;margin:0!important;padding-top:10px!important;border-top:1px solid #1d2a3a33!important} & details{order:8} & .sgn-v>p{display:none!important}}}
"""
c+='@media(min-width:1000px) and (max-height:780px){'+KP('Office')+""" .sgn{& .sgn-v>p{display:none!important} & .sgn-c>button>span{font-size:14px!important;line-height:19px!important} & .sgn-l>header p{display:none!important}}
"""+KP('Office')+""" .sgn:not(.x){grid-template-columns:minmax(0,1fr) minmax(0,1.25fr)!important}
"""+KP('Stories')+""" .bst-story .bst-t>p{max-width:520px!important;margin:6px 0 0!important}
"""+KP('Executive')+""".bk-on[data-bkx~=chief]{& .xhero .ht p{max-width:none!important;font-size:15px!important;margin:2px 0 0!important} & .xm-chief{height:78px!important;min-height:0!important} & .xhero-face{width:62px!important;height:74px!important} & .xg-from{margin:8px 0 4px!important} & .xg-from h3{font-size:25px!important;line-height:30px!important;max-width:none!important} & .xg-sec{margin-top:0!important;padding-top:4px!important} & .xg-sh{margin:0 0 8px!important} & .xm-card .xm-top{grid-template-columns:62px minmax(0,1fr)!important;min-height:0!important} & .xm-card :is(.xm-face,.xm-face>.pt){width:62px!important;height:76px!important}}
"""+KP('Elections')+""" .camp-plan>button.s{"""+GOLD+"""}
"""+KP('Economy')+""" .cp-econ>header{& h2{max-width:560px!important;font-size:30px!important;line-height:34px!important} & p{max-width:520px!important}}
}
"""
# the race: words stand on a dark evening sky, never on the lit windows; the calendar has room for its names
c+=W+KP('Elections')+""".bk-on[data-bk=district][data-bk]{& .vs-mid{position:relative;isolation:isolate} & .vs-mid::before{content:"";position:absolute;inset:-36px -40px -14px;z-index:-1;background:radial-gradient(closest-side,#0b1522f5 0,#0b1522f0 62%,#0b152200 100%)} & .vs-note,& .vs-sure>summary{color:#f4e9d0!important;font-size:16px!important} & .vs-sure{margin-top:2px!important}
  & .rk-phase{position:relative;isolation:isolate;grid-template-columns:minmax(0,1fr) 380px!important;background:#0b1522!important;padding:0 18px!important;border-radius:3px!important} & .rk-track{width:380px!important} & .rk-track li{flex:1 1 0!important;padding-right:10px!important} & .rk-track li>b{font-size:13px!important} & .rk-bar-head h2{font-size:18px!important;line-height:24px!important}
  & .vs-name{font-size:21px!important;letter-spacing:-.01em} & .vs-kick{text-transform:none!important;letter-spacing:0!important;font-size:14.4px!important}
  & .camp-plan .cp-fig dt{display:none!important}}
}
"""
c+=W+KP('Economy')+""".bk-on .cp-econ>header{& p{max-width:640px!important} & .cp-econ-go{margin-top:14px!important} & h2{margin:6px 0 8px!important}}
"""+KP('Economy')+""".bk-on .cp-econ{padding-top:0!important;margin-top:-18px!important}
}
"""
# the record: its second sheet does not repeat the name
c+=KP('History')+""" .ch70-sheet{& >h3{display:none!important} & .vrtile-v{font-size:30px!important;line-height:36px!important}}
"""+KP('History')+""" .ch70-hist h3.ch79-readable{font:600 19px/1.3 var(--serif)!important;letter-spacing:0!important;text-transform:none!important}
"""
c+='@media(min-width:1000px) and (min-height:781px){'+KP('Energy')+""" .en-natl .jfed{justify-content:flex-start!important;gap:22px!important;& span{max-width:none!important;flex:0 1 auto!important} & .jgo{flex:none!important;width:auto!important;padding:10px 20px!important;min-width:0!important}}}
"""
# your own bill: its name, where it is on the road, and the next step as the sentence that leads; no boxes and no bars of color
c+=','.join(KP('Legislature')+' '+x for x in ['.lgx-own .bc'])+"""{padding:20px 26px 24px!important;& >.row>.pf>b{font:500 28px/1.2 var(--serif)!important} & .bc-new{background:none!important;color:#1f6b3f!important;padding:0!important;margin:0!important;border:0!important;font:600 16px/1.4 var(--sans)!important;box-shadow:none!important}
  & .stg{gap:0!important;margin:6px 0 2px!important;background:none!important;border:0!important} & .stg>span{position:relative;background:none!important;border:0!important;border-top:3px solid #c9b88c!important;color:#5a503a!important;padding:12px 0 0!important;height:auto!important;min-height:0!important;text-align:left!important;justify-content:flex-start!important;font:500 15px/20px var(--sans)!important} & .stg>span::before{content:"";position:absolute;left:0;top:-10px;width:16px;height:16px;border-radius:50%;background:#f0e6cf;border:3px solid #a8955f;box-sizing:border-box}
  & .stg>span.on{color:#1d2a3a!important;font-weight:700!important} & .stg>span.on::before{background:#b3541e!important;border-color:#b3541e!important} & .stg>span:is(.done,.ok,.past){border-top-color:#1d2a3a!important} & .stg>span:is(.done,.ok,.past)::before{background:#1d2a3a!important;border-color:#1d2a3a!important}
  & .path{background:none!important;border:0!important;padding:4px 0 0!important;& .pk{color:#7c2821!important;font:600 15px/20px var(--sans)!important} & .nx{font:500 21px/1.35 var(--serif)!important;color:#1d2a3a!important;text-wrap:pretty}}
  & .bc-fold{background:none!important;border:0!important;box-shadow:none!important;padding:0!important;min-height:0!important;color:#1d2a3a!important;text-decoration:underline!important;text-underline-offset:3px;font:600 15px/24px var(--sans)!important;justify-self:start!important}
  & .cmp-p .lnk{padding:0!important;margin:0!important;min-height:0!important;height:auto!important;font-size:17px!important;line-height:24px!important} & .cmp-p button.s,& .cmp-p .s{"""+INK+""";font:600 15px/20px var(--sans)!important;padding:9px 14px!important;min-height:0!important} & .cmp-p button.s:is(:hover,:focus-visible){background:#1d2a3a14!important}
  & .cmp-col{border-radius:0!important;background:none!important;border:0!important;box-shadow:none!important} & .cmp-col>.n{background:none!important;border:0!important}}
"""
c+=KP('Legislature')+' .lgx-own .lgx-btn.lgx-quiet{'+DARK+';font:600 15px/20px var(--sans)!important;padding:10px 16px!important;min-height:0!important}\n'
c+='@media(min-width:1000px) and (max-height:780px){'+KP('Legislature')+""" .lgx-own{padding-top:10px!important;& .lgx-sub{display:none!important} & .lgx-panel-head{padding-bottom:6px!important;align-items:center!important} & .bc{padding:12px 20px 16px!important;gap:10px!important;row-gap:10px!important} & .bc>.row>.pf>b{font-size:23px!important} & .nx{font-size:18px!important}}}
"""
c+='@media(min-width:1000px){'+KP('Draft')+""" .draft-columns:has(.cpd-next button) .df-next{display:none!important}}
"""+KP('Draft')+""" .draft-actions>button.an-done{"""+INK+""";transform:none!important;font:600 15px/20px var(--sans)!important;padding:11px 16px!important;outline:0!important} """+KP('Draft')+""" .draft-actions>button.an-done::before,"""+KP('Draft')+""" .draft-actions>button.an-done::after{content:none!important}
"""+KP('Draft')+""" :is(.draft-editor,.draft-analysis){scroll-margin-top:14px!important}
"""
# ROUND SIX. The big moments fill the window with their place; the person stands full height beside what happened
MMP='html body .mm[data-mood]:not(#_#_#_#_)'
c+=R("""
@self {position:fixed;background:#0d1a2a}
@self::before {content:"";position:fixed;inset:0;z-index:0;background:linear-gradient(180deg,#0a132059,#0a1320a6),url(../assets/scenes/wide-legislator.webp) 50% 30%/cover;opacity:1;display:block}
.mmc.mmc-cine {position:relative;z-index:1;max-width:1060px;min-height:470px;padding:0 0 0 372px;box-shadow:0 30px 60px #000a;display:flex;flex-direction:column;justify-content:center}
.mmh {position:static;padding:34px 44px 0 0}
.mmh::before {display:none}
.mmh-face {left:0;top:0;bottom:0;width:330px;height:auto;border:0;border-right:0;background:#d9ccae}
.mmh-face img {height:100%}
.mmh-face small {left:0;right:0;top:auto;bottom:0;padding:12px 16px 13px;background:#1f3a5f;color:#fbf3df;font-size:19px;text-align:left}
.mmh-t .kick {position:static;transform:none;display:block;background:none;padding:0;color:#7c2821;font-size:16px;margin:0 0 6px}
.mmh-t h2 {font-size:44px}
.mmb {padding:20px 44px 4px 0}
.mmt p, .mmt p b {font-size:17px}
.mmt-bar {height:14px;background:#a8433c}
.mmt-bar i {background:#2f7a53;border-right:3px solid #efe4cc}
.mmf {padding:14px 44px 32px 0}
.mmf button {background:#efcf8a;color:#1c1508;border-radius:3px;box-shadow:inset 0 0 0 1px #a8843f}
.mmf button:hover {background:#f8dfa6}
@media (max-height:760px){
.mmc.mmc-cine {max-width:900px;min-height:400px;padding-left:306px}
.mmh {padding:24px 32px 0 0}
.mmh-face {width:276px;top:0}
.mmh-t h2 {font-size:34px}
.mmb {padding:12px 32px 2px 0}
.mmf {padding:10px 32px 22px 0}
}
@media (max-width:820px){
.mmc.mmc-cine {padding-left:236px}
.mmh-face {width:212px}
.mmh-t h2 {font-size:30px}
}
""",MMP)
for k,(w,p) in dict(veto=('governor','50% 40%'),office=('hall','100% 20%'),lose=('street','50% 60%'),removed=('corridor','50% 50%'),plain=('address','50% 50%')).items():
    c+='html body .mm[data-mood="%s"]:not(#_#_#_#_)::before{background:linear-gradient(180deg,#0a132059,#0a1320a6),url(../assets/scenes/wide-%s.webp) %s/cover!important}\n'%(k,w,p)
c+='html body .mm:is([data-mood="lose"],[data-mood="removed"],[data-mood="veto"]):not(#_#_#_#_) .mmh-t .kick{background:none!important;color:#7c2821!important}\n'
# election night: what it means before the arithmetic of the polls; a person is pictured once; a decided race is called; letters in their party's color
c+=R("""
.nva-result {display:flex;flex-direction:column}
.nva-result>.nva-poll {order:5}
.nva-result>.nva-also {order:6}
.nva-result>.nva-poll::before {content:"The polls";display:block;font:600 20px/1.25 var(--serif);margin:0 0 3px}
.nva-pres .nva-final-ev .nva-face {display:none}
.nva-pres .nva-final-ev .nva-ev-side {grid-template-columns:minmax(0,1fr);padding:0 22px;min-height:112px}
.nva-pres .nva-final-ev :is(small,strong,.nva-ev-side span) {grid-column:1;padding-inline:0}
.nva-pres .nva-final-ev strong {font-size:54px}
.nva-state-list li {display:grid;grid-template-columns:minmax(0,1fr) 22px 116px;align-items:center;gap:8px}
.nva-state-list li b {text-align:center;color:#fff;background:#3a4657;border-radius:2px;line-height:20px;font-size:13px}
.nva-state-list li b[data-w="D"] {background:#2c568f}
.nva-state-list li b[data-w="R"] {background:#a23b34}
.nva-state-list li small {text-align:right}
.nva-map-card .usmap {filter:none}
""")
# the quarter report opens on the player's own street and capitol
c+=R("""
.qr>header::after {content:"";position:absolute;inset:0;z-index:0;background:linear-gradient(90deg,#16293f 0,#16293ff2 38%,#16293f73 66%,#16293f00 100%),url(../assets/scenes/wide-address.webp) 50% 38%/cover;pointer-events:none}
.qr>header>.qr-ht {position:relative;z-index:1}
.qr>header {background:#16293f;padding-block:34px 30px}
.qr>footer .qr-go {background:#efcf8a;border:0;color:#1c1508;border-radius:3px;box-shadow:inset 0 0 0 1px #a8843f}
.qr>footer .qr-go:hover {background:#f8dfa6}
.qr :is(.qr-ok,.qr-open,.qr-bill) {border-radius:3px}
@media (max-height:760px){
.qr>header {padding-block:16px 14px}
}
""",'html body .qr-back:not(#_#_#_#_)')
# the handbook: one place to begin, the other questions as a list beside it
c+=R("""
.gb {border-radius:0;background:#efe4cc}
.gbd {background:#efe4cc}
.gbd .glead {text-wrap:balance;margin-bottom:18px}
.gask {grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);grid-template-rows:repeat(7,auto);gap:0 30px;margin:0 0 30px}
.gask>.gaskb {display:grid;grid-template-columns:84px minmax(0,1fr);grid-template-rows:auto auto;column-gap:16px;align-content:center;background:none;border:0;border-top:1px solid #cdbd99;border-radius:0;box-shadow:none;padding:7px 0;min-height:0;height:auto;overflow:visible;grid-column:2}
.gask>.gaskb>img {grid-row:1/3;width:84px;height:46px;border-radius:0;object-fit:cover}
.gask>.gaskb>b {padding:0;align-self:end;font-size:16.5px;line-height:22px;color:#1d2a3a}
.gask>.gaskb>small {padding:0;align-self:start;color:#4a4330;font-size:14px;line-height:19px}
.gask>.gaskb:hover>b {text-decoration:underline;text-underline-offset:3px}
.gask>.gaskb:nth-child(2) {grid-column:1;grid-row:1/8;display:flex;flex-direction:column;border:0;padding:0;background:#fffaf0;box-shadow:0 10px 18px -8px #0007}
.gask>.gaskb:nth-child(2)>img {width:100%;flex:1 1 200px;min-height:0;height:200px}
.gask>.gaskb:nth-child(2)>b {align-self:flex-start;padding:16px 20px 2px;font-size:25px;line-height:30px}
.gask>.gaskb:nth-child(2)>small {align-self:flex-start;padding:0 20px 18px;font-size:16px}
.g-found {background:#fffaf0;border:0;border-radius:0;padding:18px 24px 20px;box-shadow:0 8px 16px -8px #0006}
.g-found small {color:#7c2821;font:600 15px/1.3 var(--sans);letter-spacing:0;text-transform:none}
.g-found .gi-snip {font:500 22px/1.4 var(--serif);color:#1d2a3a}
.ghome {top:12px;right:62px;height:34px;min-height:0;padding-block:0;border-radius:3px}
.x {border-radius:3px}
.gi, .gi.on {border-radius:0}
@media (max-height:760px){
.gph, .gph>img, .gph>div {height:84px;min-height:0}
.gph h2 {font-size:25px}
.gcd>summary {min-height:0;height:36px;padding-block:0}
.gask>.gaskb {padding:4px 0}
.gask>.gaskb>img {height:38px;width:70px}
.gask>.gaskb:nth-child(2)>img {height:130px;flex-basis:130px}
}
""",'html body .drawer.gdw:not(#_#_#_#_#_#_)')
c+='@media (max-height:760px){'+R("""
.gask>.gaskb:nth-child(2) {align-self:start}
.gask>.gaskb:nth-child(2)>img {height:150px;flex:0 0 150px}
.gask>.gaskb:nth-child(2)>b {font-size:21px;line-height:26px;padding:12px 16px 2px}
.gask>.gaskb:nth-child(2)>small {padding:0 16px 14px;font-size:15px}
""",'html body .drawer.gdw:not(#_#_#_#_#_#_)')+'}\n'
c+='html body .mm[data-mood="law"]:not(#_#_#_#_)::before{background:linear-gradient(180deg,#0a132059,#0a1320a6),url(../assets/scenes/wide-legislator.webp) 92% 30%/cover!important}\n'
# ROUND SEVEN. Nation: a label sits beside its list
c+=R("""
.nation-atlas h3>label {transform:translateY(-13px)}
.nation-atlas label.c103-state-pick {transform:translateY(-25px)}
.nation-atlas .c103-state-pick select {transform:none}
@media (max-width:1240px){
.nation-atlas svg text.sl {font-size:19px}
.nation-atlas .nation-map-caption {font-size:13.5px;line-height:18px}
}
""",KP('State'))
# Laws: one filter is no choice; the newest law stands above the book, so the book lists the others until something is searched
c+=R("""
.ch67-chips:not(:has(.ch67-fc:nth-child(2))) {display:none}
.ch67-restk {display:none}
""",KP('Laws'))
# Justice: what the tally counts is not counted again in the file, unless it has a change to tell; the beds are drawn instead
c+=R("""
.cpj-row>.bk-told:nth-child(9):not(.bk-trend) {display:none}
.cpj-row>.cpj-s:nth-child(7):has(~.bk-told:nth-child(9):not(.bk-trend)) {grid-area:1/2/4/4;position:relative}
.bk-beds {display:none}
@media (min-width:1000px){
.cpj-row>.cpj-s:has(~.bk-told:nth-child(9):not(.bk-trend)) .bk-beds {display:block;position:absolute;right:26px;top:50%;transform:translateY(-50%);width:46%;height:auto}
.cpj-row>.cpj-s:has(~.bk-told:nth-child(9):not(.bk-trend)) .bk-beds svg {display:block;width:100%;height:auto;max-height:150px}
}
""",KP('Justice'))
# Stories: the odds and their meter on one line
c+=R("""
.dec .chx .chx-aim {display:flex;flex-direction:row;align-items:center;justify-content:flex-start;gap:12px;flex-wrap:nowrap}
.dec .chx .chx-aim>span:first-child {flex:0 1 auto}
.dec .chx .chx-aim>.chx-mt {flex:none;margin:0}
""",KP('Stories'))
# The bar that stops an advance: what waits, then what each one comes to, a line apiece
c+=R("""
@self:has(.adv-ask) {background:#f0e6cf url("../assets/scenes/wide-paper.webp") 0 0/900px auto;border-top:3px solid #a8843f;padding:16px 24px;align-items:flex-start}
.adv-ask {align-items:flex-start;gap:22px}
.adv-faces>* {width:60px;height:72px;border:3px solid #fffaf0;box-shadow:0 3px 8px #0006;border-radius:0}
.adv-t b {font:600 23px/28px var(--serif);color:#1d2a3a}
.adv-t>p {color:#3d3a30;font-size:15px;line-height:21px;text-wrap:pretty}
.adv-t>p.adv {color:#7c2821}
.adv-ls {display:block;margin:8px 0 0;color:#1d2a3a;font:500 15px/21px var(--sans);white-space:normal;max-width:none;width:auto;overflow:visible}
.adv-ls>span {font-weight:600;color:#7c2821}
.adv-ls ul {list-style:disc;margin:2px 0 0;padding:0 0 0 19px}
.adv-ls li {margin:0;padding:0;text-wrap:pretty}
.adv-go {align-self:center;flex-direction:column;gap:8px}
.adv-go button {min-width:172px;height:40px;min-height:0}
.adv-go button.big {%s}
.adv-go button.s {%s}
"""%(GOLD.replace('!important',''),INK.replace('!important','')),'html body #bar#bar:not(#_#_#_#_)')
# Office: the same gold main button and ink outlines as every other page (a vote keeps its own two colors)
c+=R("""
.dk-read button[onclick^="inboxAct"]:not(.s):not(.lnk):not([onclick*="vote"]):not([onclick*="'yea'"]) {%s}
.dk-read button[onclick^="inboxAct"]:not(.s):not(.lnk):not([onclick*="vote"]):not([onclick*="'yea'"]):hover {background:#f8dfa6}
.dk-read button[onclick^="inboxAct"].s:not([onclick*="'nay'"]):not([onclick*="vote"]) {%s}
.dk-read button[onclick^="inboxAct"].s:not([onclick*="'nay'"]):not([onclick*="vote"]):hover {background:#1d2a3a14}
"""%(GOLD.replace('!important',''),INK.replace('!important','')),KP('Office'))
c+=R("""
.dk-read button[onclick^="inboxAct"][onclick$=",'y')"]:not(#_#_) {background:#1f6b3f;color:#fffaf0;box-shadow:none}
.dk-read button[onclick^="inboxAct"][onclick$=",'n')"]:not(#_#_) {background:#8f2a26;color:#fffaf0;box-shadow:none}
.dk-read button[onclick^="inboxAct"][onclick$=",'y')"]:not(#_#_):hover {background:#287d4b}
.dk-read button[onclick^="inboxAct"][onclick$=",'n')"]:not(#_#_):hover {background:#a5342f}
""",KP('Office'))
# ROUND EIGHT. Every page: figures at the top stand clear of their box; the page behind an open file or the handbook steps back
c+=R("""
@self {height:46px;padding-top:6px}
.dossier-label {transform:translateY(0)}
.dossier-value {transform:translateY(-3px)}
""",'html body .shell header.top.dossier-ribbon:is(header,#_#_#_#_#_) .dossier-resources .dossier-metric')
c+='html body .shell header.top.dossier-ribbon:is(header,#_#_#_#_#_) .dossier-resources{height:46px!important;align-self:center!important}\n'
c+='html body .drawer:is([aria-label="Profile"],.gdw):not(.r80-doss *):not(#_#_#_#_#_#_){box-shadow:0 0 0 200vmax #0a1320b8,-24px 0 60px #000b!important}\n'
# Drafting: the ready-made bills (the vote and the button each have a line)
c+=R("""
.dfstart {background:none;border:0;box-shadow:none;padding:4px 0 0}
.dfstart>h3 {font:600 20px/26px var(--serif);color:#efcf8a;letter-spacing:0;text-transform:none;margin:0 0 2px;text-shadow:0 1px 6px #000c}
.dfstart>h3 svg {display:none}
.dfstart>p {color:#f3ead6;text-shadow:0 1px 6px #000c;max-width:1000px}
.dfstart-card {%s;grid-template-rows:auto 1fr auto auto;align-content:stretch;padding:14px 16px 16px}
.dfstart-card .dfs-chip {background:none;border:0;padding:0;color:#1f6b3f;font:600 13px/18px var(--sans)}
.dfstart-card .dfs-chip svg {display:none}
.dfstart-card .dfs-top {min-height:18px;order:-1}
.dfstart-card:not(:has(>.dfs-top))::before {content:"";display:block;height:18px;order:-1}
.dfstart-card>b {font:600 18px/23px var(--serif)}
.dfstart-card>.dfs-vote {grid-column:1/-1;width:100%%;max-width:none}
.dfstart-card>button {grid-column:1/-1;justify-self:start;width:auto;padding:0 20px;height:36px;margin-top:4px;%s}
.dfstart-card>button:hover {background:#f8dfa6}
@media (max-height:760px){
.dfstart>h3 {font-size:17px;line-height:21px}
.dfstart>p {font-size:14px;line-height:19px;margin-bottom:8px}
.dfstart-card {padding:9px 14px 11px}
.dfstart-card>b {font-size:16px;line-height:20px}
.dfstart-card>button {height:32px;margin-top:2px}
}
"""%(PAPER.replace('!important',''),GOLD.replace('!important','')),KP('Draft'))
# Executive: one bill is words beside its decision; its picture is a picture, not a wall
c+=R("""
.xg-sheets:not(:has(>li:nth-child(2)))>li>.bst-p {flex:0 0 300px;width:300px;max-width:300px}
.xg-sheets:not(:has(>li:nth-child(2)))>li>.bst-p .bst-pic {height:auto;aspect-ratio:300/330;min-height:0;flex:none}
.xg-sheets:not(:has(>li:nth-child(2)))>li>.bst-p {align-self:flex-start;height:auto}
@media (min-width:1000px){
.xg-sheets:not(:has(>li:nth-child(2)))>li>.sgn {flex-direction:row;gap:36px;padding:26px 30px}
.xg-sheets:not(:has(>li:nth-child(2)))>li>.sgn>.sgn-l {flex:1 1 50%;width:auto;min-width:0}
.xg-sheets:not(:has(>li:nth-child(2)))>li>.sgn>.sgn-r {flex:1 1 50%;width:auto;min-width:0;justify-content:flex-start}
.xg-sheets:not(:has(>li:nth-child(2)))>li>.sgn .sgn-v {margin-top:0}
}
@media (min-width:1000px) and (max-height:780px){
.xg-sheets>li>.sgn {flex-direction:row;gap:28px;padding:16px 20px}
.xg-sheets>li>.sgn>.sgn-l {flex:1 1 46%;width:auto;min-width:0}
.xg-sheets>li>.sgn>.sgn-r {flex:1 1 54%;width:auto;min-width:0;justify-content:flex-start}
.xg-sheets>li>.sgn .sgn-v {margin-top:0}
.xg-sheets>li>.sgn .sgn-v>p {display:none}
}
.xm-cab>.bk-low {order:-1}
""",KP('Executive',60))
# Elections, small window: portraits fill their cards
c+=R("""
.vs-c>.vs-face {align-self:stretch;height:auto}
.vs-c>.vs-face img {height:100%;object-fit:cover;object-position:50% 12%}
.career-tasks.bk-led>.camp-plan:not(.bk-best)>button.s {background:#0000;color:#1d2a3a;box-shadow:inset 0 0 0 1.5px #4a5564}
.career-tasks>.bk-best {box-shadow:0 0 0 3px #efcf8a,0 16px 28px -10px #000c}
.career-tasks>.bk-best>div:first-child>b::after {content:"Most votes";float:right;font:600 13px/18px var(--sans);color:#1f6b3f;background:#dcebdc;border-radius:2px;padding:1px 7px}
""",KP('Elections'))
# The bar that stops an advance, small window: the consequences are enough
c+='@media (max-height:760px){html body #bar#bar:not(#_#_#_#_#_) .adv-faces{display:none!important}html body #bar#bar:not(#_#_#_#_#_) .adv-t>p:not(.adv){font-size:14px!important;line-height:19px!important;margin:0!important}html body #bar#bar:not(#_#_#_#_#_):has(.adv-ask){padding-block:10px!important}html body #bar#bar:not(#_#_#_#_#_) .adv-t b{font-size:19px!important;line-height:24px!important}html body #bar#bar:not(#_#_#_#_#_) .adv-ls{margin-top:2px!important;font-size:14px!important;line-height:19px!important}}\n'
# Election night: a result is solid from its first frame
c+='@keyframes nva-set{from{transform:translateY(14px)}}\nhtml body .night.nv-a.nv-a:not(.nv-told):not(.nv-up):not(#_#_#_#_) .nva-result{animation:nva-set .3s ease-out!important;opacity:1!important}\n'
# Economy: the one step stands under the sentence it answers
c+=R("""
.dfstart {background:#1b120be0;padding:14px 18px 18px;border-radius:3px}
.dfstart>h3,.dfstart>p {text-shadow:none}
.dfstart>h3 {border:0;padding:0}
@media (max-height:760px){
.dfstart {padding:9px 14px 12px}
}
""",KP('Draft'))
c+=R("""
.xm-cab>.bk-low .xm-perf em {display:none}
.xm-cab>.bk-low {position:relative}
""",KP('Executive',60))
c+=KP('Elections')+' .career-tasks>.bk-best{order:-1!important}\n'
# Economy: the step stands right beside the sentence it answers; both sheets end level; the street ends cleanly
c+=R("""
.cp-econ>header>.cp-verdict-sub {flex:0 1 auto;max-width:600px;width:auto;padding-right:0}
.cp-econ>header>.cp-econ-go {margin-left:26px;margin-top:0;align-self:center}
.cp-econ-main {padding-bottom:0}
.cp-econ-main>.cp-econ-chart {flex:1 1 auto;margin-bottom:0}
.bk-pic::after {background:linear-gradient(90deg,#0a1220f2 0,#0a1220e0 40%,#0a122070 56%,#0a122000 70%),linear-gradient(180deg,#0c142000 330px,#0c1420 460px)}
@media (max-height:760px){
.cp-econ>header>.cp-kick {display:none}
.cp-econ>header>h2 {max-width:none;white-space:normal}
.cp-econ>header>.cp-verdict-sub {max-width:430px}
.bk-pic::after {background:linear-gradient(90deg,#0a1220f2 0,#0a1220e8 50%,#0a122080 64%,#0a122000 78%),linear-gradient(180deg,#0c142000 240px,#0c1420 340px)}
}
""",KP('Economy'))
# Chamber, small window: every word of the head on one dark ground, and the whole half circle in view
c+='@media (max-height:760px){'+R("""
.cir-mast p {justify-self:start;width:max-content;max-width:100%;background:#0d1a2af2;padding:1px 10px 2px 0;border-radius:0 3px 3px 0}
.lgx-swing {display:none}
.hemi {max-height:238px;width:100%}
""",KP('Legislature',60))+'}\n'
# Your own bill: what is next, its date and its figures in one column
c+=KP('Legislature')+""" .lgx-mine-x{}\n"""
c+=R("""
.stg {display:grid;grid-auto-flow:column;grid-auto-columns:1fr}
.stg>span {width:auto;max-width:none;flex:none}
""",KP('Legislature',60))
# Courts, small window: a face, a name, a leaning; the rest opens
c+='@media (max-height:760px){'+R("""
.jus .judicial-profile-meta>small.m {display:none}
.jus h4 {min-height:0}
.jus .jus-mark {min-height:57px}
.jus {min-height:0;height:auto}
""",KP('Courts',60))+'}\n'
# Energy across the nation, small window: the map and its key in one view
c+='@media (max-height:760px){'+R("""
.c107-map {display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;padding:12px 18px;gap:4px 16px}
.c107-map>h3 {margin:0;font-size:20px}
.c107-map>label.c107-select {margin:0}
.c107-map>:not(h3):not(label) {grid-column:1/-1}
.c107-map svg.usmap, .c107-map .usmap {max-height:250px;width:100%}
.c107-metrics>button:not(.on) {background:#0a1220d9;box-shadow:none}
""",KP('Energy',60))+'}\n'
# Justice across the states, small window: the note is one line, the map gives its room to the key
c+='@media (max-height:760px){'+R("""
.jfed {padding:8px 20px;gap:12px}
.jfed>span {font-size:14px;line-height:19px}
.jfed>button {height:32px;min-height:0;font-size:14px;padding:0 12px}
.j109-mapside .usmap text {display:none}
.j109-mapside .usmap {max-height:215px}
.j109-heading select {max-width:150px}
""",KP('Justice',60))+'}\n'
# A person's file: air round each heading, each heading once
c+=R("""
>.pro-me {padding-top:18px;padding-bottom:18px;gap:18px 28px}
.pro-style>.command-kicker:has(+*>:is(h3,h4,b):first-child) {display:none}
.pro-style>.command-kicker+* h3.ch {margin-top:0}
""",DN)
c+=R("""
.lgx-own .bc {display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:28px;justify-items:start}
.lgx-own .bc>* {order:5;grid-column:1/-1}
.lgx-own .bc>.row:first-child {order:0}
.lgx-own .bc>.bc-new {order:1}
.lgx-own .bc>.stg {order:2;width:100%}
.lgx-own .bc>.bc-what {order:3;margin:0}
.lgx-own .bc>.path {order:4;max-width:900px;grid-column:1;padding-top:0;margin-top:0}
.lgx-own .bc>.st {order:4;margin:4px 0 0;align-self:start;grid-column:2;max-width:330px}
.lgx-own .bc>.bc-fold {order:9;align-self:flex-start}
.lgx-own .bc>.cmp {width:100%;justify-self:stretch}
""",KP('Legislature',60))
c+='@media (max-height:760px){'+R("""
.lgx-own .bc>.stg {margin:0}
""",KP('Legislature',60))+R("""
.ch76-lead>h3 {max-width:none;font-size:27px;line-height:34px;white-space:normal;text-wrap:balance}
.ch76-lead>p {margin:2px 0 4px;font-size:16px}
.ch76-lead {padding:0;margin:0;min-height:0;display:block}
.c107-metrics {margin:0 0 8px}
.c107-map>label.c107-select {display:flex;flex-direction:row;align-items:center;gap:10px;white-space:nowrap}
.c107-map svg.usmap, .c107-map .usmap {max-height:225px}
""",KP('Energy',60).replace('.bk-on','.bk-on'))+'}\n'
c+=R("""
.pro-style>.command-kicker:has(+.chr-box>.command-kicker) {display:none}
""",DN)
# Nation: the two lists lie on the map sheet, not over its edge
c+=R("""
.nation-atlas h3>label, .nation-atlas label.c103-state-pick, .nation-atlas h3 select, .nation-atlas .c103-state-pick select {transform:none}
.nation-atlas h3 {padding-top:0}
.nation-atlas label.c103-state-pick:not(#_) {transform:translateY(-12px)}
.nation-atlas :is(h3 select,.c103-state-pick select) {border-radius:3px;box-shadow:inset 0 0 0 1.5px #4a5564;background-color:#fffaf0}
""",KP('State',60))
# Energy, small window: the headline on dark ground
c+='@media (max-height:760px){'+KP('Energy',60)+' .bk-pic::after{background:linear-gradient(90deg,#0a1220f2 0,#0a1220e0 62%,#0a122090 74%,#0a122000 90%),linear-gradient(180deg,#0c142000 220px,#0c1420 340px)!important}}\n'
# ROUND NINE. One sans-serif face in every window, notice, drawer and bar
c+='html body :is(.drawer,#bar,.night,.mm,.qr-back,#toast,.toast){--serif:"Republic Serif",Georgia,serif;--sans:"Republic Sans","Segoe UI",Arial,sans-serif;font-family:"Republic Sans","Segoe UI",Arial,sans-serif}\n'
c+='html body :is(.drawer,#bar,.night,.mm,.qr-back):not(#_#_#_#_#_) :is(button,input,select){font-family:"Republic Sans","Segoe UI",Arial,sans-serif!important}\n'
# The top bar: a figure stands clear of its label
c+='html body .shell header.top.dossier-ribbon:is(header,#_#_#_#_#_#_) .dossier-resources .dossier-metric{& .dossier-label{transform:translateY(-3px)!important} & .dossier-value{transform:translateY(-2px)!important}}\n'
# Elections: the quieter choices are light lines on the navy foot, dark lines on paper; the tag lies on the picture
c+='@media (min-width:1240px){'+R("""
.career-tasks.bk-led>.camp-plan:not(.bk-best)>button.s {background:#0000;color:#fbf3df;box-shadow:inset 0 0 0 1.5px #b9c4d2}
.career-tasks.bk-led>.camp-plan:not(.bk-best)>button.s:hover {background:#ffffff1f}
""",KP('Elections',60))+'}\n'+R("""
.career-tasks>.bk-best {position:relative}
.career-tasks>.bk-best>div:first-child>b::after {content:none}
.career-tasks>.bk-best::before {content:"Most votes";position:absolute;z-index:3;left:-3px;top:-13px;font:600 14px/22px var(--sans);color:#1c1508;background:#efcf8a;padding:0 10px;border-radius:2px}
""",KP('Elections',60))
# History: each figure once; the steps behind are solid, the steps ahead open
# One map, drawn clean: no doubled coast
c+=KP('Energy',60)+' .usmap,'+KP('Justice',60)+' .usmap{filter:none!important}\n'
for s_ in ('Energy','Justice'):
    c+=KP(s_,60)+""" :is(.c107-select,.j109-heading) select{appearance:none!important;padding-right:34px!important;border-radius:3px!important;border:0!important;box-shadow:inset 0 0 0 1.5px #4a5564!important;background:#fffaf0 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'%3E%3Cpath d='M0 0h12L6 8z' fill='%231d2a3a'/%3E%3C/svg%3E") calc(100% - 12px) 50%/12px 8px no-repeat!important}\n"""
# Drafting, small window: the sheet is wide enough to write on
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.draft-columns {grid-template-columns:minmax(0,1fr) 300px}
.draft-actions>select {min-width:150px}
""",KP('Draft',60))+'}\n'
# A defeat is not a victory: the color has gone out of the portrait, and the street is empty
c+=R("""
.mmt h2, .mmh-t h2 {text-wrap:wrap;font-size:40px}
@media (max-height:760px){
.mmh-t h2 {font-size:32px}
}
""",MMP)
c+='html body .mm:is([data-mood="lose"],[data-mood="removed"]):not(#_#_#_#_#_){& .mmh-face img{filter:grayscale(.75) brightness(.82) contrast(1.05)!important} & .mmh-face small{background:#3a4048!important} & .mmc.mmc-cine{background-color:#ddd8cb!important;background-blend-mode:luminosity} & .mmh::after{content:none!important}}\n'
# The bar that stops an advance holds the page still behind it
c+='html body #bar#bar:not(#_#_#_#_#_):has(.adv-ask){box-shadow:0 0 0 200vmax #0a1320a8!important;position:relative;z-index:70}\n'
c+=R("""
.career-tasks>.bk-best::before {left:0;top:0}
""",KP('Elections',60))
c+='@media (max-height:760px){'+R("""
.career-tasks>.bk-best::before {left:auto;right:0;top:0;font-size:13px;line-height:20px;padding:0 8px}
""",KP('Elections',60))+'}\n'
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.bk-desk-help .dfh {gap:6px 0}
.bk-desk-help .dfh>div {grid-template-columns:minmax(0,1fr);display:block}
.bk-desk-help .dfh>div :is(dt,dd) {font-size:15px;line-height:23px;margin:0}
.bk-desk-help .c h3 {font-size:20px;line-height:25px;margin:0 0 4px}
""",KP('Draft',60))+R("""
.cpf-road li.done::after {background:#1d2a3a;border-color:#1d2a3a;box-shadow:none}
.cpf-road li.now::after {background:#c8541f;border-color:#c8541f;box-shadow:0 0 0 5px #c8541f33}
.cpf-road li:not(.done):not(.now)::after {background:#f6ecd4;border:3px solid #76808c;box-shadow:none}
#cp-first-t {font-size:25px;line-height:31px;text-wrap:balance}
""",KP('History',60))+R("""
.ch76-act {display:flex;flex-direction:row;gap:10px}
.ch76-act>button.s {width:auto;flex:0 0 auto;padding:0 20px;min-height:38px;height:38px;font-size:15px}
.ch76-lead:not(.en-natl) {margin-bottom:0}
.c107-layout {grid-template-columns:minmax(0,1fr) minmax(0,1.02fr);gap:14px;align-items:start}
.c107-map>h3 {font-size:17px}
.c107-map .usmap {max-height:200px}
.c107-select {flex-direction:row;align-items:center;gap:8px}
.c107-map,.c107-record {padding:12px 14px;margin:0}
.c107-table :is(td,th) {padding:5px 8px;font-size:14px}
""",KP('Energy',60))+'}\n'
# The weakest department: who runs it, how it does, all in one line of reading
c+='@media (min-width:1240px){'+R("""
.xg-from {margin-top:10px}
""",KP('Executive',60))+'}\n'
c+=KP('Justice',60)+' .jfed{display:grid!important;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:2px 12px!important;& .jfed-h{grid-column:1;grid-row:1;font:500 25px/31px var(--serif)!important;color:#1d2a3a!important} & >span:not(.jfed-h){grid-column:1;grid-row:2} & >button{grid-row:1/3}}\n'
# Every map is flat ink: no raised edge, no doubled coast
c+='html body .usmap .atlas-states:not(#_#_#_#_){filter:none!important}\n'
c+=R("""
.nva-final-map {display:none}
.nva-live.called {background:#efcf8a;color:#1c1508}
.nva-live.called i {display:none}
@media (min-width:900px){
.nva-pres .nva-result-head:has(.nva-final-map) {grid-template-columns:auto minmax(0,1fr) minmax(0,360px)}
.nva-result-head>.nva-final-map {display:block;grid-column:3;grid-row:1;padding:16px 22px 16px 0}
.nva-final-map .usmap {width:100%;height:auto;max-height:240px;display:block;background:none;border:0;box-shadow:none}
.nva-final-map .usmap rect {display:none}
.nva-final-map .usmap path {stroke:#f3e8cf;stroke-width:1.6}
.nva-pres .nva-result-head h3 {font-size:clamp(34px,3.6vw,58px);text-wrap:balance}
}
@media (min-width:900px) and (max-height:760px){
.nva-pres .nva-result-head:has(.nva-final-map) {grid-template-columns:auto minmax(0,1fr) minmax(0,270px)}
.nva-pres .nva-result-head h3 {font-size:40px}
}
""",'html body .night.nv-a.nv-a:not(#_#_#_#_#_)')
for k,(w,p) in dict(law=('law','50% 40%'),veto=('corridor','0% 40%')).items():
    c+='html body .mm[data-mood="%s"]:not(#_#_#_#_#_)::before{background:linear-gradient(180deg,#0a132059,#0a1320a6),url(../assets/scenes/wide-%s.webp) %s/cover!important}\n'%(k,w,p)
# What it is about stands on the paper: a gold seal on a law, a star on a new office, a red stamp on a veto
c+=R("""
.mmh>.mmh-seal {display:grid;place-items:center;position:absolute;right:36px;top:34px;left:auto;bottom:auto;width:84px;height:84px;margin:0;border-radius:50%;background:radial-gradient(circle,#e8c06a 0 56%,#b88a33 57% 61%,#e8c06a 62%);color:#6b4710;border:0;box-shadow:none;font:600 42px/1 var(--serif);transform:none;z-index:2;animation:none;opacity:1;text-shadow:none;letter-spacing:0}
.mmh>.mmh-seal::before {content:"";position:absolute;z-index:-1;left:18px;top:62px;width:48px;height:52px;background:#a23b34;clip-path:polygon(0 0,44% 0,44% 100%,22% 80%,0 100%,0 0,56% 0,100% 0,100% 100%,78% 80%,56% 100%,56% 0);transform:none}
.mmh>.mmh-seal::after {content:none}
.mmh:has(>.mmh-seal) .mmh-t {padding-right:104px}
@self[data-mood="veto"] .mmh>.mmh-seal {width:auto;height:auto;border-radius:4px;background:none;border:4px solid #a23b34;color:#a23b34;font:700 30px/1 "Republic Sans",sans-serif;padding:8px 12px;transform:rotate(-7deg);top:40px}
@self[data-mood="veto"] .mmh>.mmh-seal::before {content:none}
.mmh-t h2 {text-wrap:balance}
@media (max-height:760px){
.mmh>.mmh-seal {right:26px;top:24px;width:70px;height:70px;font-size:34px}
.mmh>.mmh-seal::before {left:13px;top:52px;width:44px;height:42px}
}
""",MMP+':not(#_)')

c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.c107-map>h3 {flex-direction:row;align-items:center;justify-content:space-between;white-space:nowrap}
.c107-table th {letter-spacing:0}
""",KP('Energy',60))+R("""
.cp-first .cpf-road li:last-child::before {display:none}
""",KP('History',60))+'}\n'
# Your own bill: the choice the next step asks for stands right under it; the count has its line at half
c+=R("""
.lgx-own .cmp-top:has(.wit-pick) {display:flex;flex-direction:column;gap:12px}
.lgx-own .cmp-top>.wit-pick {order:-1;margin:0;padding:0;border:0;display:flex;flex-wrap:wrap;gap:8px 12px;align-items:stretch}
.lgx-own .wit-pick>:is(b,small,p) {flex:1 0 100%;margin:0}
.lgx-own .wit-pick>b {font:600 18px/24px var(--serif)}
.lgx-own .wit-pick>label.wt {margin:0;width:auto;background:#fff;padding:12px 14px;cursor:pointer}
.lgx-own .wit-pick>label.wt:has(input:checked) {box-shadow:inset 0 0 0 2px #1f6b3f;background:#f2f7ec}
.lgx-own .wit-pick>label.wt {flex:1 1 calc(50% - 12px);min-width:0;box-sizing:border-box}
@media (min-width:1400px){
.lgx-own .wit-pick>label.wt {flex-basis:calc(33.333% - 12px)}
}
.lgx-own .wit-pick>label.wt small {font-size:14px;line-height:19px}
.lgx-own .cmp-count>.whip {position:relative;height:16px;overflow:visible}
.lgx-own .cmp-count>.whip::after {content:"";position:absolute;left:calc(50% - 1px);top:-5px;bottom:-5px;width:2px;background:#1d2a3a}
.lgx-own .cmp {border-top:0;padding-top:0}
@media (min-width:1000px) and (max-height:760px){
.lgx-own .path {padding:4px 0}
.lgx-own .path .nx {font-size:18px;line-height:24px}
.lgx-own .wit-pick>small {font-size:14px;line-height:19px}
.lgx-own .bc>.st {margin:0}
.lgx-own .bc {gap:8px}
}
""",KP('Legislature',60))
c+=R("""
.lgx-own .stg>span:last-child {border-top-color:#0000}
.lgx-own .cmp-top:has(.wit-pick) {grid-column:1/-1;width:100%}
@media (max-height:760px){
}
""",KP('Legislature',61))
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.draft-columns:has(.draft-analysis:not(.bk-desk-help)) {grid-template-columns:minmax(0,1fr) 400px}
.draft-analysis {scroll-margin-top:16px}
""",KP('Draft',61))+'}\n'
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.lgx-own {position:relative}
.lgx-own .wit-pick>label.wt {padding:9px 12px}
""",KP('Legislature',61))+R("""
.draft-columns:has(.draft-analysis:not(.bk-desk-help)) .draft-actions>select {min-width:116px;max-width:130px}
.draft-columns:has(.draft-analysis:not(.bk-desk-help)) .bill-mast i {display:none}
""",KP('Draft',62))+'}\n'

c+=R("""
.xg-sheets {align-items:stretch}
.xg-sheets>li>article {height:100%;box-sizing:border-box}
""",KP('Executive',61))
c+=R("""
@self {padding-top:56px}
blockquote {color:#2a2619;background:none}
blockquote * {color:#2a2619}
""",DN+':not(#_)')
c+=KP('Elections',60)+'.bk-on>.bk>i{min-height:214px!important}\n'
c+='@media (min-height:781px){'+R("""
.dfstart {padding:9px 18px 12px;margin-bottom:8px}
.dfstart-card {padding:10px 16px 12px}
.dfstart-card>button {margin-top:0;height:34px}
""",KP('Draft',61))+'}\n'
c+='@media (min-height:781px){'+R("""
.dfstart {margin-bottom:0;padding-bottom:10px}
.dfstart>p {line-height:20px;margin-bottom:6px}
""",KP('Draft',62))+'}\n'
c+='@media (min-width:1000px) and (min-height:761px){'+R("""
.cpj-row>.bk-told:nth-child(9):not(.bk-trend) {display:grid;grid-column:1;grid-row:5;grid-template-columns:132px 92px minmax(0,1fr);align-content:center;align-items:center;gap:0 14px;margin:0 34px 0 0;padding:4px 0;border:0;border-top:1px solid #8a7b5c66;position:relative}
.cpj-row>.bk-told:nth-child(9):not(.bk-trend)>small {grid-area:1/1/3/2;font-size:16px;line-height:20px;align-self:center}
.cpj-row>.bk-told:nth-child(9):not(.bk-trend)>b {grid-area:1/2/3/3;font-size:29px;line-height:30px;text-align:right}
.cpj-row>.bk-told:nth-child(9):not(.bk-trend)>span {grid-area:1/3;font-size:15px;line-height:20px}
.cpj-row>.bk-told:nth-child(9):not(.bk-trend)>em {grid-area:2/3;font-size:15px;line-height:20px;margin:0;padding:0;position:static;border:0;transform:none}
.cpj-row>.cpj-s:nth-child(7):has(~.bk-told:nth-child(9):not(.bk-trend)) {grid-area:1/2/6/4}
.cpj-row:has(>.bk-told:nth-child(9):not(.bk-trend))>.bk-under {grid-row:1/6}
.cpj-row:has(>.bk-told:nth-child(9):not(.bk-trend))>.bk-over {grid-row:1/6}
""",KP('Justice',60))+'}\n'
c+='@media (max-height:760px){'+R("""
.judicial-bench .jus>.pf {height:auto;aspect-ratio:1/1;flex:0 0 auto;max-height:none}
""",KP('Courts',60))+'}\n'
c+=R("""
.lgx-own .bc>.bc-new {align-self:stretch;width:100%;max-width:none;box-sizing:border-box}
""",KP('Legislature',60))
c+=R("""
.it button.pp-out {background:#fffaf0;color:#1d2a3a;border:0;box-shadow:inset 0 0 0 1.5px #1d2a3a;-webkit-text-fill-color:currentColor}
""",KP('Office',61))
c+='@media (max-height:760px){'+R("""
.judicial-bench .jus>.pf>:is(img,.pt,.pf) {height:100%;width:100%;border:0;max-height:none;flex:none;object-fit:cover;object-position:50% 0}
""",KP('Courts',60))+'}\n'
c+='@media (min-width:1600px) and (min-height:781px){'+R("""
.cpj-row:has(>.bk-told:nth-child(9):not(.bk-trend))>:is(.cpj-s:nth-child(-n+5),.bk-prop,.bk-told) {padding-block:3px;min-height:0}
.cpj-row:has(>.bk-told:nth-child(9):not(.bk-trend))>:is(.cpj-s:nth-child(-n+5),.bk-prop,.bk-told)>:is(span,em) {line-height:18px;font-size:14.5px}
.cpj-row.bk-file:has(>.bk-told:nth-child(9):not(.bk-trend)) {padding-top:22px;padding-bottom:18px}
.cp-justice {margin-top:-24px}
""",KP('Justice',60))+'}\n'
c+='@media (min-width:1000px) and (max-width:1599px){'+R("""
.cpj-row>.cpj-s:has(~.bk-told:nth-child(9):not(.bk-trend)) .bk-beds {width:38%}
""",KP('Justice',60))+'}\n'
c+='@media (max-width:999px){'+R("""
.cp-econ {grid-template-columns:minmax(0,1fr)}
.cp-econ>* {min-width:0;max-width:100%}
.cp-econ>header>.cp-econ-go {margin:12px 0 4px;white-space:normal}
.cp-econ>header>:is(h2,p.cp-verdict-sub) {padding-right:0;max-width:100%}
""",KP('Economy',61))+'}\n'
# ---- Round ten ----
# Chamber, small window: the bill's panel has its own heading row; the count stands beside a whole half circle
c+=R("""
.lgx-own>.lgx-panel-head {align-items:center}
.ch70-board .lgx-own, .ch70-board .lgx-biz {border-radius:0;box-shadow:0 0 0 10px #16363e}
.lgx-own .lgx-empty {border-radius:3px;background:#f6ecd6;box-shadow:none}
.bk-wall {background-position:100% 72%}
.bk-wall::before {content:"";position:absolute;inset:0;background:linear-gradient(90deg,#0b131a00 56%,#0b131a80 65%,#0b131a40 74%,#0b131a00 84%)}
.cir-mast-tabs, .cir-mast p {background:#0000;border:0;box-shadow:none}
.cir-mast p {text-shadow:0 1px 2px #000,0 0 6px #0b131a}
""",KP('Legislature',61))
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.lgx-own>.lgx-panel-head {padding:0 0 8px;min-height:0;display:flex;justify-content:space-between}
.lgx-own>.lgx-panel-head h2 {font-size:20px;line-height:26px}
.lgx-own>.lgx-panel-head .lgx-btn {min-height:34px;padding:5px 14px;font-size:14px;line-height:20px}
.lgx-seating:has(.lgx-count) {grid-template-columns:128px minmax(0,1fr);column-gap:14px;row-gap:8px;align-content:start}
.lgx-seating:has(.lgx-count)>* {grid-column:1/-1}
.lgx-seating:has(.lgx-count)>.lgx-count {grid-column:1;grid-row:2;flex-direction:column;align-items:flex-start;gap:6px;border:0;padding:4px 0 0}
.lgx-seating:has(.lgx-count)>.lgx-plan {grid-column:2;grid-row:2;height:190px}
.lgx-seating>.lgx-plan {height:200px;min-height:0;display:flex;justify-content:center}
.lgx-seating>.lgx-plan>.chamber-plan {width:400px;max-width:100%;height:100%;margin:0 auto;flex:none}
.lgx-seating:has(.lgx-count)>.lgx-plan>.chamber-plan {width:370px}
.lgx-count p {margin:2px 0 0;font-size:14px;line-height:19px}
.lgx-biz>.lgx-panel-head {padding-bottom:8px}
""",KP('Legislature',61))+'}\n'
# A president's Energy, small window: the list of states has its own line; the whole map shows
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.c107-map {grid-template-columns:minmax(0,1fr) 150px}
.c107-map>h3 {line-height:22px;min-height:0;white-space:nowrap}
.c107-map>label.c107-select {font-size:0;gap:0;width:150px}
.c107-map>label.c107-select select {width:150px;font-size:14px}
.c107-map .usmap {max-height:186px}
.c107-metrics {margin-bottom:6px;padding-bottom:6px}
""",KP('Energy',61))+'}\n'
# Elections, small window: four plans side by side, the picture fills its half of the plate
c+='@media (min-width:1100px) and (max-width:1239px){'+R("""
.career-tasks.bk-led:not([data-n="5"]) {grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;padding-top:12px}
.career-tasks.bk-led>.camp-plan {padding:12px 12px 8px}
.camp-plan>div>b:first-child>svg {display:none}
.camp-plan>div>b:first-child {min-height:40px;line-height:20px;display:block}
.camp-plan>div>small {min-height:57px;line-height:19px}
.camp-plan .cp-dn, .camp-plan .cp-fig dt {display:none}
.camp-plan .cp-fig .cp-l {min-height:34px;line-height:17px}
.camp-plan>div:first-child {min-height:0}
.camp-plan>button.s {margin-top:4px;padding-inline:4px;width:100%}
""",KP('Elections',61))+'}\n'
c+='@media (min-width:1000px) and (max-width:1399px) and (max-height:800px){'+R("""
.vs-c {padding:0;overflow:hidden;align-content:stretch;grid-template-rows:auto auto minmax(0,1fr)}
.vs-c>.vs-face {width:92px;height:122px;margin:0;justify-self:start;align-self:start}
.vs-c>.vs-face>img {width:92px;height:122px;max-width:none;max-height:none;border-radius:0}
.vs-c>:is(.vs-name,small,.vs-fig) {text-align:left;justify-self:start;justify-content:flex-start;white-space:normal}
.vs-c>small {font-size:12.5px;letter-spacing:0}
""",KP('Elections',62))+'}\n'
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.lgx-seating {grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
.lgx-seating:not(:has(.lgx-count))>:not(.lgx-filter):not(.lgx-finder) {grid-column:1/-1}
.lgx-seating .lgx-filter, .lgx-seating:has(.lgx-count) .lgx-filter {grid-column:1/-1;grid-row:3;width:39%}
.lgx-seating>.lgx-finder, .lgx-seating:has(.lgx-count)>.lgx-finder {grid-column:1/-1;grid-row:3;width:58%;justify-self:end}
.lgx-finder {display:flex;flex-wrap:nowrap}
.lgx-finder #lgx-member {flex:1 1 auto;min-width:0;width:auto}
.lgx-finder #lgx-profile {flex:none;min-height:36px;white-space:nowrap}
.lgx-filter select, .lgx-finder select {min-height:36px;height:36px;font-size:14px}
.lgx-seating .lgx-note {grid-row:4}
""",KP('Legislature',61))+'}\n'
c+='@media (min-width:1100px) and (max-width:1239px){'+R("""
.camp-plan>div>b:first-child {min-height:20px}
.career-tasks.bk-led {padding-top:18px}
.career-tasks>.bk-best::before {top:-22px;left:-2px}
.camp-plan>div {display:flex;flex-direction:column}
.camp-plan .cp-fig .cp-up dd:first-of-type {min-height:30px;line-height:30px;font-size:24px}
""",KP('Elections',61))+'}\n'
c+=R("""
.career-tasks>.bk-best::before {width:max-content;right:auto;margin:0}
""",KP('Elections',62))
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.lgx-seating .lgx-filter {flex-flow:row nowrap;align-items:center;align-self:start}
.lgx-filter>span {position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.lgx-filter>select {width:100%;flex:1 1 auto}
""",KP('Legislature',61))+'}\n'
# Office: the change in approval lies on the dark side of the wall; the reminder shares the first line
c+=R("""
.dk-hero>.office-head-figs {background:#0000;border:0;box-shadow:none;text-shadow:0 1px 2px #000,0 0 8px #000}
.dk-read.dk-staged {position:relative}
.sgn .sgn-c {margin-top:12px}
.sgn .sgn-r {justify-content:flex-start;align-content:start}
""",KP('Office',61))
c+='@media (min-width:1000px){'+R("""
.dk-hero>.office-head-figs>.ohf:nth-child(n+2) {display:none}
.dk-read.dk-staged>.it>.row>small.m {position:absolute;right:22px;top:20px;margin:0}
""",KP('Office',61))+'}\n'
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.dk-hero>.office-head-figs {position:absolute;right:0;bottom:0;width:1px;height:1px;margin:0;padding:0;overflow:hidden;clip-path:inset(50%)}
.dk-read.dk-staged>.it>.row>small.m {top:12px;right:18px}
.dk-read .chx-g>.chx:is(.bk-yes,.bk-no)>button {min-height:46px;height:46px;padding-block:6px;font-size:21px;line-height:26px}
.dk-read.dk-staged>.it {gap:10px}
.dk-read.dk-staged .chx-ns {margin-block:0;gap:8px}
""",KP('Office',61))+'}\n'
# Executive
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.xhero:not(.xm-chief) h2 {font-size:27px;line-height:32px}
h3.ch79-serif {text-wrap:pretty}
""",KP('Executive',61))+'}\n'
c+=R("""
.xg-wrap>.cp, .xg-wrap>section:first-child:not(.xg-sign):not(.graphics-cabinet) {text-shadow:0 1px 2px #000,0 0 8px #000}
""",KP('Executive',61))
c+='@media (max-width:860px){'+R("""
.xg-now>.bst-cab>.bst-t>.bst-cands {margin-top:2px}
.xg-now>.bst-cab>.bst-t>h2 {margin-top:0;line-height:34px;font-size:30px}
""",KP('Executive',61))+'}\n'
c+=R("""
.ch67-card[data-sk="pns"] {margin-top:-6px}
""",KP('Stories',61))
# Economy: plain paper behind the line
c+=R("""
.cp-econ-chart>svg {background:none}
.cp-econ>header>.cp-econ-go {margin-left:0}
""",KP('Economy',61))
# Courts: the cards end where their words end
c+='@media (min-width:1000px){'+R("""
.jus .judicial-profile-meta {min-height:0}
.jus>details.jus-more {margin-top:auto}
.jb-cards {align-items:stretch}
""",KP('Courts',61))+'}\n'
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.judicial-bench>h3 {font-size:22px;line-height:26px}
.judicial-band {height:26px;min-height:0;padding-top:0}
.jus h4 {margin-block:2px 0}
.jus .judicial-profile-meta>.jus-mark {line-height:17px;margin:0 0 3px}
.jus .judicial-profile-meta>.jus-how {line-height:17px;font-size:13px;margin:0;padding-inline:4px}
.court-nav {height:40px;min-height:0}
.judicial-bench {padding-top:8px}
""",KP('Courts',61))+'}\n'
# Energy: what can be done stands under the sentence that asks for it
c+='@media (min-width:1240px) and (min-height:761px){'+R("""
.ch76-lead {grid-template-columns:minmax(0,1fr)}
.ch76-lead>h3 {font-size:36px;line-height:42px;max-width:none;white-space:normal;text-wrap:balance}
.ch76-lead>.ch76-act {grid-column:1;grid-row:3;flex-direction:row;width:auto;justify-self:start;gap:12px}
.ch76-lead>.ch76-act>button {width:auto;padding-inline:22px}
""",KP('Energy',61))+'}\n'
# Drafting: the chamber's list looks like a list, the small buttons like buttons
c+=R("""
.draft-actions>select {appearance:none;border:0;border-radius:3px;box-shadow:inset 0 0 0 1.5px #4a5564;background:#fffaf0 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%231d2a3a' stroke-width='2'/%3E%3C/svg%3E") no-repeat right 12px center;padding:6px 34px 6px 12px;color:#1b2430}
.draft-actions>button.s {border:0;border-radius:3px;box-shadow:inset 0 0 0 1.5px #4a5564;padding:8px 14px;color:#1b2430}
.draft-actions>button.s:hover {background:#1d2a3a14}
""",KP('Draft',61))
# People: dark words on gold
c+=R("""
.bst-c>button:not(.s) :is(b,small) {color:#1c1508}
""",KP('People',61))
c+='@media (min-width:1400px) and (min-height:781px){'+R("""
.bst.bst-people .bst-t>h2 {font-size:38px;line-height:46px}
.bst.bst-people .bst-f dd {font-size:19px;line-height:26px}
.bst.bst-people .bst-f dt {font-size:15px;line-height:20px}
""",KP('People',61))+'}\n'
# Stories: how likely it is stands right after the words
c+=R("""
.opts .chx-o, .opts .chx-w {justify-content:flex-start}
""",KP('Stories',61))
# Laws, small window: the search stands on the line of the title
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.ch67-restk {display:none}
""",KP('Laws',61))+'}\n'
# Justice, a president's: the ceiling lights are dimmed behind the title
c+=KP('Justice',61)+'.bk-on[data-bkx~="pair"] .bk-pic::after{background:linear-gradient(180deg,#0a1220d9 0,#0a1220b3 130px,#0a122099 60%,#0a1220cc 100%)!important}\n'
# Pop-ups: the handbook reads as headings and rules; the ribbon hangs behind the seal; a small slice is drawn small
c+=R("""
.gbd>details {border:0;border-top:1px solid #cdbd99;border-radius:0;background:none;box-shadow:none;margin:0;padding:10px 0 12px}
.gbd>details>summary {font:600 19px/26px var(--serif);height:auto;min-height:0;padding:0;color:#1d2a3a;display:flex;align-items:center;gap:10px;list-style:none}
.gbd>details>summary::before {content:"";flex:none;width:0;height:0;border:5px solid #0000;border-left:8px solid #7c2821;border-right:0;margin:0;transform:none;position:static}
.gbd>details[open]>summary::before {transform:rotate(90deg)}
.gbd>details>summary::-webkit-details-marker {display:none}
.gbd>details>:not(summary) {padding-left:18px;max-width:78ch}
""",'html body .drawer.gdw:not(#_#_#_#_#_#_#_)')
c+=R("""
.mmh>.mmh-seal {background:none;isolation:isolate}
.mmh>.mmh-seal::before {z-index:-2}
.mmh>.mmh-seal::after {content:"";position:absolute;inset:0;z-index:-1;border-radius:50%;background:radial-gradient(circle,#e8c06a 0 56%,#b88a33 57% 61%,#e8c06a 62%);transform:none;border:0;width:auto;height:auto}
@self[data-mood="veto"] .mmh>.mmh-seal::after {content:none}
""",MMP+':not(#_#_)')
c+=R("""
.nva-ev-mid b {white-space:nowrap;font-size:20px}
.nva-split {position:relative;overflow:visible}
.nva-split:has(>i:nth-child(3)) {margin-bottom:32px}
.nva-split>i:nth-child(3) {min-width:0;padding:0;overflow:visible;position:static}
.nva-split>i:nth-child(3)>:is(b,span) {position:absolute;top:calc(100% + 6px);color:#1f2a37;font:600 15px/20px var(--sans);white-space:nowrap}
.nva-split>i:nth-child(3)>b {right:calc(var(--w3,230px))}
.nva-split>i:nth-child(3)>span {right:0;width:222px;display:block;text-align:left;font-weight:400}
.nva-split>i:nth-child(3)>span :is(em) {font:400 15px/20px var(--sans);color:#1f2a37}
.nva-split>i:nth-child(n+4) {min-width:0;overflow:hidden}
.nva-split>i+i {box-shadow:inset 2px 0 0 #efe4cc}
""",'html body .night.nv-a.nv-a:not(#_#_#_#_#_)')
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.lgx-seating .lgx-filter, .lgx-seating:has(.lgx-count) .lgx-filter {grid-column:1/-1;grid-row:3;width:39%;align-self:center}
""",KP('Legislature',75))+'}\n'
c+=R("""
.dk-hero>.office-head-figs dt {color:#f4ead0}
.dk-hero>.office-head-figs dd {color:#ffb3a7}
.dk-hero>.office-head-figs>:not(.dn) dd {color:#a5e3bd}
""",KP('Office',62))
c+='@media (min-width:1000px) and (max-width:1239px) and (max-height:760px){'+R("""
.xg-wrap h3.ch79-serif {font-size:21px;line-height:27px}
""",KP('Executive',62))+'}\n'
c+='@media (min-width:1240px) and (min-height:761px) and (max-height:910px){'+R("""
.cpj-weak>p {display:none}
""",KP('Justice',62))+'}\n'
c+='@media (min-width:1240px) and (max-height:910px){'+R("""
@self>header.scene {margin-bottom:0;padding-bottom:0}
.mp-A {margin-top:-6px}
""",KP('News',62))+'}\n'
c+='@media (max-width:1239px){'+R("""
.dk-hero>.office-head-figs {position:absolute;right:0;bottom:0;width:1px;height:1px;margin:0;padding:0;overflow:hidden;clip-path:inset(50%)}
""",KP('Office',62))+'}\n'
c+='@media (max-width:1099px){'+R("""
.career-tasks.bk-led {padding-top:22px}
.career-tasks>.bk-best::before {top:-22px;left:-2px}
""",KP('Elections',62))+'}\n'
# ---- Round eleven ----
# Drafting, small window: three ready bills are three lines, so the bill itself is on the first view; the row of controls fits the paper
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.dfstart>p {display:none}
.dfstart {padding:8px 16px 10px}
.dfstart>h3 {margin:0 0 6px}
.dfstart-grid {display:flex;flex-direction:column;gap:5px}
.dfstart-card {display:grid;grid-template:auto/minmax(0,1fr) 250px 118px;gap:0 18px;align-items:center;padding:4px 8px 4px 14px;min-height:0;height:38px;box-sizing:border-box}
.dfstart-card>.dfs-top, .dfstart-card::before {display:none}
.dfstart-card:not(:has(>.dfs-top))::before {display:none}
.dfstart-card>b {grid-area:1/1;margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dfstart-card>.dfs-vote {grid-area:1/2;width:auto;display:grid;grid-template-columns:90px minmax(0,1fr);gap:10px;align-items:center;margin:0}
.dfstart-card>.dfs-vote>small {margin:0;font-size:13px}
.dfstart-card>button {grid-area:1/3;height:30px;min-height:0;margin:0;padding:0 8px;justify-self:end}
.draft-editor .draft-actions {gap:0 8px;padding-inline:0;margin-inline:0;display:flex;flex-wrap:nowrap;align-items:center}
.draft-editor .draft-actions>select {width:auto;flex:1 1 130px;min-width:128px;max-width:170px;margin:0}
.draft-editor .draft-actions>button {flex:0 0 auto;margin:0}
.draft-editor .draft-actions>button.s {padding:8px 10px;white-space:nowrap}
""",KP('Draft',64))+'}\n'
c+=R("""
.dfx-tray>.dfx>svg {display:none}
.dfx-tray>.dfx {padding-inline:16px;grid-template-columns:minmax(0,1fr) auto;column-gap:10px}
.dfx-tray>.dfx>b {grid-column:1}
.dfx-tray>.dfx>i {grid-column:2;right:auto;position:static;margin:0;color:#1f6b3f;font:600 14px/20px var(--sans)}
.dfx-tray>.dfx>span {grid-column:1/-1}
""",KP('Draft',64))
# Office: the change in approval is told in the quarter report; over the painting it was only in the way
c+=R("""
.dk-hero>.office-head-figs {position:absolute;right:0;bottom:0;width:1px;height:1px;margin:0;padding:0;overflow:hidden;clip-path:inset(50%)}
""",KP('Office',63))
# Executive
c+=R("""
.xg-sheets>li:nth-child(n+2) .sgn-u {visibility:hidden;height:0;margin:0;overflow:hidden}
.xg-sheets:has(>li:nth-child(2)) {align-items:stretch}
""",KP('Executive',62))
c+='@media (min-width:1240px){'+R("""
.xg-desk>.xg-tl {grid-template-columns:repeat(auto-fit,minmax(280px,1fr));display:grid}
.xg-desk>.xg-tl>.xg-t {width:auto;max-width:none}
.xg-wrap>.cp-exec-lead, .xg-wrap>section:not(.xg-sec) {padding-top:12px}
""",KP('Executive',62))+'}\n'
# Courts: the line over each group stands clear of the title
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.judicial-band {height:30px;padding-top:6px}
.judicial-bench {padding-top:6px}
.judicial-bench>h3 {margin-bottom:6px}
""",KP('Courts',62))+'}\n'
# Economy: the button stands under the sentence, at the margin
c+='@media (min-width:1240px) and (min-height:761px){'+R("""
.cp-econ>header>.cp-econ-go {order:9;margin:10px auto 0 0}
.cp-econ>header>p {flex:1 0 100%;max-width:none;margin:2px 0 0}
.cp-econ>header>h2 {margin:0 0 2px;line-height:46px}
.cp-econ-main>.cp-econ-chart {padding-bottom:10px}
""",KP('Economy',62))+'}\n'
# Energy
c+='@media (min-width:1240px) and (min-height:761px){'+R("""
.ch76-lead>h3 {font-size:32px;line-height:40px}
""",KP('Energy',62))+'}\n'
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.c107-map {padding-top:10px}
.c107-map>h3 {align-self:center;margin:0}
.c107-map>label.c107-select {align-self:center;margin:0}
.c107-map svg .sl {display:none}
""",KP('Energy',62))+'}\n'
# A list of ready energy bills, and the almanac, on paper like every other document
c+=R("""
.energy-policy-desk {background:#f0e6cf url("../assets/scenes/wide-paper.webp") 0 0/900px;color:#1d2a3a;padding:20px 28px 12px;border:0;border-radius:2px;box-shadow:0 16px 24px -10px #000c}
.energy-policy-desk>header {padding:0 0 10px;margin:0;border:0}
.energy-policy-desk :is(h3,h4,.energy-policy-text) {color:#1d2a3a}
.energy-policy-desk p {color:#3a3222}
.energy-policy-desk .energy-policy-text {font-weight:600}
.energy-policy-card {border:0;border-top:1px solid #b9a77f;background:none;padding-block:12px}
.energy-policy-card>button {background:#0000;color:#1d2a3a;border:0;border-radius:3px;box-shadow:inset 0 0 0 1.5px #4a5564;font-weight:600}
.energy-policy-card>button:hover {background:#1d2a3a14}
.energy-policy-card:first-child>button {background:#efcf8a;color:#1c1508;box-shadow:0 2px 4px #0004}
""",KP('Energy',62))
c+=R("""
.c104-controls, #al-list {background:#f0e6cf url("../assets/scenes/wide-paper.webp") 0 0/900px;color:#1d2a3a;border:0;outline:0;border-radius:2px;box-shadow:0 14px 22px -10px #000b}
.c104-controls::before, .c104-controls::after, #al-list::before, #al-list::after {content:none}
.c104-controls :is(h3,p,strong,span,label,summary), #al-list :is(h3,h4,p,b,strong,span,small,time,summary,em) {color:#1d2a3a;text-shadow:none}
.c104-controls .c104-stats strong {color:#7c2821}
.c104-controls :is(input:not([type=checkbox]),select) {background:#fffaf0;color:#1d2a3a;border:0;border-radius:3px;box-shadow:inset 0 0 0 1.5px #8a7b5c}
#al-list button {background:#0000;color:#1d2a3a;border:0;border-radius:3px;box-shadow:inset 0 0 0 1.5px #4a5564}
#al-list button:hover {background:#1d2a3a14}
#al-list .c104-track {background:#d8c9a2}
#al-list :is(article,.c104-entry,.al-row) {background:none;border-color:#b9a77f;box-shadow:none}
""",KP('History',62))
# Before a first law: what is closest to becoming one is written on paper
c+=R("""
.law-pending.lw-near {background:#f0e6cf url("../assets/scenes/wide-paper.webp") 0 0/900px;color:#1d2a3a;border:0;border-radius:2px;outline:0;box-shadow:0 14px 22px -10px #000b}
.lw-near>h3, .lw-near .lw-b b {color:#1d2a3a}
.lw-near :is(.lw-sub,small) {color:#3a3222}
.lw-near .lw-track>i {color:#4a4330}
.lw-near .lw-track>i.at {color:#1d2a3a;font-weight:700}
.lw-near li {border-color:#cdbd99}
.lw-near button {background:#0000;color:#1d2a3a;border:0;border-radius:3px;box-shadow:inset 0 0 0 1.5px #4a5564}
.lw-first.bst {background:#0a121c00;border:0;box-shadow:none;outline:0;text-shadow:0 1px 3px #000}
.lw-first .ch67-actions>button:first-child {background:#efcf8a;color:#1c1508;border:0}
""",KP('Laws',62))
# Elections, small window: four plans for every race
c+='@media (min-width:1100px) and (max-width:1239px){'+R("""
.career-tasks:not([data-n="5"]) {grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.career-tasks>.camp-plan {padding:12px 12px 8px}
""",KP('Elections',61))+'}\n'
c+='@media (min-width:1000px) and (max-width:1399px) and (max-height:800px){'+R("""
.vs-c>.vs-face, .vs-c>.vs-face>img {height:100%;min-height:122px}
""",KP('Elections',63))+'}\n'
# Stories: the marks stand under the words, never away from them
c+='@media (max-width:1239px){'+R("""
.opts .chx-o, .opts .chx-w, .opts .chx-f>p {flex-wrap:wrap;justify-content:flex-start;justify-items:start}
.opts .chx-o>:last-child, .opts .chx-w>:last-child {margin-left:0}
""",KP('Stories',62))+'}\n'
# Justice: a president's page loses the bright line under the title
c+=R("""
.cpj-row+.cpj-note {margin-top:6px}
""",KP('Justice',62))
# Press, small window
c+='@media (max-height:760px){'+R("""
.pd-chart text {font-size:15px}
""",KP('News',62))+'}\n'
# A person without a painting: a plain printed plate in the party's ink, no tiny capitals
c+=R("""
.profile-portrait>.pf-plate {background:#3a4a5c}
.profile-portrait>.pf-plate-R {background:#7d2b2b}
.profile-portrait>.pf-plate-D {background:#24476f}
.profile-portrait>.pf-plate>:is(u,i,s) {display:none}
.profile-portrait>.pf-plate>b {color:#f6ecd6;font-size:44px;line-height:1;position:absolute;inset:0;display:grid;place-items:center;height:auto;width:auto;transform:none;margin:0}
.profile-portrait>.pf-plate>svg {opacity:.22;color:#f6ecd6;fill:#f6ecd6}
""",DN+':not(#_#_)')
# Election night: the map of a red result lies on navy
c+=R("""
.nva-result-head .nva-map-frame, .nva-result-head .nva-final-map {background:#0d1a2a}
""",'html body .night.nv-a.nv-a:not(#_#_#_#_#_#_)')
c+='@media (min-width:1240px) and (min-height:761px){'+R("""
.dfstart-grid {display:flex;flex-direction:column;gap:6px}
.dfstart-card {display:grid;grid-template:auto/minmax(0,1fr) 230px 330px 128px;gap:0 24px;align-items:center;padding:6px 10px 6px 18px;min-height:58px;box-sizing:border-box}
.dfstart-card>.dfs-top, .dfstart-card::before, .dfstart-card:not(:has(>.dfs-top))::before {display:none}
.dfstart-card>b {grid-area:1/1;margin:0}
.dfstart-card>.dfs-chair {grid-area:1/2;margin:0;align-items:center}
.dfstart-card>.dfs-chair img {width:36px;height:44px}
.dfstart-card>.dfs-vote {grid-area:1/3;width:auto;display:grid;grid-template-columns:150px minmax(0,1fr);gap:12px;align-items:center;margin:0}
.dfstart-card>.dfs-vote>small {margin:0;font-size:14px;white-space:nowrap}
.dfstart-card>button {grid-area:1/4;margin:0;justify-self:end}
.dfstart>.dfctl {display:none}
""",KP('Draft',64))+'}\n'
c+='@media (min-width:1000px) and (max-width:1399px) and (max-height:800px){'+R("""
.vs-mid>.vs-bar {margin-top:10px}
.vs-mid>.vs-note {margin-top:4px}
.career-tasks:not(.bk-led) {padding-top:0}
.career-tasks:not(.bk-led)>.camp-plan {padding-top:8px}
.career-tasks:not(.bk-led)>.camp-plan>button.s {margin-top:0}
.career-brief-head {margin-bottom:0;padding-bottom:4px}
""",KP('Elections',63))+'}\n'
c+='@media (min-width:1000px) and (max-width:1399px) and (max-height:800px){'+R("""
.vs-mid>.vs-note+.vs-note {display:none}
""",KP('Elections',63))+'}\n'
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.draft-columns:has(.draft-analysis:not(.bk-desk-help)) .draft-actions {flex-wrap:wrap;gap:8px}
.draft-columns:has(.draft-analysis:not(.bk-desk-help)) .draft-actions>select {flex:1 0 100%;max-width:none}
.draft-analysis, .draft-analysis>*, .draft-editor, .draft-editor>*, .draft-columns {scroll-margin-top:24px}
""",KP('Draft',64)).replace('','')+'}\n'
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.lgx-own .bc>.path .nx {font-size:16px;line-height:22px}
.lgx-own .bc {row-gap:4px}
""",KP('Legislature',64))+'}\n'
c+=R("""
.lgx-own .bc>.stg {max-width:none}
.lgx-own .bc>.stg>span:last-child {flex:0 0 auto}
""",KP('Legislature',64))
KL=KP('Legislature',66)
c+=R("""
.lgx-own .lgx-bill-card:not(.focused)>.bc {display:flex;flex-direction:column;align-items:stretch;gap:8px;background:#fffaf0;color:#2a2218;padding:16px 20px 18px}
.lgx-own .lgx-bill-card:not(.focused)>.bc>* {max-width:none;width:auto;margin:0}
.lgx-own .lgx-bill-card:not(.focused)>.bc>.row, .lgx-own .lgx-bill-card:not(.focused)>.bc>.st {color:#2a2218;padding:0;text-align:left}
.lgx-own .lgx-bill-card:not(.focused)>.bc :is(small,.st,.m):not(.pk):not(button *) {color:#4c4230}
.lgx-own .lgx-bill-card:not(.focused)>.bc .mo {color:#7a5210}
.lgx-own .lgx-bill-card:not(.focused)>.bc>.stg {display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:0}
.lgx-own .lgx-bill-card:not(.focused)>.bc>.stg>span {min-width:0;white-space:normal;font-size:14px;line-height:17px;padding-right:6px}
.lgx-own .lgx-bill-card:not(.focused)>.bc>.path {background:none;padding:4px 0}
.lgx-own .lgx-bill-card:not(.focused)>.bc>.path .nx {width:auto;max-width:none;font-size:16px;line-height:22px}
""",KL)
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.lgx-own .lgx-bill-card:not(.focused)>.bc {gap:5px;padding:12px 16px 14px}
.lgx-own .lgx-bill-card:not(.focused)>.bc>.row b {font-size:20px;line-height:24px}
""",KL)+R("""
.draft-analysis>.cp-draft {scroll-margin-top:132px}
""",KP('Draft',66))+'}\n'
c+=R("""
.lgx-own .lgx-bill-card:not(.focused)>.bc>.row b {color:#1c1608}
.lgx-own .lgx-bill-card:not(.focused)>.bc>.row>small {margin-bottom:6px}
""",KL)
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.lgx-seating:has(.lgx-count) {grid-template-columns:minmax(0,1fr);row-gap:4px}
.lgx-seating:has(.lgx-count)>.lgx-count {grid-column:1;grid-row:2;display:flex;flex-direction:row;flex-wrap:nowrap;justify-content:space-between;align-items:baseline;gap:8px;padding:0;margin:0}
.lgx-count>span {white-space:nowrap;font-size:14px;line-height:24px}
.lgx-count>span b {font-size:20px;line-height:24px}
.lgx-count>p {display:none}
.lgx-seating:has(.lgx-count)>.lgx-plan {grid-column:1;grid-row:3;height:182px;justify-self:center}
.lgx-seating:has(.lgx-count)>.lgx-plan>.chamber-plan {width:354px}
.lgx-seating:has(.lgx-count) .lgx-filter, .lgx-seating:has(.lgx-count)>.lgx-finder {grid-row:4}
""",KL)+'}\n'
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.lgx-own .lgx-bill-card:not(.focused)>.bc>.bc-what {display:none}
.lgx-own .lgx-bill-card:not(.focused)>.bc>.st {order:3}
.lgx-own .lgx-bill-card:not(.focused)>.bc>:is(button,.ob):not(.lgx-quiet) {order:3;min-height:40px;padding:8px 16px}
.lgx-own .focused>.bc>.bc-what {grid-column:1;grid-row:3}
.lgx-own .focused>.bc>.stg {grid-row:2}
.lgx-own .focused>.bc:not(:has(.bc-new))>.st {grid-column:2;grid-row:3;max-width:none}
.lgx-own .focused>.bc:has(.wit-pick)>.path {grid-column:1/-1;max-width:none}
.lgx-own .focused>.bc:has(.wit-pick)>.path :is(.pk,.nx) {display:inline}
.lgx-own .focused>.bc:has(.wit-pick)>.path .pk {margin-right:8px}
.lgx-seating:has(.lgx-count)>.lgx-plan-bar .lgx-filter {grid-row:4}
""",KP('Legislature',68))+'}\n'
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.lgx-seating:has(.lgx-count) .lgx-filter {grid-row:4}
.lgx-seating:has(.lgx-count) .lgx-note {grid-row:5}
.lgx-own .focused>.bc:has(.wit-pick)>.path {grid-row:4;min-height:0}
.lgx-own .focused>.bc .wit-pick>small {font-size:14px;line-height:18px}
""",KP('Legislature',79))+'}\n'
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.lgx-own .focused>.bc>.row img {width:28px;height:34px;min-height:0;min-width:0}
""",KP('Legislature',79))+'}\n'
c+=R("""
.lgx-biz-row.shown .lgx-biz-acts>button[aria-pressed="true"] {background:#0000;border-color:#0000;color:#1f5a38;padding-left:0;box-shadow:none}
""",KP('Legislature',79))
c+=R("""
.cp-first:has(.cpf-now button, .cpf-go, .cpr-now button) .cpf-card>button, .cp-first .cpr-foot .cpf-card>button {background:#0000;color:#1d2a3a;border:1px solid #1d2a3a;box-shadow:none}
""",KP('History',79))
c+='@media (min-width:1000px) and (min-height:761px){'+R("""
.xg-from {margin-top:18px;padding-top:6px}
""",KP('Executive',79))+'}\n'
c+=R("""
.nva-st-row>.nva-vs~.nva-st>.nva-st-txt {text-align:right;justify-items:end;align-items:flex-end}
""",'html body .night.nv-a.nv-a:not(#_#_#_#_#_#_)')
c+=R("""
.bst.bst-people .bst-t>h2.bst-long {font-size:28px;line-height:46px;min-height:46px;max-width:none}
""",KP('People',66))
c+='@media (max-width:1299px){'+R("""
.bst.bst-people .bst-t>h2.bst-long {font-size:22px;line-height:30px;min-height:30px}
""",KP('People',67))+'}\n'
c+='@media (min-width:1300px) and (max-width:1499px){'+R("""
.ch76-lead>h3 {font-size:30px}
""",KP('Energy',79))+'}\n'
c+='@media (min-width:1300px) and (max-width:1599px) and (max-height:960px){'+R("""
.bst.bst-people {grid-template-columns:262px minmax(0,1fr);padding-top:14px;padding-bottom:14px;margin-bottom:10px;min-height:0}
.bst.bst-people>.bst-p {width:262px;height:auto}
.bst.bst-people>.bst-p img {height:280px;width:100%;object-fit:cover;object-position:50% 0}
.bst.bst-people .bst-t {gap:10px}
""",KP('People',66))+'}\n'
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.lgx-seating .lgx-filter {width:274px}
.lgx-seating>.lgx-finder {width:calc(100% - 284px)}
.lgx-finder #lgx-member {padding-left:10px;padding-right:26px}
.lgx-finder #lgx-profile {padding-left:10px;padding-right:10px}
""",KP('Legislature',80))+'}\n'
c+='@media (max-width:1299px){'+R("""
.lgx-own .wit-pick>small {min-height:38px}
""",KP('Legislature',80))+'}\n'
c+=R("""
.lgx-own .lgx-bill-card:not(.focused)>.bc :is(p,div,span,li,dd,dt,b,i,em,summary,strong):not(.pk):not(button, button *):not(.mo):not(.stg *):not(.whip *):not(.pt):not(.win) {color:#2a2218}
""",KL)
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.lgx-seating .lgx-filter {width:262px}
.lgx-filter>select {padding-left:10px;padding-right:26px}
.lgx-seating>.lgx-finder {width:calc(100% - 270px)}
""",KP('Legislature',81))+'}\n'
c+='@media (min-width:1300px) and (max-width:1599px) and (max-height:960px){'+R("""
.bst.bst-people {padding-top:10px;padding-bottom:10px;margin-bottom:8px}
.bst.bst-people .bst-t {gap:6px}
.bst.bst-people .bst-t>h2 {margin:0}
.bst.bst-people .bst-lead {margin:0}
.bst.bst-people .bst-f {margin-top:4px;padding-top:10px}
.bst.bst-people .bst-f>div>dd {margin-top:2px;line-height:24px}
.bst.bst-people .bst-a {margin-top:4px}
.bst.bst-people .bst-a>h3 {margin-top:0;margin-bottom:6px}
.bst.bst-people .bst-c>button {padding-top:12px;padding-bottom:12px;min-height:0}
.people-coalition>.pc-who {padding-top:8px;padding-bottom:8px}
""",KP('People',67))+'}\n'
c+=R("""
.lgx-own .focused>.bc:has(.wit-pick)>.path .nx {min-height:48px}
""",KP('Legislature',80))
c+='@media (max-width:999px){'+R("""
.lgx-own .focused>.bc:has(.wit-pick)>.path {max-width:none;grid-column:1/-1;grid-row:4}
.lgx-own .focused>.bc:has(.wit-pick)>.stg {grid-row:2}
.lgx-own .focused>.bc:has(.wit-pick):not(:has(.bc-new))>.bc-what {grid-column:1;grid-row:3}
.lgx-own .focused>.bc:has(.wit-pick):not(:has(.bc-new))>.st {grid-column:2;grid-row:3}
.lgx-own .focused>.bc:has(.wit-pick)>.path .nx {max-width:none;min-height:52px}
""",KP('Legislature',81))+'}\n'
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.lgx-own .focused>.bc:has(.wit-pick)>.path {min-height:44px}
""",KP('Legislature',81))+'}\n'
# Round twelve. A citizen's desk: an empty count looks empty, both matters are one kind of row
c+=R("""
.office-task .office-sig {background:#dccdaa;border:1px solid #7d6c48;height:12px;box-sizing:border-box;border-radius:2px;overflow:hidden}
.office-task .office-sig>i {background:#1f6b3f}
.office-front section.c h4 {color:#7a3d14}
.office-deskcol .office-desk>.office-row.office-story {background:#fffaf0;border:0;border-top:1px solid #cdbd99;border-radius:0;box-shadow:none;padding:14px 0;margin:0}
.office-deskcol .office-desk>.office-row.office-story>button {margin-right:0}
.office-front .command-kicker::before, .office-head .command-kicker::before {content:none}
""",KP('Office',66))
# A citizen's Laws: steps not reached are pale
c+=R("""
.lw-first.bst {padding-left:0}
""",KP('Laws',66))
# The country's history: the events lead, the search is one line, a name is a link
c+=R("""
.c104-controls {display:grid;grid-template-columns:auto 1fr;align-items:baseline;gap:6px 28px;padding:12px 18px}
.c104-controls>.c104-intro>p {display:none}
.c104-controls>.c104-stats {justify-self:end}
.c104-controls>.c104-filtergrid {grid-column:1/-1}
.c104-controls input::placeholder {color:#6a5c40;opacity:1}
.c104-event .c104-meta {gap:0}
.c104-event .c104-meta>* {border:0;background:none;padding:0;font:600 14px/20px var(--sans);color:#5a4a28}
.c104-event .c104-meta>*+*::before {content:"·";margin:0 7px}
.c104-event>p {font:400 20px/28px var(--serif);max-width:1000px}
.c104-event.w3:first-child>p {font-size:27px;line-height:35px}
.c104-event .c104-people button {min-height:0;border:0;background:none;box-shadow:none;padding:2px 0;font:600 15px/22px var(--sans);color:#1d2a3a;text-decoration:underline;text-underline-offset:3px}
.c104-event .c104-people button+button {margin-left:14px}
#al-list .c104-map {background:#e4d6b2;border:0;border-radius:2px}
""",KP('History',66))
# Both Executives: bills are sheets of one height; what waits is one row of equal notes
c+=R("""
.xg-sheets {align-items:stretch}
.xg-sheets>.xg-bill>.sgn {flex:1 1 auto;border-top:0;border-radius:3px;background:#f6ecd6}
.xg-desk>.xg-tl {grid-template-columns:repeat(auto-fit,minmax(260px,1fr));align-items:stretch}
.xg-desk>.xg-tl>.xg-t {height:auto}
""",KP('Executive',66))
c+='@media (min-width:1300px){'+R("""
.en-natl>span, .en-natl>p>span, .en-natl span {max-width:610px;text-wrap:balance}
""",KP('Energy',66))+'}\n'
# Drafting: the folded "Where to start" is words on the desk, no dark slab behind the sheet
c+=R("""
.draft-columns>.dfstart-fold:not([open]) {background:none;border:0;box-shadow:none;min-height:0;height:auto;padding:6px 0;margin:0}
.draft-columns>.dfstart-fold:not([open])>summary {padding:0;text-shadow:0 1px 3px #000}
""",KP('Draft',66))
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.cp-econ-fed>header>h2 {font-size:26px;line-height:32px;white-space:normal;text-wrap:balance}
""",KP('Economy',66))+R("""
.lgx-own .focused>.bc>.stg {margin-top:8px}
""",KP('Legislature',80))+R("""
.judicial-bench>h3 {margin-bottom:10px}
.judicial-alignment {border:0}
""",KP('Courts',66))+R("""
.career-tasks>.bk-best::before {left:auto;right:8px;top:auto;bottom:62px;font-size:13px;line-height:20px;background:#dcebdc;color:#1f5a38}
""",KP('Elections',80))+'}\n'
# A vote: the three counts stand in the order of the bar
c+=R("""
.chx-n>div:nth-child(1) {order:1}
.chx-n>div:nth-child(2) {order:3}
.chx-n>div:nth-child(3) {order:2}
.chx-n>div:nth-child(4) {order:4}
""",KP('Office',66))
c+=R("""
.xg-sheets>.xg-bill, .xg-sheets>.xg-bill>.sgn {align-self:stretch}
.xg-desk>.xg-tl {max-width:none}
.xg-desk>.xg-tl>.xg-t, .xg-desk>.xg-tl>.xg-t.on {background:#f0e6cf;border-top:0;border-radius:3px}
.xg-desk>.xg-tl>.xg-t .xg-t-t, .xg-desk>.xg-tl>.xg-t .xg-t-t b {color:#1b2430}
.xg-desk>.xg-tl>.xg-t .xg-t-t small {color:#4c4230}
.xg-desk>.xg-tl>.xg-t.on {box-shadow:inset 0 0 0 2px #b4531f}
""",KP('Executive',79))
c+=R("""
.lw .lw-track i:not(.done):not(.at) u {background:#d3c39c}
.lw .lw-track i.done u {background:#1d2a3a}
""",KP('Laws',79))
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.cp-econ-fed>header>h2 {max-width:none;width:auto;flex:1 0 100%;box-sizing:border-box;padding-right:calc(100% - 470px)}
""",KP('Economy',79))+'}\n'
c+=R("""
.profile-identity h2 .pro-you {font:500 16px/22px var(--sans);color:#4c4230;white-space:nowrap}
.pro-scale {display:grid;grid-template-columns:1fr auto 1fr}
.pro-scale>span:last-child {text-align:right}
""",DN)
c+=R("""
.qr-ev li {align-items:flex-start}
.mmh-t h2 {text-wrap:wrap}
""",'html body .mm:not(#_#_#_#_#_#_#_)')
for _t in ['Energy','Economy','State','Justice']: c+=R("""
.jgo, .cp-econ-go, .en-fit, .cpn-go, .en-all {font-weight:600}
""",KP(_t,79))
c+='@media (max-height:760px){'+R('''
.mmh-t h2 {text-wrap:balance}
''','html body .mm:not(#_#_#_#_#_#_#_#_)')+'}\n'
c+=R("""
.rk-ops {border-top:0}
.elh-face {box-shadow:0 6px 14px -4px #000a}
.cdc {border-top:0}
.cdp-act {border-left:0}
""",KP('Elections',79))
c+=R("""
.dk-hero>.office-head-figs, .dk-hero>.office-head-figs * {font-size:0;line-height:0;letter-spacing:0;width:1px;height:1px;min-width:0;min-height:0;max-height:1px;margin:0;padding:0;border:0;gap:0;overflow:hidden;left:auto}
""",KP('Office',79))
c+='@media (min-width:1600px){'+R("""
.xg-from {margin-top:8px;padding-top:4px;margin-bottom:0}
.graphics-cabinet {margin-top:0}
""",KP('Executive',81))+'}\n'
# ---- Round thirteen ----
# Drafting: the folded "Where to start" wherever it stands; the pad's blue lines run under the words, not through them
c+=R("""
.dfstart-fold:not([open]) {background:none;border:0;box-shadow:none;min-height:0;height:auto;padding:14px 0 10px;margin:0;width:max-content}
.dfstart-fold:not([open])>summary {padding:0;color:#fff4d9;text-shadow:0 1px 3px #000}
.bk-desk-help>.c:nth-child(2) {background:linear-gradient(#8c2f2c 0 16px,#0000 16px),linear-gradient(90deg,#0000 50px,#d9776b 50px 51.5px,#0000 51.5px 54px,#d9776b 54px 55.5px,#0000 55.5px),#f5e6a3}
""",KP('Draft',82))
# Elections, large: the 50% mark stands clear of the headline
c+='@media (min-width:1240px){'+R("""
.el-vs .vs-bar {margin-top:24px}
""",KP('Elections',82))+'}\n'
# Elections, middle and small: the tag stands on the card's top edge, never on its button
c+='@media (min-width:1000px) and (max-width:1239px){'+R("""
.career-tasks>.bk-best::before {left:auto;right:10px;top:-13px;bottom:auto;font-size:13px;line-height:20px;background:#efcf8a;color:#1c1508}
""",KP('Elections',83))+'}\n'
c+=R("""
.dfstart-fold:not([open]) {padding:26px 0 6px}
""",KP('Draft',83))
c+='@media (min-width:1000px){'+R("""
.economic-mast {position:relative}
.economic-mast:has(~.cp-justice>.cpj-weak)::before {content:"";position:absolute;z-index:-1;left:-34px;top:-26px;width:1000px;height:190px;background:linear-gradient(90deg,#101c2c 52%,#101c2c00);-webkit-mask-image:linear-gradient(#000 60%,#0000);mask-image:linear-gradient(#000 60%,#0000);pointer-events:none}
""",KP('Justice',83))+'}\n'
c+=R("""
.pd-fig+p {margin-top:12px}
""",KP('News',83))
# Courts, small: the words about the bench stand on the same line as its title, and the groups start below both
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.judicial-bench>h3 {height:30px;line-height:30px;margin:0 0 8px;align-items:center}
.judicial-alignment {top:0;height:30px;align-items:center;display:flex;justify-content:flex-end}
.judicial-alignment-heading {height:30px;align-items:center}
""",KP('Courts',83))+R("""
.camp-plan>div {gap:3px}
.career-tasks.bk-led>.camp-plan>button.s {margin-top:0}
""",KP('Elections',84))+'}\n'
c+='@media (min-width:1000px) and (max-height:760px){'+R("""
.el-vs {padding-top:4px;padding-bottom:6px}
.el-vs .vs-c {height:150px;min-height:0}
.bk-led>.camp-plan {padding-top:10px;gap:6px}
.bk-led>.camp-plan .cp-fig {margin-top:2px}
.career-tasks.bk-led>.camp-plan>button.s {height:36px;min-height:36px;padding-block:5px}
""",KP('Elections',85))+R("""
.judicial-alignment {top:6px}
.judicial-alignment-heading {margin:0}
""",KP('Courts',84))+'}\n'
# ---- Round fourteen: out of office, organizers, onlookers ----
c+='@media (min-width:1240px){'+R("""
.xm-chief+.xg-wrap {padding-top:13px}
.xm-chief+.xg-wrap .graphics-cabinet>.xg-sh {margin-bottom:5px}
""",KP('Executive',83))+'}\n'
c+=R("""
.xg-levers>.c>p.m {max-width:none;font-size:16px;line-height:24px;padding:12px 18px}
""",KP('Executive',83))
# Chamber: where a bill stands is said under its sponsor, so the words keep the card's whole width
c+=R("""
.lgx-biz-row {grid-template-columns:minmax(0,1fr);gap:4px}
.lgx-biz-row>* {grid-column:1;grid-row:auto}
.lgx-biz-row>.lgx-stage {justify-self:start;display:inline-block}
.lgx-biz-row>.lgx-stage::first-letter {text-transform:uppercase}
""",KP('Legislature',83))
# Office out of office: the plans look like every other choice
c+=R("""
.ox-fit>.chx>button.s.av {background:#fffdf6;color:#1b2430;box-shadow:inset 0 0 0 1.5px #4a5564;text-shadow:none;height:auto;overflow:visible;white-space:normal}
.ox-fit>.chx>button.s.av:hover {background:#f6ecd0}
.ox-fit>.chx>button.s.av .opt-cost {display:block;margin:1px 0 0;color:#7a4b0a;white-space:nowrap}
.decision-group-label {font-size:15px;line-height:20px;font-weight:600;color:#5b4410}
""",KP('Office',83))
# One gold button among the ways to collect names: the one that is suggested
c+=R("""
button:not(.best)>.fd-go {background:#0000;color:#1d2a3a;box-shadow:inset 0 0 0 1.5px #4a5564}
""",KP('Elections',83))
c+='@media (max-width:999px){'+R("""
#c103-metric, #c103-state {width:190px;max-width:none}
#c103-metric {margin-left:-2px}
""",KP('State',83))+R("""
.vs-note {text-shadow:0 0 6px #0a1420,0 0 12px #0a1420,0 1px 2px #0a1420}
""",KP('Elections',83))+'}\n'
# ---- Round fifteen: what a seventh set of reviewers named ----
# Courts with nothing pending: the judges lead (an older rule), what the court is doing is one short band under them
c+='@media (min-width:1240px){'+R("""
.ct-lead:has(>.ch63-docket-empty) {margin:6px 0 14px;max-width:none}
.ch63-docket-empty {display:flex;align-items:center;gap:30px;justify-content:space-between;margin-top:0}
.ch63-docket-empty>ul {display:flex;flex-wrap:wrap;gap:0 30px;margin-top:0;margin-bottom:0}
.ch63-docket-empty>.ch63-actions {flex:none;margin:-44px 0 0}
""",KP('Courts',85))+'}\n'
# Elections out of a race: the calendar starts higher, so its rows are in the first view
c+='@media (min-width:1240px){'+R("""
.rk-next {min-height:350px}
""",KP('Elections',86))+'}\n@media (min-width:1000px) and (max-height:760px){'+R("""
.rk-next {min-height:0;padding-bottom:14px}
.vs-verdict {margin:20px 0 16px}
""",KP('Elections',86))+R("""
.xg-from>.xg-sh {min-width:0}
.xg-from>.xg-sh>h3 {font-size:20px;line-height:26px;white-space:normal;text-wrap:balance}
""",KP('Executive',86))+R("""
#cp-first-t {font-size:22px;line-height:28px}
""",KP('History',86))+'}\n'
# An organizer's Office: one right edge for the sheets
c+=R("""
.office-deskcol>.office-desk {width:100%;max-width:none;box-sizing:border-box}
.office-deskcol {width:100%;max-width:none}
""",KP('Office',86))
# The ways to collect names: nothing smaller than 14
c+=R("""
button .fd-note, button .fd-after {font-size:14px;line-height:19px}
button .fd-after::first-letter {text-transform:uppercase}
""",KP('Elections',86))

c+='@media (min-width:1240px){'+R("""
.judicial-bench .jus>.judicial-profile-meta {flex:0 0 auto;min-height:0}
.judicial-bench .jus>.jus-more {margin-top:auto;padding-top:0}
.judicial-bench {padding-bottom:12px}
""",KP('Courts',86))+'}\n'
c+=R("""
.vs-mid>.vs-note {background:#0d1726d9;border-radius:3px;padding:1px 10px;width:fit-content;max-width:100%;margin-inline:auto;justify-self:center;align-self:center}
""",KP('Elections',87))
# ---- Round sixteen: the small window keeps what a bill costs; Nation's list ends well above the bar ----
c+='@media (min-width:1000px) and (max-height:740px){'+R("""
.cpj-weak {margin-top:-13px}
.cpj-do button.bk-bill .bk-does {display:block;font-size:0;line-height:0;padding:0;margin:2px 0 0}
.cpj-do button.bk-bill .bk-does strong {display:block;font-size:13.5px;line-height:17px;margin:0;padding:0}
""",KP('Justice',88))+'}\n'
c+='@media (min-width:1000px) and (max-width:1399px) and (max-height:740px){'+R("""
.cp-nation.bk-report {padding-top:10px}
.bk-report>ul {margin-top:1px}
.bk-report>ul>li {padding-top:1px;padding-bottom:1px}
.bk-report h3 {line-height:23px}
""",KP('State',88))+'}\n'
# a clear desk: what comes next, then what happened, one under the other (two half columns left one word a line)
c+='@media (min-width:861px){'+R("""
.dk-list:has(+.dk-main .dk-clear) {grid-template-columns:minmax(0,1fr)}
.dk-list:has(+.dk-main .dk-clear)>.office-recent {grid-column:1;grid-row:auto;margin:16px 0 0}
""",KP('Office',88))+'}\n'
# nothing drawn past the page's own right edge may make the page slide sideways
c+='@media (min-width:600px){'+''.join(KP(s,88)+'.bk-on{overflow-x:clip!important}\n' for s in ['Justice','Economy'])+'}\n'
# the Chamber beside a narrow rail: the line above the title runs over the buttons, a bill's title fits beside its face, and only the step it has reached is named
c+='@media (min-width:721px) and (max-width:999px){'+R("""
.cir-mast .cir-kicker {grid-column:1/-1;white-space:nowrap}
.cir-mast .cir-mast-foot {grid-row:2}
""",KP('Legislature',88))+'}\n'
c+='@media (max-width:999px){'+R("""
.lgx-own .bc>.row>.pf>b {font-size:21px;line-height:26px}
.lgx-own .stg>span:not(.on), .lgx-own .stg>span.on:has(+.on) {font-size:0}
.lgx-own .stg>span.on:not(:has(+.on)) {white-space:nowrap}
.lgx-own .stg {min-height:38px}
""",KP('Legislature',88))+'}\n'
# while an answer is being worked out, its waiting line is ink on the paper
c+='@media all{'+R("""
.opts>.chx .chx-w {color:#3a3122;opacity:1}
""",KP('Stories',88))+'}\n'
c+='@media (max-width:999px){'+R("""
.cp-econ>header>p {max-width:350px}
""",KP('Economy',88))+'}\n'
c+='@media (max-width:999px){'+R("""
.cp-econ svg {overflow:visible}
""",KP('Economy',88))+'}\n'
# ---- Round seventeen: Poll Watch is printed on the same paper, in ink (its colors were made for a dark page) ----
c+=R("""
.mp-A[data-paper="watch"] {--base:#fffaf0;--ink:#1d1b17;--dim:#4a4232;--muted:#4a4232;--panel:#fffaf0;--rule:#b5a477;--line:#b5a477;--signal:#7a4300;--warm:#8c2f2c;color:#1d1b17}
""",KP('News',90))
W_='.mp[data-paper="watch"] '
def W(sels): return ', '.join(W_+x for x in sels)
c+=R(W(['.mp-facts>div','.mp-ballot','.mp-history','.mp-overview .mp-facts','.mp-method','.mp-archive>details','.mp-table','.mp-rating','.pwc','.mp-native .c','.pwold','.pwt','.rate','.viz-chart'])+""" {background:#fffaf0;border-color:#cbbb90}
"""+W(['.mp-context'])+""" {background:#0000;color:#4a4232;padding-left:0;padding-right:0}
"""+W(['.mp-table th','.pwt th'])+""" {background:#eee2c4;color:#5a3a05}
"""+W(['.mp-native p','.mp-native small','.mp-native .c span','.mp-native td','.mp-native li','.viz-chart small','.viz-chart text','.rate *'])+""" {color:#3a3324;fill:#3a3324;opacity:1}
"""+W(['.mp-native b','.mp-native h3','.mp-native strong','.viz-chart b'])+""" {color:#1d1b17}
"""+W(['.mp-native .dn'])+""" {color:#9a2b26}
"""+W(['.mp-native .up'])+""" {color:#1f6b3f}
"""+W(['.mp-vote>div>div','.mp-vote.mine>div','.mp-vote.rival>div','.mp-vote.unknown>div','.stk','.mtb'])+""" {background:#ddcfa9}
"""+W(['.mtb>i'])+""" {outline:0}
"""+W(['.chart .gl'])+""" {stroke:#c3b48a}
"""+W(['[stroke="#e0bd66"]'])+""" {stroke:#9a6300}
"""+W(['[stroke="#5fbf86"]'])+""" {stroke:#1f6b3f}
"""+W(['[stroke="#7fa6e0"]'])+""" {stroke:#2b5797}
"""+W(['[stroke="#d8d2c0"]'])+""" {stroke:#4a4232}
"""+W(['rect[fill="#e0bd66"]'])+""" {fill:#9a6300}
"""+W(['rect[fill="#5fbf86"]'])+""" {fill:#1f6b3f}
"""+W(['rect[fill="#7fa6e0"]'])+""" {fill:#2b5797}
"""+W(['rect[fill="#d8d2c0"]'])+""" {fill:#4a4232}
""",KP('News',90))
c+=R(W(['.mp-context>span','.mp-row>.mp-context'])+""" {background:#0000}
"""+W(['.mtb:not(.sg)>i'])+""" {background:#7a4300}
"""+W(['.mtb.sg>i[style*="--ok"]','.legend i[style*="--ok"]','.stk>i[style*="--ok"]'])+""" {background:#3f8257}
"""+W(['.mtb.sg>i[style*="--no"]','.legend i[style*="--no"]','.stk>i[style*="--no"]'])+""" {background:#b2433c}
""",KP('News',91))
# second views that kept a light color on paper, or a dark one on dark (found by reading every view of every page, 2027-01-02)
c+=R("""
.jus-more[open]>small {background:#fffaf0;color:#2b2418;border:1px solid #b9a67a;box-shadow:0 10px 18px -8px #000c}
""",KP('Courts',88))
c+=R("""
.opts .chx-f i, .opts .chx-f em, .opts li i, .opts li em {color:#5a4a2a}
.dec>.opts>button.s {color:#1d2a3a;text-shadow:none}
.bst-story>.bst-t>header>h3 {max-width:690px;text-wrap:balance}
""",KP('Stories',88))
c+=R("""
.dk-read .opts .chx-f i, .dk-read .opts li i {color:#5a4a2a}
""",KP('Office',88))
c+=R("""
.xg-levers>.c {padding:14px 20px}
.xg-levers>.c>.n {padding-left:0;padding-right:0}
.xg-levers .pill.good {background:#1f5a3a;color:#fffaf0}
""",KP('Executive',88))
c+='@media (min-width:1000px){'+R("""
.lw-side .ch67-legend>dl {grid-template-columns:minmax(0,1fr) max-content}
""",KP('Laws',88))+'}\n'
c+='@media (min-width:1200px){'+R("""
.bst-law>.bst-t>.bst-lead {max-width:600px}
""",KP('Laws',88))+R("""
.cp-econ>header>h2 {max-width:600px;text-wrap:balance}
""",KP('Economy',88))+R("""
.people-head-sum p {max-width:330px}
""",KP('People',88))+'}\n'
c+=R("""
.bk-pic::after {background:linear-gradient(90deg,#0a1220f2 0,#0a1220eb 50%,#0a1220c4 64%,#0a122050 80%,#0a122000 92%),linear-gradient(180deg,#0a122000 66%,#0c1420 100%)}
""",KP('Stories',88))
# below 1600 wide the facts under the headline reach further over the picture, so its shade reaches as far as they do
c+='@media (max-width:1599px){'+R("""
.bk-pic::after {background:linear-gradient(90deg,#0a1220f2 0,#0a1220ec 62%,#0a1220dc 87%,#0a122080 95%,#0a122030 100%),linear-gradient(180deg,#0a122000 66%,#0c1420 100%)}
""",KP('Stories',90))+'}\n'
c+='@media (max-width:999px){'+R("""
.bk-pic::after {background:linear-gradient(90deg,#0a1220f2 0,#0a1220ec 70%,#0a1220dc 94%,#0a1220a0 100%),linear-gradient(180deg,#0a122000 66%,#0c1420 100%)}
""",KP('Stories',92))+'}\n'
c+=R("""
.xg-levers>.c>.n:first-child {border-top:0}
.xg-levers>.c>.n:last-child {border-bottom:0}
""",KP('Executive',88))
c+='@media (min-width:1200px){'+R("""
.cp-econ>header>h2 {padding-right:0}
""",KP('Economy',88))+'}\n'
# Chamber: with a bill of the player's own, the other members' bills take the full width under both columns
c+='@media (min-width:1000px){'+R("""
.ch70-board:has(.lgx-own .bc)>.ch70-r {display:contents}
.ch70-board:has(.lgx-own .bc) .lgx-own {grid-column:2;grid-row:1;min-width:0;align-self:start}
.ch70-board:has(.lgx-own .bc)>.ch70-m {grid-column:1;grid-row:1}
.ch70-board:has(.lgx-own .bc) .lgx-biz {grid-column:1/-1;grid-row:2;min-width:0;box-shadow:none;background:none;padding-left:0;padding-right:0}
.ch70-board:has(.lgx-own .bc) .lgx-biz-list {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.ch70-board:has(.lgx-own .bc) .lgx-biz-row {margin:0;align-content:start}
""",KP('Legislature',88))+'}\n'
c+=R("""
.ch67-legend .ch67-chip {color:#a9dcb9;border-color:#6fae86}
.ch67-row .ch67-b .ch67-chip, .ch67-row[open]>:not(summary) .ch67-chip {color:#a9dcb9;border-color:#6fae86}
""",KP('Laws',88))
c+=R("""
.ch67-detail>header .ch67-chip {color:#a9dcb9;border-color:#6fae86}
""",KP('Laws',88))
c+='@media (max-width:1800px){'+R("""
.dk-read .og>.opts:not(.ox-fit):has(>:nth-child(3)) {grid-template-columns:repeat(2,minmax(0,1fr))}
""",KP('Office',88))+'}\n'
# nothing waiting: the same sheet of paper, and dark ink on all of it
c+=A('Office')+""".bk-on{& .dk-read.dk-clear:not(.dk-first){"""+PAPER+"""} & .dk-read.dk-clear:not(.dk-first) :is(h2,h3,p,b,span,em,small,div){color:#1b2430!important}
  & .dk-read.dk-clear:not(.dk-first) :is(h4,.dk-kick){color:#7a4a00!important;text-transform:none!important;letter-spacing:.01em!important} & .dk-read.dk-clear:not(.dk-first) .dk-row b{opacity:1!important}
  & .dk-read.dk-clear:not(.dk-first) button{background:#fffaf0!important;color:#1b2430!important;border:1px solid #c9b88e!important;border-radius:3px!important} & .dk-read.dk-clear:not(.dk-first) button:hover{background:#fff!important;border-color:#8a6a2f!important}}
"""
# smaller windows
c+="""
@media(max-width:1399px){"""+A('Economy')+""".bk-on .bk-pic::after{background:linear-gradient(90deg,#0a1220ee 0,#0a1220d9 46%,#0a1220a6 60%,#0a122040 78%,#0a122020 100%),linear-gradient(180deg,#0a122000 66%,#0c1420 100%)} """+A('Energy')+""".bk-on .economic-report{grid-template-columns:minmax(0,1fr) auto!important} @media(max-width:999px){"""+A('Energy')+""".bk-on .economic-report{grid-template-columns:minmax(0,1fr)!important} """+A('Energy')+""".bk-on .economic-report>.subnav{grid-column:1!important;justify-self:start!important}} """+A('Economy')+""".bk-on .cp-verdict-sub{max-width:580px!important}}
@media(max-width:1199px){"""+A('News')+""".bk-on .mp-nav button{font-size:14px!important;padding-inline:10px!important} """+A('News')+""".bk-on .mp-nav nav{gap:5px!important}}
@media(max-width:899px){"""+"""
"""+",".join(A(k)+".bk-on .bk-stage .bk-pic::after" for k in ['Justice','Economy','Energy','Courts','Laws'])+"""{background:linear-gradient(90deg,#0a1220e6 0,#0a1220cc 62%,#0a122066 100%),linear-gradient(180deg,#0a122000 62%,#0c1420 100%)!important}
"""+A('State')+""".bk-on{& .cp-nation.bk-report{grid-column:1/-1!important;grid-row:auto!important;margin-top:64px!important} & >header.scene{order:-4} & :is(.nation-map-panel,.c:has(>.atlas-map),.c:has(.nation-map-caption)){grid-column:1/-1!important;order:-3} & .cp-nation.bk-report{order:-2} & .nation-trend{grid-column:1/-1!important;grid-row:auto!important;width:auto!important} & .nation-atlas{grid-row:auto!important} & .cols>.stack{grid-column:1/-1!important;grid-row:auto!important;width:auto!important} & .bk-report li:nth-child(n+3)>small{white-space:normal!important}}}
"""
# One block to a page. back.js turns on only the block of the page in view, so a browser never tests Press rules on the Office (they made every draw slower).
import re
def rules(t):
    o,i,n=[],0,len(t)
    while i<n:
        if t[i].isspace(): i+=1; continue
        if t.startswith('/*',i): i=t.index('*/',i)+2; continue
        j,d,q=i,0,None
        while True:
            ch=t[j]
            if q: q=None if ch==q else q
            elif ch in '"\'': q=ch
            elif t.startswith('/*',j): j=t.index('*/',j)+1
            elif ch=='{': d+=1; h=j if d==1 else h
            elif ch=='}':
                d-=1
                if d==0: break
            j+=1
        o.append((t[i:h].strip(),t[h+1:j])); i=j+1
    return o
def commas(s):
    o,d,a=[],0,0
    for i,ch in enumerate(s):
        if ch in '([': d+=1
        elif ch in ')]': d-=1
        elif ch==',' and d==0: o.append(s[a:i].strip()); a=i+1
    return o+[s[a:].strip()]
def split(t):
    P={}
    for sel,body in rules(t):
        if sel.startswith('@media'):
            for k,v in split(body).items(): P.setdefault(k,[]).append(sel+'{'+'\n'.join(v)+'}')
        elif sel[0]=='@': P.setdefault('',[]).append(sel+'{'+body+'}')
        else:
            by={}
            for x in commas(sel):
                many=re.search(r':is\((\[data-screen="?\w+"?\],?)+\)',x)  # a rule for several pages is written out in the block of each
                for k in re.findall(r'data-screen="?(\w+)',many[0]) if many else [None]:
                    y=x.replace(many[0],f'[data-screen="{k}"]') if k else x; m=re.search(r'data-screen="(\w+)"',y); by.setdefault(m[1] if m else '',[]).append(y)
            for k,v in by.items(): P.setdefault(k,[]).append(','.join(v)+'{'+body+'}')
    return P
def write(c):
    P=split(c); out='/* The place a page stands in, across the whole window (back.js, tools/scenes/wide.js). Linked last. Written by tools/scenes/back-css.py: one block to a page, and back.js turns on only the one in view. */\n'
    out+='\n'.join(P.pop('',[]))+'\n'
    for k,v in P.items(): out+='@media all{/* '+k+' */\n'+'\n'.join(v)+'\n}\n'
    return out
open('/tmp/wk/desktop-preview/src/back.css','w').write(write(c))
