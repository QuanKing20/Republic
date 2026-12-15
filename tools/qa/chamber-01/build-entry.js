"use strict";
// Generates chamber/index.html from the production index.html (which stays untouched).
// <base href="../"> keeps every src/ and assets/ path identical to the shipped entry point, file:// safe.
const fs=require("fs"),path=require("path"),root=path.join(__dirname,"..","..","..");
let s=fs.readFileSync(path.join(root,"index.html"),"utf8");
if(!s.includes("<head>"))throw new Error("index.html has no <head>");
s=s.replace("<head>",'<head>\n<base href="../">');
s=s.replace("</head>",'<link rel="stylesheet" href="chamber/chamber.css">\n</head>');
if(!s.includes('<script src="src/main.js"></script>'))throw new Error("main.js tag not found");
s=s.replace('<script src="src/main.js"></script>','<script src="src/main.js"></script>\n<script src="chamber/chamber.js"></script>');
fs.writeFileSync(path.join(root,"chamber","index.html"),s);
console.log("wrote chamber/index.html");
