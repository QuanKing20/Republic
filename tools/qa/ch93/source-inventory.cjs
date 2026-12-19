'use strict';
// Existing Node's internal Acorn parser; run with --expose-internals. No dependencies installed.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),acorn=require('internal/deps/acorn/acorn/dist/acorn');
const [game,out]=process.argv.slice(2),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),files=[],functions=[],signals=[],errors=[];
const fnTypes=new Set(['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression']);
for(const name of fs.readdirSync(path.join(game,'src')).filter(n=>n.endsWith('.js')).sort()){
const src=fs.readFileSync(path.join(game,'src',name),'utf8');let ast,fc=0;try{ast=acorn.parse(src,{ecmaVersion:'latest',sourceType:'script',locations:true,allowHashBang:true});}catch(e){errors.push({name,error:String(e)});continue}
const walk=(n,parent,current)=>{if(!n||typeof n.type!=='string')return;
 if(fnTypes.has(n.type)){fc++;const nm=n.id?.name||parent?.id?.name||parent?.key?.name||parent?.left?.name||'(anonymous)';const f={file:name,name:nm,start:n.start,end:n.end,line:n.loc.start.line,endLine:n.loc.end.line,branches:0,signals:[]};functions.push(f);current=f;}
 const signal=(type)=>{const x={file:name,line:n.loc.start.line,type,fn:current?.name||null};signals.push(x);current?.signals.push(type)};
 if(current&&['IfStatement','ConditionalExpression','SwitchCase','ForStatement','WhileStatement','ForInStatement','ForOfStatement','CatchClause','LogicalExpression'].includes(n.type))current.branches++;
 if(n.type==='CatchClause'&&n.body.body.length===0)signal('empty-catch');
 if(n.type==='MemberExpression'&&!n.computed&&n.object?.name==='Math'&&n.property.name==='random')signal('math-random');
 if(n.type==='MemberExpression'&&['localStorage','sessionStorage'].includes(n.object?.name))signal('raw-storage');
 if(n.type==='AssignmentExpression'&&n.left.type==='MemberExpression'&&n.left.property?.name==='innerHTML')signal('html-insertion');
 if(n.type==='CallExpression'&&n.callee?.name==='eval')signal('eval');
 for(const k of Object.keys(n)){if(k==='loc'||k==='start'||k==='end')continue;const v=n[k];if(Array.isArray(v))v.forEach(x=>walk(x,n,current));else if(v&&typeof v.type==='string')walk(v,n,current)}
};walk(ast,null,null);files.push({name,sha256:sha(src),lines:src.split('\n').length,bytes:Buffer.byteLength(src),functions:fc})
}
const rec={node:process.version,parser:acorn.version,files,functions,signals,errors};fs.writeFileSync(out,JSON.stringify(rec));console.log(JSON.stringify({files:files.length,functions:functions.length,lines:files.reduce((a,b)=>a+b.lines,0),signals:signals.reduce((a,b)=>(a[b.type]=(a[b.type]||0)+1,a),{}),errors},null,2));
