"use strict";
// Generates chamber/stories-laws.html from chamber/index.html (CHAMBER 01 and 04 entries stay untouched).
const fs=require("fs"),path=require("path"),root=path.join(__dirname,"..","..","..");
let s=fs.readFileSync(path.join(root,"chamber","index.html"),"utf8");
if(!s.includes("chamber/chamber.js"))throw new Error("chamber entry missing");
s=s.replace('<link rel="stylesheet" href="chamber/chamber.css">','<link rel="stylesheet" href="chamber/chamber.css">\n<link rel="stylesheet" href="chamber/sl.css">');
s=s.replace('<script src="chamber/chamber.js"></script>','<script src="chamber/chamber.js"></script>\n<script src="chamber/sl.js"></script>');
fs.writeFileSync(path.join(root,"chamber","stories-laws.html"),s);
console.log("wrote chamber/stories-laws.html");
