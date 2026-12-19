// Proves the verifier can fail: each mutation must make verify.cjs exit nonzero and name the expected failure class.
const fs=require('fs'),path=require('path'),cp=require('child_process');
const out=path.resolve(process.argv[2]||'tech-ui-evidence/mutations');fs.mkdirSync(out,{recursive:true});
const base=fs.readFileSync(path.join(__dirname,'gallery.html'),'utf8');
const MUT=[
 ['control',null,null],
 ['tiny-text','.tu .tu-note{font-size:10px}','tiny'],
 ['low-contrast','.tu .tu-note{color:#5a5a5a}','contrast'],
 ['overflow','.tu-panel{min-width:1800px}','overflow'],
 ['small-target','.tu .tu-btn{min-height:22px;height:22px}','target'],
 ['clipped-text','.tu .tu-decision{height:20px;overflow:hidden}','clip'],
 ['no-focus-ring','.tu :focus-visible{outline:none!important}','keyboard'],
 ['wrong-portrait-size','.tu .tu-pt[data-size="sm"]{width:70px}','ptsize'],
 ['portrait-gap-outside-failure-state','__PTGAP__','portrait'],
 ['unnamed-control','__UNNAMED__','unnamed']];
const rows=[];
for(const [name,css,expect] of MUT){
 const d=path.join(out,name);fs.mkdirSync(d,{recursive:true});fs.copyFileSync(path.join(__dirname,'tu.css'),path.join(d,'tu.css'));
 let html=base;
 if(css==='__PTGAP__')html=html.replace('data-portrait="frame" role="img" aria-label="Portrait frame, 52 by 62, sample"','data-portrait="missing" role="img" aria-label="Portrait frame, 52 by 62, sample"');
 else if(css==='__UNNAMED__')html=html.replace('<button class="tu-btn" type="button">Secondary</button>','<button class="tu-btn" type="button"></button>');
 else if(css)html=html.replace('</head>','<style>'+css+'</style></head>');
 fs.writeFileSync(path.join(d,'gallery.html'),html);
 const r=cp.spawnSync('node',[path.join(__dirname,'verify.cjs'),path.join(d,'out')],{env:{...process.env,TU_GALLERY:path.join(d,'gallery.html'),TU_QUICK:'1'},encoding:'utf8'});
 const rec=JSON.parse(fs.readFileSync(path.join(d,'out','receipt.json'),'utf8'));
 const classes=new Set(rec.cases.flatMap(c=>c.failures));if(!rec.keyboard.allHaveOutline)classes.add('keyboard');
 const failed=r.status!==0;rows.push({mutation:name,expected:expect,exit:r.status,classes:[...classes],ok:expect===null?!failed:(failed&&classes.has(expect))});
 console.log(name,r.status,[...classes],rows.at(-1).ok)}
fs.writeFileSync(path.join(out,'mutation-receipt.json'),JSON.stringify({rows,pass:rows.every(x=>x.ok)},null,1));
process.exitCode=rows.every(x=>x.ok)?0:1;
