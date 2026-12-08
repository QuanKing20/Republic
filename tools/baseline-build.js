// Regenerates the data table inside src/baseline.js from docs/research/baseline-law-data.json.
// Run: node tools/baseline-build.js        (tests/baseline-law.test.js fails if the table is stale)
const fs=require("fs"),path=require("path"),root=path.join(__dirname,".."),J=JSON.parse(fs.readFileSync(path.join(root,"docs/research/baseline-law-data.json"),"utf8")).states;
const K={none:"n",capgains:"c",flat:"f",graduated:"g"};
const rows=Object.keys(J).sort().map(id=>{const s=J[id],i=s.inc;return`${id}:${JSON.stringify([K[i.kind],i.brackets.map(b=>[b[0],b[1]]),i.stdDeduction,s.corpTop,s.salesState,s.propEffective,s.minWageState])}`});
const table="// BEGIN-TABLE\nconst BLD={\n"+rows.join(",\n")+"\n};\n// END-TABLE";
const f=path.join(root,"src/baseline.js"),t=fs.readFileSync(f,"utf8");
const n=t.replace(/\/\/ BEGIN-TABLE[\s\S]*\/\/ END-TABLE/,()=>table);fs.writeFileSync(f,n);console.log("table rows:",rows.length);
