const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

async function main() {
  const repo = path.resolve(process.argv[2] || '.');
  const out = path.resolve(process.argv[3] || 'portrait-visual-evidence');
  const docs = path.join(repo, 'docs/portrait-refinement');
  const manifest = JSON.parse(fs.readFileSync(path.join(docs, 'manifest-574.json')));
  const repairs = JSON.parse(fs.readFileSync(path.join(docs, 'repairs.json')));
  fs.mkdirSync(out, {recursive:true});
  let complete = fs.readFileSync(path.join(docs, 'compare.html'), 'utf8');
  complete = complete.replace(/src="([^"]+)"/g, (_match, relative) => {
    const bytes = fs.readFileSync(path.resolve(docs, relative));
    return 'src="data:image/webp;base64,' + bytes.toString('base64') + '"';
  });
  const completePath = path.join(out, 'Republic-Portrait-Refinement-Gallery.html');
  fs.writeFileSync(completePath, complete);
  const selected = ['new09', 'cast095'].map(id => repairs.changes.find(x => x.id === id)).filter(Boolean);
  let html = '<!doctype html><html lang="en"><meta charset="utf-8"><title>Republic portrait refinement</title><style>body{margin:0;padding:30px;background:#111820;color:#ece6d7;font:18px system-ui}h1{margin:0 0 8px;font-size:34px}p{color:#bfccd6;max-width:1350px;line-height:1.5;margin:8px 0 20px}h2{font-size:21px;margin:26px 0 12px}.row{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}figure{margin:0;background:#0b1118;border:1px solid #394857;padding:10px}figure.repaired{border-color:#d0ae6a}img{display:block;width:100%;height:370px;object-fit:contain}figcaption{font-size:17px;font-weight:650;padding:10px 3px 3px}.detail{font-size:14px;color:#b4c0cc;padding:2px 3px 5px}.foot{font-size:14px;margin-top:22px}</style><h1>Republic · Portrait refinement</h1><p>The original intermediate stages looked older than their next portraits. These repairs preserve the character while restoring a more coherent progression. Actual source paintings are shown at equal display size.</p>';
  for (const change of selected) {
    const family = manifest.families.find(x => x.id === change.id);
    const index = family.stages.findIndex(x => x.file === change.path);
    const previous = family.stages[index-1], next = family.stages[index+1];
    const entries = [
      {file:path.join(repo, 'desktop-preview', previous.file), label:previous.ageBand+' · existing', detail:'Unchanged younger reference'},
      {file:path.join(docs, 'originals', path.basename(change.path)), label:change.ageBand+' · BEFORE', detail:'Original intermediate painting'},
      {file:path.join(docs, 'candidates', path.basename(change.path)), label:change.ageBand+' · AFTER', detail:'Reviewed replacement', repaired:true},
      {file:path.join(repo, 'desktop-preview', next.file), label:next.ageBand+' · existing', detail:'Unchanged older reference'}
    ];
    html += '<h2>'+change.id+' · '+(change.id==='cast095'?'Eye and lower-face continuity':'Intermediate-age continuity')+'</h2><div class="row">';
    for (const item of entries) html += '<figure'+(item.repaired?' class="repaired"':'')+'><img alt="'+item.label+'" src="data:image/webp;base64,'+fs.readFileSync(item.file).toString('base64')+'"><figcaption>'+item.label+'</figcaption><div class="detail">'+item.detail+'</div></figure>';
    html += '</div>';
  }
  html += '<p class="foot">Original files retained · identity IDs and age mappings unchanged · source baseline '+repairs.baseCommit.slice(0,12)+'<br>Art comparison only. Exact native, actual-game and technical review receipts are separate; this image does not certify the entire catalog.</p></html>';
  const examplePath = path.join(out, 'Republic-Portrait-Refinement-Examples.html');
  fs.writeFileSync(examplePath, html);
  const browser = await chromium.launch({headless:true, executablePath:process.env.CHROMIUM_EXECUTABLE || undefined});
  try {
    const page = await browser.newPage({viewport:{width:1600,height:1100},deviceScaleFactor:1});
    await page.goto(pathToFileURL(examplePath).href);
    await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(x=>x.decode()));});
    const png = path.join(out, 'Republic-Portrait-Refinement-Before-After.png');
    await page.screenshot({path:png,fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:1840,height:1100});
    await page.goto(pathToFileURL(completePath).href);
    await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(x=>x.decode()));});
    const sections = page.locator('section');
    for (let i=0;i<await sections.count();i++) await sections.nth(i).screenshot({path:path.join(out,'sequence-'+String(i+1).padStart(2,'0')+'.png'),animations:'disabled'});
    const hashes = fs.readdirSync(out).filter(x=>/\.(png|html)$/.test(x)).map(file=>({file,sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(out,file))).digest('hex')}));
    fs.writeFileSync(path.join(out,'render-receipt.json'),JSON.stringify({sourceCommit:repairs.baseCommit,candidateInventorySha256:repairs.candidateInventorySha256,browser:browser.version(),artworkPixelsEdited:false,comparison:'Existing exact WebPs embedded; browser layout only',files:hashes},null,2)+'\n');
    console.log(JSON.stringify({completeGallery:completePath,examples:png,families:await sections.count()}));
  } finally {await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
