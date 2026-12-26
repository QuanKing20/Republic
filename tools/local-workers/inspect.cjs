'use strict';
const fs=require('node:fs'),path=require('node:path');
const {browser}=require('./worker.cjs'),{run}=require('./sweep.cjs'),{report}=require('./critique.cjs');
async function main([root,out,previous]){
 if(!root||!out||fs.existsSync(out))throw Error('Supply desktop-preview, a new output folder and optionally an earlier report directory');
 const baseline=previous?JSON.parse(fs.readFileSync(path.join(previous,'inspection.json'))).rows:null;
 const result=await run(path.resolve(root),path.resolve(out),browser());
 console.log(await report(result,out,true,baseline));
}
main(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1});
