// Run the same controlled campaigns before and after the overlay on disposable copies.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'incumbent-'));
try{
 const tests=path.join(dir,'tests');
 fs.mkdirSync(tests);
 fs.cpSync(path.resolve(process.argv[2],'src'),path.join(dir,'src'),{recursive:true});
 const harness=fs.readFileSync(path.join(__dirname,'../../../tests/harness.js'),'utf8')
 .replace('document: { getElementById: el }','document: { getElementById: el, addEventListener(){}, querySelector(){return null}, documentElement:{dataset:{}} }, window: {addEventListener(){}}, location:{search:""}, URLSearchParams')
 .replace('g.run("newGame()")','g.run("render=function(){};newGame()")');
 fs.writeFileSync(path.join(tests,'harness.js'),harness);
 fs.copyFileSync(path.join(__dirname,'incumbent.test.js'),path.join(tests,'incumbent.test.js'));
 cp.execFileSync(process.execPath,['--test','tests/incumbent.test.js'],{cwd:dir,stdio:'inherit'});
}finally{fs.rmSync(dir,{recursive:true,force:true})}
