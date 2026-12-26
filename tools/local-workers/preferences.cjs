'use strict';
const fs=require('node:fs'),path=require('node:path');
function preference(hash){
 const f=path.resolve(__dirname,'../../worker-data/owner-votes.json');
 if(!fs.existsSync(f))return '';
 const votes=JSON.parse(fs.readFileSync(f,'utf8'))[hash];
 return votes>0?'Previously preferred exact image':votes<0?'Previously less preferred exact image':'';
}
module.exports=preference;
