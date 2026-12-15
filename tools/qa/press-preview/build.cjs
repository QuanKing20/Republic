"use strict";
const fs=require("node:fs"),path=require("node:path");
const {load}=require("../../../tests/harness");
const root=path.resolve(__dirname,"../../.."),base=path.join(root,"dist/Republic"),out=path.join(root,"dist/Press");
const html=fs.readFileSync(path.join(base,"index.html"),"utf8");
if(fs.existsSync(out))throw Error("Build into a fresh dist/Press directory");
for(const token of ["</head>","</body>"])if(html.split(token).length!==2)throw Error("Check preview insertion points");
fs.cpSync(base,out,{recursive:true});
for(const f of ["media.js","media.css"])fs.copyFileSync(path.join(__dirname,f),path.join(out,f));
const preview=html.replace("</head>",'<link rel="stylesheet" href="media.css"></head>').replace("</body>",'<script src="media.js"></script></body>');
fs.writeFileSync(path.join(out,"index.html"),preview);
// A real save from the unmodified simulation. No injected stories or poll figures.
const g=load();
g.run('render=function(){};newGame({st:"OH",pt:"D",sd:42,nm:"Jordan Brooks",ix:-45})');
g.run("for(let i=0;i<12;i++){tick(1);if(G.en&&!G.en.seen){enSkip();enClose()}}");
const saved=g.run("saveText()");
fs.writeFileSync(path.join(out,"sample.js"),'"use strict";\nif(!loadText('+JSON.stringify(saved)+'))throw Error("Sample load failed");\nMN.on=0;tab="News";render();\n');
fs.writeFileSync(path.join(out,"sample.html"),preview.replace("</body>",'<script src="sample.js"></script></body>'));
console.log(out);
