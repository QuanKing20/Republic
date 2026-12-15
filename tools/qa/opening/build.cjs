"use strict";
// Build a sibling playtest without changing the standalone distribution or its entry point.
const fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"../../..");
const source=path.join(root,"dist/Republic"),dest=path.join(root,"dist/FirstImpressions");
if(!fs.existsSync(path.join(source,"index.html")))throw Error("Run node tools/package.js first");
if(fs.existsSync(dest))throw Error("Choose a clean build directory. dist/FirstImpressions already exists.");
const html=fs.readFileSync(path.join(source,"index.html"),"utf8");
const script='<script src="src/menu.js"></script>',meta='<meta name="color-scheme"';
for(const anchor of [script,meta])if(html.split(anchor).length!==2)throw Error("Check preview insertion point");
fs.cpSync(source,dest,{recursive:true});
for(const f of ["opening.js","opening.css"])fs.copyFileSync(path.join(__dirname,f),path.join(dest,"src",f));
fs.writeFileSync(path.join(dest,"index.html"),html
 .replace(meta,'<link rel="stylesheet" href="src/opening.css">\r\n'+meta)
 .replace(script,script+'\r\n<script src="src/opening.js"></script>'));
console.log(dest);
