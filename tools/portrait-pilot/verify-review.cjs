const {audit}=require('./queue.cjs'),assert=require('node:assert/strict'),path=require('node:path');
const dir=path.join(process.argv[2]||'desktop-preview','assets/portraits');
const ids=require('./cast.json').map(e=>e.i);
const verdicts=require('./reviewed.json'),flags=require('./screen.json');
assert.equal(Object.keys(verdicts).length,140);
assert.equal(flags.stats.length,140);
assert.deepEqual(audit(dir,verdicts,ids),{need:[],review:[],ready:ids,blocked:[]});
for(const [name,v] of Object.entries(require('./anchors-reviewed.json')))assert.equal(verdicts[name].sha256,v.sha256);
console.log('PASS all 140 files match the reviewed paintings, 60 unchanged anchors');
