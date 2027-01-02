"use strict";
// Pictures for character creation in the poster style: flat shapes in the same four tones and ground as the portraits (PP_PAL, posters.js), drawn here as SVG.
// Every picture takes its colors from --t0 (dark) to --t3 (cream) and --t4 (ground), so it changes with the party. Generic places, no real building, shop or union is shown.
const PA_R=(x,y,w,h,t,r)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}"${r?` rx="${r}"`:""} fill="var(--t${t})"/>`;
const PA_C=(x,y,r,t)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="var(--t${t})"/>`;
const PA_P=(d,t)=>`<path d="${d}" fill="var(--t${t})"/>`;
const PA_L=(d,t,w)=>`<path d="${d}" fill="none" stroke="var(--t${t})" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
// Lettering always fills the same width (w), whatever font the computer has, so it can never run off its sign.
const PA_T=(x,y,s,t,txt,w,it)=>`<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle" textLength="${w}" lengthAdjust="spacingAndGlyphs" font-family="var(--serif)" ${it?'font-style="italic"':'font-weight="700"'} fill="var(--t${t})">${txt}</text>`;
const PA_N=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join("");
const PA_ART={
 // a classroom: board, globe, books and an apple
 teacher:()=>PA_R(0,0,240,150,4)+PA_R(14,8,212,96,1)+PA_R(20,14,200,82,0)+PA_T(120,52,29,3,"We the People",148,1)+PA_L("M78 63q28 4 56 1t54-2",2,1.6)+PA_L("M80 78h24M112 78h22M142 78h30",1,2.4)
  +PA_R(28,96,184,5,2)+PA_R(150,93,20,3,3)+PA_R(0,122,240,28,1)+PA_R(0,122,240,4,2)
  +PA_R(26,112,66,10,0)+PA_R(30,103,58,9,3)+PA_R(30,105,58,2,2)+PA_R(27,94,60,9,1)+PA_R(33,96,8,5,3)
  +PA_P("M57 93c-13 2-18-20-7-23 4-1 6 1 8 1s5-2 9-1c11 4 5 25-7 23-1 0-2-1-3 0z",1)+PA_P("M50 74c-4 3-4 9-2 12 1-5 2-9 5-12z",3)+PA_L("M58 71q0-5 3-8",3,1.8)+PA_P("M61 67q5-7 12-4-4 6-12 4z",2)
  +PA_L("M196 122v-7",0,4)+PA_R(182,117,28,5,0,2)+PA_C(196,92,22,2)+PA_P("M180 80q10-10 20-8 2 8-6 10t-2 10-10 2q-6-6-2-14zM204 88q10-2 12 4 0 10-8 14-8-6-4-18z",0)+PA_L("M214 72a27 27 0 0 1-30 45",0,2.6),
 // a march: hard hats and hand-lettered signs against the sun
 organizer:()=>PA_R(0,0,240,150,4)+PA_C(120,96,40,3)+PA_N(13,i=>{const a=Math.PI*(1+i/12),b=.075,q=(r,t)=>(120+r*Math.cos(t)).toFixed(1)+" "+(96+r*Math.sin(t)).toFixed(1);return PA_P(`M${q(50,a-b)}L${q(190,a-b)}L${q(190,a+b)}L${q(50,a+b)}z`,3)})
  +PA_R(40,40,5,90,0)+PA_R(196,44,5,90,0)+PA_R(92,30,5,100,0)+PA_R(143,30,5,100,0)
  +`<g transform="rotate(-6 60 38)">${PA_R(28,18,66,40,1)}${PA_T(55,36,15,3,"FAIR",34)}${PA_T(55,52,15,3,"PAY",27)}</g><g transform="rotate(5 187 42)">${PA_R(150,24,70,38,1)}${PA_T(189,48,14,3,"SAFETY",42)}</g>`+PA_R(78,8,84,42,0)+PA_T(120,37,23,3,"UNION",70)
  +PA_N(5,i=>{const x=16+i*52,y=102+(i%2)*6,f=i%2?1:2;return PA_P(`M${x-27} 150q1-20 20-22l7-1 7 1q19 2 20 22z`,0)+PA_R(x-5,y+14,10,13,f)+PA_P(`M${x-11} ${y+5}h22v6q0 11-11 11t-11-11z`,f)+PA_P(`M${x-15} ${y+4}q1-18 15-18t15 18z`,i%2?0:1)+PA_R(x-18,y+3,36,4,0,2)+PA_R(x-2,y-14,4,12,2)})+[[101,136,94.500],[139,136,145.500],[49,142,42.500],[191,142,198.500]].map(([a,b,c])=>PA_L(`M${a} ${b}L${c} 113`,0,10)+PA_C(c,110,5.500,2)).join(""),
 // a corner shop on Main Street
 owner:()=>PA_R(0,0,240,150,4)+PA_R(14,10,212,140,1)+PA_R(8,6,224,8,0)+PA_R(30,18,180,22,0)+PA_T(120,35,16,3,"MAIN STREET MARKET",164)
  +PA_R(28,66,112,62,0)+PA_R(32,70,104,54,2)+PA_P("M32 124v-54h38l-26 54z",3)+PA_R(158,66,50,84,0)+PA_R(163,71,40,74,2)+PA_P("M163 145V71h18l-12 74z",3)+PA_C(198,112,2.6,0)
  +PA_R(166,88,34,15,1,2)+PA_T(183,99.5,11,3,"OPEN",26)
  +PA_R(38,110,94,4,0)+PA_N(5,i=>PA_C(46+i*8,106,4.4,i%2?1:0))+PA_N(3,i=>PA_R(88+i*14,92+i%2*4,10,18-i%2*4,i%2?0:1,1))+PA_L("M46 70v14M84 70v10M120 70v14",0,1.4)+PA_P("M40 90l6-7 6 7zM78 86l6-7 6 7zM114 90l6-7 6 7z",1)
  +PA_N(10,i=>PA_P(`M${20+i*20} 44h20v18a10 9 0 0 1-20 0z`,i%2?3:0))+PA_R(18,42,204,5,0)+PA_R(28,128,112,22,0)+PA_R(0,146,240,4,0),
 // towers going up, and a crane
 broker:()=>PA_R(0,0,240,150,4)+PA_C(172,58,38,3)+PA_R(0,70,34,80,2)+PA_R(38,48,40,102,1)+PA_N(8,r=>PA_N(3,c=>PA_R(44+c*11,56+r*11,6,6,(r*c+r)%4===1?3:0)))+PA_N(6,r=>PA_N(2,c=>PA_R(7+c*13,78+r*11,7,6,0)))
  +PA_R(204,88,36,62,1)+PA_N(5,r=>PA_N(2,c=>PA_R(210+c*13,95+r*11,7,6,r%2?3:0)))
  +PA_N(5,i=>PA_R(98,66+i*18,72,4,0))+PA_N(4,i=>PA_R(98+i*22.6,62,4,88,0))+PA_R(102,124,18.6,14,2)+PA_R(125,142,18.6,8,2)+PA_R(102,142,18.6,8,1)+PA_L("M102 120l18-14M125 102l18-14",1,2)
  +PA_R(84,12,7,138,0)+PA_L("M84 24l7 9-7 9 7 9-7 9 7 9-7 9 7 9-7 9 7 9-7 9 7 9-7 9",4,1.5)+PA_R(56,18,150,5,0)+PA_P("M87 2l4 16h-8z",0)+PA_L("M87 4L60 19M87 4l108 15",0,1.6)+PA_R(56,18,16,14,0)+PA_L("M152 23v22M140 50l12-6 12 6",0,1.5)+PA_R(136,49,32,5,1),
 // a plant with a saw-tooth roof, two stacks and a loading door
 factory:()=>PA_R(0,0,240,150,4)+PA_C(196,40,22,3)+PA_P("M0 104q60-26 120-8t120-6v60H0z",2)+PA_R(52,24,14,60,0)+PA_R(80,34,14,50,0)+PA_R(50,20,18,7,1)+PA_R(78,30,18,7,1)+PA_P("M59 16q-10-12 6-14q16 0 26-2v8q-12 0-16 4q-6 6-16 4z",3)
  +PA_P("M28 134V78l32-20v20l32-20v20l32-20v20l32-20v76z",1)+PA_N(4,i=>PA_P(`M${32+i*32} 78l24-15v15z`,3))+PA_R(156,70,60,64,0)+PA_R(150,65,72,7,1)+PA_R(170,92,32,42,2)+PA_N(4,i=>PA_R(170,98+i*9,32,2,0))+PA_N(4,i=>PA_R(36+i*29,92,19,16,(i+1)%3?3:0))+PA_N(4,i=>PA_R(44.5+i*29,92,2,16,1))+PA_R(66,116,20,18,0)+PA_R(100,116,20,18,0)
  +PA_R(0,134,240,16,0)+PA_N(5,i=>PA_R(14+i*48,141,24,2.5,3)),
 // a suspension bridge over water, with works on the deck
 bridge:()=>PA_R(0,0,240,150,4)+PA_C(120,54,30,3)+PA_P("M0 96q40-18 84-6t84-2t72-4v66H0z",2)+PA_L("M-10 60Q32 96 66 24Q120 122 174 24Q208 96 250 60",0,3.4)+PA_N(6,i=>PA_L(`M${80+i*16} ${[50,63,71.5,71.5,63,50][i]}V92`,0,1.5))+PA_N(3,i=>PA_L(`M${14+i*15} ${[74,72,61][i]}V92M${226-i*15} ${[74,72,61][i]}V92`,0,1.5))
  +PA_R(59,16,14,112,1)+PA_R(167,16,14,112,1)+PA_R(56,12,20,6,0)+PA_R(164,12,20,6,0)+PA_R(63,40,6,14,3)+PA_R(171,40,6,14,3)+PA_R(63,62,6,14,3)+PA_R(171,62,6,14,3)+PA_R(0,90,240,9,0)+PA_R(0,93,240,1.6,3)+PA_R(54,122,24,12,0)+PA_R(162,122,24,12,0)
  +PA_L("M98 99l5 7-5 6 6 8",1,2)+PA_P("M102 90l9-17 9 17z",3)+PA_P("M107 80.6h8l2 4h-12z",0)+PA_P("M124 90l9-17 9 17z",3)+PA_P("M129 80.6h8l2 4h-12z",0)+PA_R(0,130,240,20,1)+PA_N(4,i=>PA_L(`M${12+i*62} ${138+i%2*5}q8-5 16 0t16 0`,3,2)),
 // a concrete dam between two hills: the lake behind it, water through one gate and a crack in the wall
 dam:()=>PA_R(0,0,240,150,4)+PA_C(120,30,16,3)+PA_P("M0 46q30-26 62-14t58 8t58-10t62 14v106H0z",2)+PA_R(30,56,180,30,2)+PA_N(3,i=>PA_L(`M${50+i*46} ${62+i%2*6}q8-4 16 0t16 0`,3,2))+PA_P("M44 72h152l-20 60H64z",0)+PA_P("M48 78h144l-16 52H64z",3)
  +PA_N(4,i=>PA_L(`M${77+i*28.700} 80v50`,1,1.4))+PA_R(42,68,156,8,0)+PA_R(42,68,156,2.4,3)+PA_R(108,84,24,46,0)+PA_P("M111 87h18l4 46h-26z",4)+PA_L("M116 90v40M122 90v40",2,2)+PA_L("M160 80l-5 10 7 8-6 10 5 8",0,2.6)+PA_P("M0 62l44 10 22 62H0zM240 62l-44 10-22 62h66z",1)+PA_R(0,130,240,20,0)+PA_N(4,i=>PA_L(`M${14+i*60} ${138+i%2*5}q8-5 16 0t16 0`,2,2)),
 // a levee: the river stands high on one side, houses stand lower on the other, sandbags on a crack
 levee:()=>PA_R(0,0,240,150,4)+PA_C(158,30,16,3)+PA_R(0,70,110,80,1)+PA_N(4,i=>PA_L(`M${2+i%2*12} ${84+i*17}q8-5 16 0t16 0t16 0t16 0`,3,2.2))+PA_R(0,68,92,3.6,3)+PA_R(120,124,120,26,2)
  +PA_P("M60 150L86 60h20l46 72v18z",0)+PA_P("M69 150L90 66h13l43 68v16z",2)+PA_R(84,57,24,6,3)+PA_L("M100 78l7 10-4 8 10 10 2 10",0,2.6)+PA_N(3,i=>PA_R(98+i*13,130,12,7,3,3.500))+PA_N(2,i=>PA_R(104+i*13,122,12,7,3,3.500))
  +PA_N(3,i=>{const x=146+i*30;return PA_R(x,106,20,20,3)+PA_P(`M${x-4} 107l14-13 14 13z`,0)+PA_R(x+7,114,6,12,1)})+PA_R(140,126,100,3.4,0),
 // a street at night: one lamp, lit doors, a patrol car at the curb
 night:()=>PA_R(0,0,240,150,0)+PA_C(206,26,11,3)+PA_C(201,23,10,0)+PA_N(3,i=>{const x=[8,74,176][i],h=[64,80,58][i];return PA_R(x,112-h,56,h,1)+PA_P(`M${x-5} ${112-h}l33-20 33 20z`,2)+PA_R(x+10,112-h+16,12,14,i==1?3:0)+PA_R(x+33,112-h+16,12,14,i==1?0:3)+PA_R(x+21,86,14,26,i==2?3:0)})
  +PA_P("M150 38l-34 84h68z",2)+PA_R(148,36,4,86,4)+PA_R(140,30,20,8,4)+PA_R(0,112,240,6,2)+PA_R(0,118,240,32,1)+PA_P("M26 128l10-16h40l14 16h14v14H14v-14z",3)+PA_P("M39 116h16v11H33zM59 116h15l9 11H59z",0)+PA_R(50,106,14,6,2)+PA_C(34,142,8,0)+PA_C(84,142,8,0)+PA_C(34,142,3,4)+PA_C(84,142,3,4)+PA_N(3,i=>PA_R(122+i*40,133,22,4,3)),
 // an open road to the hills, two signs and no names on them
 road:()=>PA_R(0,0,240,150,4)+PA_C(120,46,24,3)+PA_P("M0 70l44-30 36 24 40-34 46 36 32-20 42 26v78H0z",2)+PA_P("M0 86q60-18 120-4t120-6v74H0z",1)+PA_P("M112 84h16l64 66H48z",0)+PA_N(4,i=>PA_P(`M${119-i*1.2} ${90+i*14}h${2+i*2.4}l${1+i*.4} ${7+i}h-${4+i*3}z`,3))+PA_R(36,62,4,56,0)+PA_P("M18 62h44l10 9-10 9H18z",3)+PA_P("M62 86H26l-10 8 10 8h36z",3)+PA_N(4,i=>PA_R([182,200,214,228][i],[92,98,104,112][i],3,[14,18,22,28][i],3)),
 // a hospital, its emergency entrance and an ambulance
 nurse:()=>PA_R(0,0,240,150,4)+PA_R(26,40,188,96,2)+PA_R(92,10,56,126,3)+PA_R(88,6,64,6,0)+PA_R(22,36,66,6,0)+PA_R(152,36,66,6,0)
  +PA_C(120,38,20,1)+PA_P("M115 26h10v7h7v10h-7v7h-10v-7h-7V33h7z",3)+PA_N(3,r=>PA_N(4,c=>PA_R(32+c*14,50+r*18,9,11,(r+c)%3?0:3)+PA_R(157+c*14,50+r*18,9,11,(r*2+c)%3?0:3)))
  +PA_R(96,68,48,14,1)+PA_T(120,78.5,10,3,"HOSPITAL",42)+PA_R(100,88,40,48,0)+PA_R(104,92,15,44,2)+PA_R(121,92,15,44,2)+PA_R(0,134,240,16,0)+PA_N(6,i=>PA_R(8+i*42,142,22,2,2))
  +PA_P("M150 134v-38h52l18 18v20z",3)+PA_R(150,112,70,7,1)+PA_P("M196 101h5l12 12h-17z",0)+PA_R(182,91,10,5,1,2)+PA_P("M166 98h6v4h4v6h-4v4h-6v-4h-4v-6h4z",1)+PA_C(166,135,8,0)+PA_C(166,135,3,2)+PA_C(206,135,8,0)+PA_C(206,135,3,2),
 // an adding machine, a ledger and a pencil
 cpa:()=>PA_R(0,0,240,150,4)+PA_P("M0 96h240v54H0z",1)+PA_P("M6 58l92-10 14 92H8z",3)+PA_P("M6 58l92-10 2 12-93 10z",0)+PA_L("M9 80l93-7M9 91l95-6M9 102l97-6M9 113l98-6M9 124l100-6M9 135l101-6",2,1.4)+PA_L("M40 68l2 71M72 64l8 73",1,1.8)
  +PA_L("M16 77h14M16 88h18M16 99h12M50 74h13M51 85h15M52 96h11M52 107h15M82 71h11M83 82h14M85 93h10",0,2.4)
  +PA_P("M142 60V10q0-8 9-8h50q9 0 9 8v50z",3)+PA_L("M178 12h22M184 21h16M174 30h26M181 39h19",1,3)+PA_L("M160 46h40",0,1.6)+PA_L("M172 52h28",0,3.6)
  +PA_P("M130 58h92l10 88H120z",0)+PA_R(138,64,76,14,2,2)+PA_L("M186 71h20",0,3.4)+PA_N(4,r=>PA_N(5,c=>PA_R(135+c*16.5-r*.8,84+r*14.5,12.5,10,c===4?1:r===3&&c>2?2:3,2)))
  +`<g transform="rotate(-32 66 120)">${PA_R(24,115,74,9,1)}${PA_R(24,115,8,9,0)}${PA_R(32,115,5,9,2)}${PA_P("M98 115l16 4.5-16 4.5z",2)}${PA_P("M107.500 117.670l6.500 1.830-6.500 1.830z",0)}</g>`,
 // an apartment house with a banner in the windows
 advocate:()=>PA_R(0,0,240,150,4)+PA_C(214,28,20,3)+PA_R(0,56,40,94,2)+PA_R(200,72,40,78,2)+PA_R(36,10,168,140,1)+PA_R(30,5,180,8,0)
  +PA_N(9,r=>PA_L(`M${40+r%2*8} ${22+r*15}h10M${104+r%3*4} ${22+r*15}h8M${182-r%2*8} ${22+r*15}h12`,0,1))
  +PA_N(3,r=>PA_N(4,c=>{const x=r===2?[46,74,145,173][c]:50+c*39,y=20+r*39;return r===1?"":PA_R(x-2,y-2,24,29,0)+PA_R(x,y,20,25,(r+c)%3===1?2:3)+PA_R(x+9,y,2,25,0)+PA_R(x,y+11,20,2,0)+PA_R(x-3,y+26,26,3,2)}))
  +PA_P("M46 56h148v25q-37 7-74 2t-74 0z",3)+PA_T(120,75,17,0,"TENANTS UNION",128)+PA_C(50,60,1.8,0)+PA_C(190,60,1.8,0)
  +PA_R(102,96,36,54,0)+PA_R(107,101,26,49,2)+PA_R(111,105,18,16,3)+PA_C(128,130,2,0)+PA_R(94,140,52,5,3)+PA_R(88,145,64,5,2)+PA_P("M51 98q2-9 5-1 4-8 5 1zM176 98q2-9 5-1 4-8 5 1z",0),
 // a legislative chamber: the rostrum, two flags and curved rows of desks
 office:()=>PA_R(0,0,240,150,1)+PA_P("M0 0h240v20Q120-12 0 20z",0)+PA_N(4,i=>{const x=[18,58,164,204][i];return PA_R(x,20,18,62,2)+PA_R(x-4,16,26,6,3)+PA_R(x-4,78,26,6,3)})
  +PA_P("M88 84V46a32 32 0 0 1 64 0v38z",3)+PA_P("M93 84V47a27 27 0 0 1 54 0v37z",4)+PA_L("M120 20v46M93 50h54",1,2.4)
  +PA_R(0,84,240,66,2)+PA_P("M84 64h72l6 34H78z",0)+PA_R(80,60,80,7,3,1)+PA_C(120,82,10,3)+PA_P("M120 74.500l2.300 5 5.400.5-4.100 3.600 1.300 5.400-4.900-2.900-4.900 2.900 1.300-5.400-4.100-3.600 5.400-.5z",1)
  +PA_L("M36 124Q120 96 204 124",0,13)+PA_L("M36 118.500Q120 90.500 204 118.500",3,3)+PA_L("M-4 156Q120 108 244 156",0,15)+PA_L("M-4 149.500Q120 101.500 244 149.500",3,3.200),
 // a meeting table seen from its near end: a tall window, high-backed chairs down both sides, a folder at each place
 table:()=>PA_R(0,0,240,150,1)+PA_R(0,0,240,8,0)+PA_R(94,14,52,54,0)+PA_R(98,18,20,46,4)+PA_R(122,18,20,46,4)+PA_P("M84 12h14q2 34-12 58h-6zM156 12h-14q-2 34 12 58h6z",2)+PA_R(18,18,46,34,3)+PA_R(22,22,38,26,2)+PA_R(176,18,46,34,3)+PA_R(180,22,38,26,2)+PA_R(0,72,240,78,2)
  +PA_N(3,i=>{const w=15+i*6,h=26+i*9,y=60+i*20,x=88-i*17;return PA_R(x-w,y,w,h,0,5)+PA_R(x-w+3,y+4,w-6,h-12,1,3)+PA_R(240-x,y,w,h,0,5)+PA_R(243-x,y+4,w-6,h-12,1,3)})
  +PA_P("M98 76h44l46 74H52z",0)+PA_P("M101 79h38l41 71H60z",3)+PA_P("M110 84h20l3 10h-26zM104 104h32l5 16H99z",1)+PA_R(116,87,8,1.6,3)+PA_R(112,109,16,2.4,3),
 // a lectern with two microphones, curtains behind it and rows of listeners in front
 podium:()=>PA_R(0,0,240,150,1)+PA_N(9,i=>PA_R(i*28,0,13,112,i>2&&i<6?2:0))+PA_R(66,0,108,112,4)+PA_R(62,0,5,112,3)+PA_R(173,0,5,112,3)+PA_R(0,108,240,42,0)
  +PA_P("M84 48h72l-6 14H90z",3)+PA_P("M92 62h56l-6 58H98z",2)+PA_P("M98 68h44l-4.600 44h-34.8z",0)+PA_P("M120 76l3.700 8.500 9.200.8-7 6 2.100 9-8-4.800-8 4.800 2.100-9-7-6 9.200-.8z",3)+PA_L("M108 48q-2-14 6-20M132 48q2-14-6-20",0,2.6)+PA_R(109,20,8,12,0,4)+PA_R(123,20,8,12,0,4)
  +PA_N(7,i=>PA_P(`M${-8+i*40} 150q0-17 13-20v-5q-6-4-6-12 0-11 10-11t10 11q0 8-6 12v5q13 3 13 20z`,1)+(i%2?PA_P(`M${-1+i*40} 128q-3-27 10-27t10 27l-4-2v-12h-12v12z`,1):""))+PA_N(6,i=>PA_P(`M${8+i*42} 158q0-17 15-20v-5q-7-4-7-13 0-12 11-12t11 12q0 9-7 13v5q15 3 15 20z`,2)+PA_P(`M${27+i*42} 108q11 0 11 12 0 9-7 13v5q15 3 15 20h-9q0-15-10-18v-8q5-4 5-12t-5-12z`,3)),
 // an order on a desk: a title, lines of text, a seal and a pen beside the line for a signature
 order:()=>PA_R(0,0,240,150,2)+PA_N(4,i=>PA_R(0,30+i*34,240,2,1))+PA_P("M66 12h108v132H66z",0)+PA_P("M62 8h108v132H62z",3)+PA_R(82,20,68,7,0)+PA_R(94,31,44,3,1)+PA_N(6,i=>PA_R(74,44+i*9,i%3===2?62:84,3.4,1))+PA_L("M108 124h52",0,2)
  +PA_L("M111 119q6-14 9-2t8-5 6 4 9-7 8 6",0,2.4)+PA_C(86,119,11,1)+PA_C(86,119,7.5,3)+PA_C(86,119,4.5,1)+PA_P("M81 128l-3 12 6-4 2 4 2-4 6 4-3-12z",1)+PA_L("M153 114l27-38",0,8)+PA_L("M156 109l22-31",4,2.6)+PA_P("M149 120l2-9 6 4z",0),
 // an organizer's table: a banner, sign-up sheets, buttons and a megaphone
 stump:()=>PA_R(0,0,240,150,4)+PA_R(0,58,30,60,2)+PA_R(34,44,26,74,2)+PA_R(176,50,30,68,2)+PA_R(210,38,30,80,2)+PA_R(0,116,240,34,2)
  +PA_R(74,8,5,96,0)+PA_R(161,8,5,96,0)+PA_P("M73 10h94v42q-23 6-47 1t-47 0z",1)+PA_T(120,29,15,3,"VOLUNTEER",82)+PA_T(120,47,16,3,"HERE",46)
  +PA_C(92,74,10,0)+PA_P("M72 104q2-20 20-20t20 20z",0)+PA_P("M82 71q0-9 10-9t10 9l7 2H84z",3)+PA_C(146,72,10,1)+PA_P("M126 104q2-21 20-21t20 21z",1)+PA_P("M135 74q-2-14 11-14t11 14q-3-7-11-7t-11 7z",0)
  +PA_R(24,102,192,7,3)+PA_P("M30 109h180l-5 32q-43 5-85 0t-85 0z",0)+PA_P("M120 113l5 10 11 1.5-8 7.7 2 11-10-5-10 5 2-11-8-7.7 11-1.500z",3)
  +`<g transform="rotate(-8 66 97)">${PA_R(48,92,32,10,1,1)}${PA_R(51,90,26,9,3)}${PA_L("M54 93h18M54 96h13",0,1.2)}</g>`+PA_L("M84 99l22 3",0,6)+PA_L("M154 99l-18 3",1,6)+PA_R(108,97,24,6,3)+PA_L("M111 100h14",0,1.400)+PA_P("M178 86h16l-2 17h-12z",3)+PA_R(178,90,16,5,1)+PA_L("M194 90q7 0 5 6-1 3-6 2",3,2),
 // a private citizen's house at the end of the day
 porch:()=>PA_R(0,0,240,150,4)+PA_C(44,52,26,3)+PA_P("M0 98q40-22 90-8t150-10v70H0z",2)+PA_P("M0 124q90-14 240-4v30H0z",1)
  +PA_R(204,70,7,56,0)+PA_C(208,56,24,1)+PA_C(222,68,16,1)+PA_C(196,68,14,0)
  +PA_R(82,60,100,66,3)+PA_P("M72 64l60-42 60 42z",0)+PA_P("M112 60l20-16 20 16z",1)+PA_R(125,49,14,10,3)+PA_R(158,24,12,26,1)+PA_R(156,21,16,5,0)
  +PA_R(92,74,26,26,0)+PA_R(95,77,20,20,2)+PA_L("M105 77v20M95 87h20",0,2)+PA_R(146,74,26,26,0)+PA_R(149,77,20,20,2)+PA_L("M159 77v20M149 87h20",0,2)+PA_R(123,82,18,42,0)+PA_R(126,85,12,16,2)+PA_C(137,107,1.5,3)
  +PA_R(76,100,112,4,1)+PA_N(4,i=>PA_R(78+i*35,100,4,26,1))+PA_R(76,122,112,5,0)+PA_P("M120 127h24l14 23h-52z",3)+PA_R(44,112,4,26,0)+PA_P("M36 112v-7q0-6 6-6h14v13z",0)+PA_R(54,95,2.5,9,3)
};
/* In a tall frame the sides of a print are cut off: long lettering is drawn small enough to stay whole. */
const paTall=k=>paArt(k).replace(/font-size="([\d.]+)"([^>]*?)textLength="([\d.]+)"/g,(x,s,m,w)=>+w>112?`font-size="${(+s*112/w).toFixed(1)}"${m}textLength="112"`:x);
const paArt=(k,label)=>PA_ART[k]?`<svg class="pa" viewBox="0 0 240 150" preserveAspectRatio="xMidYMin slice" ${label?`role="img" aria-label="${label}"`:'aria-hidden="true"'}>${PA_ART[k]()}</svg>`:"";
const paVars=p=>(PP_PAL[p]||PP_U).map((c,i)=>`--t${i}:${c}`).join(";");
