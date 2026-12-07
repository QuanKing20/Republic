"use strict";
// Local development dashboard: a small web page served from THIS computer only (127.0.0.1), no internet, no extra packages.
// Shows live resources (CPU, memory, GPU, portrait jobs), the latest reports and whether they are stale, the history by commit, performance,
// career bottlenecks and fix verdicts; and starts/stops QA runs and publishing with buttons. Usage: node tools/qa/lab/dashboard.js [--port=8765] [--open]
const http = require("node:http"), fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process"), crypto = require("node:crypto");
const ROOT = path.resolve(__dirname, "../../.."), REP = path.join(ROOT, "qa-report"), QA = path.join(ROOT, "tools/qa/qa.js");
const P = require("./provenance"), H = require("./history"), RES = require("./resources"), DR = require("./doctor");
const { readAudit } = require("./audit-ledger");
const COORD = require("../../coordination/dashboard"); // read-only coordination report
const TASKS = { // what the buttons may start (a whitelist: the page can never run anything else)
  doctor: ["doctor", "--network"], quick: ["quick"], full: ["full"], long: ["long", "--resume"], fixes: ["fixes"], props: ["props", "--runs=30"], perf: ["perf"], compare: ["compare", "--remote"],
};
const TYPES = { ".html": "text/html; charset=utf-8", ".json": "application/json", ".md": "text/plain; charset=utf-8", ".png": "image/png", ".jpg": "image/jpeg", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml" };

function create({ port = 8765, quiet = false } = {}) {
  const token = crypto.randomBytes(12).toString("hex"); let job = null, logs = [], subs = new Set();
  const push = line => { logs.push(line); if (logs.length > 600) logs.shift(); for (const r of subs) r.write("data: " + JSON.stringify(line) + "\n\n"); };
  const start = (name, args) => {
    if (job) return { ok: false, error: `${job.name} is already running` };
    logs = []; const t0 = Date.now(), c = cp.spawn(process.execPath, args, { cwd: ROOT, windowsHide: true, env: { ...process.env, FORCE_COLOR: "0" } });
    job = { name, pid: c.pid, started: t0, child: c, code: null }; push(`> ${name}`);
    const feed = d => String(d).split(/\r|\n/).filter(Boolean).forEach(l => push(l.slice(0, 300)));
    c.stdout.on("data", feed); c.stderr.on("data", feed);
    c.on("close", code => { job.code = code; push(`finished: ${name} (exit ${code}, ${Math.round((Date.now() - t0) / 1000)} s)`); const j = job; job = null; lastJob = { name: j.name, code, at: new Date().toISOString() }; });
    return { ok: true };
  };
  let lastJob = null;
  const reports = () => { const out = []; try { for (const d of fs.readdirSync(REP, { withFileTypes: true })) { if (!d.isDirectory()) continue; const f = path.join(REP, d.name, "report.json"); if (!fs.existsSync(f)) continue;
    try { const r = JSON.parse(fs.readFileSync(f, "utf8")), st = P.staleness(r.provenance); out.push({ name: d.name, mode: r.mode, when: r.when, commit: r.commit, dirty: r.provenance && r.provenance.dirty, durationSec: r.durationSec, summary: r.summary, stale: st.stale, why: st.why, perf: r.perf ? { qps: r.perf.qps, norm: r.perf.norm, p95: r.perf.p95, heapMB: r.perf.heapMB } : null, funnel: r.funnel ? r.funnel.lines : null, fixes: r.fixes || null, coverage: (r.coverage || []).slice(0, 4), top: (r.findings || []).filter(x => !x.known && !(x.extra && x.extra.observation)).slice(0, 6).map(x => ({ id: x.id, sev: x.sev, check: x.check, actual: String(x.actual).slice(0, 140) })) }); } catch (e) { } } } catch (e) { } return out; };
  const status = () => { let publish = null; try { publish = JSON.parse(fs.readFileSync(path.join(REP, "publish-status.json"), "utf8")); } catch (e) { }
    const all = H.loadAll(); return { token, now: new Date().toISOString(), resources: RES.probe(), reports: reports(), publish, running: job ? { name: job.name, sec: Math.round((Date.now() - job.started) / 1000) } : null, lastJob, history: ["quick", "full", "long", "perf"].map(m => ({ mode: m, trend: H.trend(all, m, 14) })).filter(x => x.trend.length), doctor: null, game: { commit: P.git(["rev-parse", "--short", "HEAD"]), branch: P.git(["rev-parse", "--abbrev-ref", "HEAD"]) } }; };
  const send = (res, code, body, type) => { res.writeHead(code, { "Content-Type": type || "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }); res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body)); };
  const server = http.createServer((req, res) => {
    const host = String(req.headers.host || ""); if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host)) return send(res, 403, { error: "local access only" }); // blocks DNS-rebinding
    const u = new URL(req.url, "http://localhost"), p = u.pathname;
    try {
      if (p === "/") return send(res, 200, PAGE, "text/html; charset=utf-8");
      if (p === "/api/status") return send(res, 200, status());
      if (p === "/api/audit") return send(res, 200, readAudit());
      if (p === "/api/coordination" && req.method === "GET") { COORD.refresh(); return send(res, 200, COORD.read()); }
      if (p === "/api/doctor") return send(res, 200, DR.diagnose({ network: u.searchParams.get("network") === "1" }));
      if (p === "/api/log") { res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", Connection: "keep-alive" }); for (const l of logs.slice(-200)) res.write("data: " + JSON.stringify(l) + "\n\n"); subs.add(res); req.on("close", () => subs.delete(res)); return; }
      if (req.method === "POST") { if (req.headers["x-token"] !== token) return send(res, 403, { error: "bad token" });
        if (p === "/api/run") { const t = u.searchParams.get("task"); if (!TASKS[t]) return send(res, 400, { error: "unknown task" }); return send(res, 200, start(t, [QA, ...TASKS[t]])); }
        if (p === "/api/publish") { const m = (u.searchParams.get("mode") || "").replace(/[^\w-]/g, ""); if (!m || !fs.existsSync(path.join(REP, m, "report.json"))) return send(res, 400, { error: "no such report" }); return send(res, 200, start("publish " + m, [path.join(ROOT, "tools/qa/publish.js"), "--dir=" + path.join(REP, m), "--name=" + m])); }
        if (p === "/api/stop") { if (job) { try { job.child.kill(); } catch (e) { } } return send(res, 200, { ok: true }); } }
      if (p.startsWith("/report/")) { const rel = decodeURIComponent(p.slice(8)), f = path.resolve(REP, rel); if (!f.startsWith(REP + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return send(res, 404, { error: "not found" }); return send(res, 200, fs.readFileSync(f), TYPES[path.extname(f)] || "application/octet-stream"); }
      send(res, 404, { error: "not found" });
    } catch (e) { send(res, 500, { error: String(e.message) }); }
  });
  return new Promise((resolve, reject) => { let tries = 0; const go = pt => { server.once("error", e => { if (e.code === "EADDRINUSE" && tries++ < 20) go(pt + 1); else reject(e); }); server.listen(pt, "127.0.0.1", () => { server.removeAllListeners("error"); const actualPort=server.address().port; resolve({ server, port: actualPort, url: `http://127.0.0.1:${actualPort}/`, stop: () => { if (job) try { job.child.kill(); } catch (e) { } for (const r of subs) try { r.end(); } catch (e) { } return new Promise(r => server.close(r)); } }); }); }; go(port); });
}

const PAGE = `<!doctype html><meta charset="utf-8"><title>Republic QA laboratory</title><meta name="viewport" content="width=device-width,initial-scale=1">
<style>:root{color-scheme:dark}body{font:14px/1.45 system-ui,Segoe UI,sans-serif;background:#0e1118;color:#dfe3ee;margin:0;padding:18px 24px;max-width:1280px}
h1{font-size:20px;margin:0 0 4px}h2{font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#8fa0c0;margin:0 0 8px}.sub{color:#8d96ab;margin-bottom:14px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:14px}.card{background:#161b26;border:1px solid #262e40;border-radius:10px;padding:14px}
button{background:#25406b;color:#fff;border:0;border-radius:6px;padding:7px 12px;margin:2px 4px 2px 0;font:inherit;cursor:pointer}button:hover{background:#2f5290}button:disabled{background:#2a2f3b;color:#777;cursor:default}
button.sec{background:#2a3144}.bar{height:9px;background:#252c3b;border-radius:5px;overflow:hidden;margin:3px 0 8px}.bar i{display:block;height:100%;background:#4fa86b}
.warn{color:#e9b84d}.bad{color:#f06a6a}.ok{color:#5fcf86}.pill{display:inline-block;padding:1px 8px;border-radius:9px;font-size:12px;background:#2a3144}.pill.stale{background:#5b4a1a;color:#ffd77a}.pill.fresh{background:#1d4a31;color:#8ff0b5}
table{border-collapse:collapse;width:100%}td,th{padding:3px 8px;text-align:left;border-bottom:1px solid #222a3a;font-size:13px}pre{background:#0a0d13;border-radius:8px;padding:10px;height:260px;overflow:auto;margin:8px 0 0;font:12px/1.4 Consolas,monospace;white-space:pre-wrap}
a{color:#7db4ff}svg{vertical-align:middle}small{color:#8d96ab}</style>
<h1>Republic QA laboratory</h1><div class="sub" id="sub">loading...</div>
<div class="grid"><div class="card" id="res"></div><div class="card"><h2>Run</h2><div id="btns"></div><div id="runstate" class="sub"></div><pre id="log"></pre></div></div>
<div class="grid" style="margin-top:14px"><div class="card" id="reports"></div><div class="card" id="hist"></div><div class="card" id="funnel"></div><div class="card" id="fixes"></div><div class="card" id="doctor"></div></div>
<section class="card" style="margin-top:14px" aria-labelledby="audit-heading"><h2 id="audit-heading">Master audit</h2>
<p id="audit-evidence" class="sub"></p><label for="audit-filter">Filter by ID, assignment, priority or status</label>
<input id="audit-filter" type="search"><button class="sec" id="audit-reload">Reload evidence</button>
<p id="audit-count" aria-live="polite"></p><div style="overflow:auto;max-height:32rem">
<table><thead><tr><th scope="col">ID</th><th scope="col">Requirement</th><th scope="col">Priority and owner</th><th scope="col">Status in ledger</th></tr></thead><tbody id="audit-rows"></tbody></table></div></section>
<section class="card" style="margin-top:14px" aria-labelledby="coord-heading"><h2 id="coord-heading">Coordination</h2>
<p class="sub"><strong id="coord-trust">Unavailable</strong> <span id="coord-status" aria-live="polite"></span></p>
<p class="sub" id="coord-advisory"></p><div style="overflow:auto;max-height:20rem">
<table><thead><tr><th scope="col">Developer</th><th scope="col">State</th><th scope="col">Holding</th><th scope="col">Why</th></tr></thead><tbody id="coord-dev"></tbody></table></div>
<ul id="coord-lists"></ul></section>
<script>
let TOK="",busy=false;const $=i=>document.getElementById(i),esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const BTN=[["doctor","Check my PC"],["quick","Quick QA"],["full","Full QA"],["long","Long run (resumes)"],["fixes","Did the fixes work?"],["props","Random-input tests"],["perf","Speed test"],["compare","Compare commits"]];
function spark(v,w=120,h=26){v=v.filter(x=>x!=null);if(v.length<2)return"";const mn=Math.min(...v),mx=Math.max(...v),r=mx-mn||1;return '<svg width="'+w+'" height="'+h+'"><polyline fill="none" stroke="#7db4ff" stroke-width="2" points="'+v.map((y,i)=>(i*(w-4)/(v.length-1)+2).toFixed(1)+","+(h-3-(y-mn)/r*(h-6)).toFixed(1)).join(" ")+'"/></svg>'}
async function post(u){const r=await fetch(u,{method:"POST",headers:{"x-token":TOK}});return r.json()}
async function run(t){const r=await post("/api/run?task="+t);if(!r.ok)alert(r.error);refresh()}
async function pub(m){const r=await post("/api/publish?mode="+m);if(!r.ok)alert(r.error);refresh()}
function paint(s){TOK=s.token;busy=!!s.running;
 $("sub").textContent="Branch "+s.game.branch+" at commit "+s.game.commit+" - this page only talks to this computer (127.0.0.1). Updated "+new Date(s.now).toLocaleTimeString();
 const r=s.resources,pct=x=>Math.max(0,Math.min(100,x)),bar=(l,v,t)=>"<div>"+l+" <b>"+t+"</b></div><div class=bar><i style='width:"+pct(v)+"%;background:"+(v>85?"#e05a5a":v>65?"#e0b04a":"#4fa86b")+"'></i></div>";
 $("res").innerHTML="<h2>This computer, right now</h2>"+bar("Processor",r.load*100,Math.round(r.load*100)+"% busy ("+r.cores+" cores)")+bar("Memory",100*(1-r.freeMB/r.totalMB),Math.round(r.freeMB)+" MB free of "+Math.round(r.totalMB))+(r.gpu?bar("Graphics card ("+esc(r.gpu.name)+")",r.gpu.util,r.gpu.util+"% busy, "+r.gpu.usedMB+"/"+r.gpu.totalMB+" MB"):"<div class=sub>No NVIDIA graphics card detected (QA does not need one).</div>")+
  (r.portrait.running?"<div class=warn>Portrait generation is running. QA will use fewer workers and lower priority so it does not slow the portraits down.</div>":"<div class=ok>No portrait job running: QA may use most of the processor.</div>");
 $("btns").innerHTML=BTN.map(b=>"<button "+(busy?"disabled":"")+" onclick=\\"run('"+b[0]+"')\\">"+b[1]+"</button>").join("")+(busy?"<button class=sec onclick=\\"post('/api/stop')\\">Stop</button>":"");
 $("runstate").innerHTML=s.running?"Running <b>"+esc(s.running.name)+"</b> for "+s.running.sec+" s":(s.lastJob?"Last: "+esc(s.lastJob.name)+" finished with exit code "+s.lastJob.code:"Idle");
 $("reports").innerHTML="<h2>Latest reports</h2>"+(s.reports.length?"<table><tr><th>Report</th><th>When / commit</th><th>Findings</th><th></th></tr>"+s.reports.map(x=>"<tr><td><b>"+esc(x.name)+"</b><br><span class='pill "+(x.stale?"stale":"fresh")+"'>"+(x.stale?"STALE":"matches code")+"</span></td><td>"+esc(x.when)+"<br><small>"+esc(x.commit)+(x.dirty?" + uncommitted":"")+"</small></td><td>"+(x.summary?x.summary.new+" new, "+x.summary.known+" known":"")+"</td><td><a href='/report/"+encodeURIComponent(x.name)+"/report.html' target=_blank>open</a> <button class=sec "+(busy||x.stale?"disabled":"")+" onclick=\\"pub('"+esc(x.name)+"')\\">publish</button></td></tr>"+(x.stale?"<tr><td colspan=4 class=warn><small>"+esc(x.why)+"</small></td></tr>":"")+(x.top.length?"<tr><td colspan=4><small>"+x.top.map(t=>esc(t.sev+" "+t.check+": "+t.actual)).join("<br>")+"</small></td></tr>":"")).join("")+"</table>":"<div class=sub>No report yet. Press Quick QA.</div>")+
  (s.publish?"<div style='margin-top:8px'>Last publish: <span class='"+(s.publish.ok?"ok":"bad")+"'>"+(s.publish.ok?"verified on GitHub":"FAILED - "+esc(s.publish.error||""))+"</span> <small>"+esc(s.publish.at||"")+"</small></div>":"");
 $("hist").innerHTML="<h2>History by commit</h2>"+(s.history.length?s.history.map(h=>"<div><b>"+h.mode+"</b> findings "+spark(h.trend.map(t=>t.total))+" <small>"+h.trend.map(t=>t.commit).slice(-4).join(" ")+"</small></div>").join("")+(s.reports.filter(x=>x.perf).map(x=>"<div style='margin-top:6px'><b>speed</b> "+x.perf.qps+" quarters/s (normalized "+x.perf.norm+"), p95 "+x.perf.p95+" ms, heap "+x.perf.heapMB+" MB</div>").join("")):"<div class=sub>Appears after the first run.</div>");
 const fr=s.reports.find(x=>x.funnel);$("funnel").innerHTML="<h2>Career bottlenecks</h2>"+(fr?fr.funnel.map(l=>"<div>"+esc(l)+"</div>").join(""):"<div class=sub>Shows after a run that plays whole careers (full or fixes).</div>");
 const fx=s.reports.find(x=>x.fixes&&x.fixes.length);$("fixes").innerHTML="<h2>Gameplay fixes</h2>"+(fx?"<table>"+fx.fixes.map(v=>"<tr><td>"+esc(v.id)+"</td><td class='"+(v.verdict=="VERIFIED"?"ok":v.verdict=="STILL PRESENT"?"bad":"warn")+"'>"+esc(v.verdict)+"</td><td><small>"+esc(v.detail)+"</small></td></tr>").join("")+"</table>":"<div class=sub>Press 'Did the fixes work?'.</div>")}
async function refresh(){try{paint(await (await fetch("/api/status")).json())}catch(e){$("sub").textContent="lost connection to the dashboard process"}}
let audit;
function paintAudit(){
  if(!audit)return;
  const query=$("audit-filter").value.trim().toLowerCase();
  const rows=audit.requirements.filter(row=>Object.values(row).join(" ").toLowerCase().includes(query));
  $("audit-count").textContent=rows.length+" of "+audit.requirements.length+" requirements";
  $("audit-rows").replaceChildren(...rows.map(row=>{
    const tr=document.createElement("tr");
    for(const value of [row.id,row.title,row.priority+" · "+row.owner,row.status]){
      const td=document.createElement("td");td.textContent=value;tr.append(td);
    }
    return tr;
  }));
}
async function loadAudit(){
  try{
    const response=await fetch("/api/audit");if(!response.ok)throw Error("Audit unavailable");
    audit=await response.json();
    const s=audit.evidence,b=s?.benchmarks||[];
    const items=[audit.baselineScores.length?"Independent baseline scores /100 — "+audit.baselineScores.map(x=>x.label+" "+x.score).join(" · "):"Baseline scores unavailable"];
    if(s){
      items.push("GitHub snapshot "+s.capturedAt+" — "+(s.pullRequests||[]).map(p=>"#"+p.number+" "+p.headRefOid.slice(0,7)+" "+p.state).join(" · "));
      const run=s.runs?.[0];
      if(run)items.push("Acceptance "+s.revision.slice(0,7)+" — "+run.jobs.map(job=>job.name+" "+(job.conclusion||job.status)).join(" · "));
      if(b.length)items.push("Benchmarks — "+b.map(x=>x.label+" "+x.value+" ("+x.revision.slice(0,7)+")").join(" · "));
    }else items.push("No local GitHub evidence snapshot.");
    $("audit-evidence").textContent=items.join(" | ");paintAudit();
  }catch(e){$("audit-evidence").textContent=e.message}
}
$("audit-filter").addEventListener("input",paintAudit);
$("audit-reload").addEventListener("click",loadAudit);
loadAudit();
async function loadCoordination(){
  const T=$("coord-trust"),st=$("coord-status"),ad=$("coord-advisory"),clear=()=>{$("coord-dev").replaceChildren();$("coord-lists").replaceChildren()};
  try{
    const c=await (await fetch("/api/coordination")).json(),trust=c.trust||"unavailable";
    T.textContent=({fresh:"FRESH",stale:"STALE",unavailable:"UNAVAILABLE",unverified:"UNVERIFIED"})[trust]||"UNAVAILABLE";T.dataset.trust=trust;
    ad.textContent="Advisory only: developer identities are self-asserted, so nothing here authorizes a release.";
    if(trust==="unavailable"||trust==="unverified"||!c.report){st.textContent="— "+(c.message||"no report");clear();return}
    const r=c.report,rel=r.release,n=rel.blockers.length;
    st.textContent="— "+c.message+" Registry rev "+r.registryRev+" ("+r.authority.kind+"), built "+r.generatedAt+". Recorded blockers: "+(trust==="fresh"&&rel.noRecordedBlockers?"none":String(n))+". Integration queue: "+(r.integration.pending?"work waiting":n?"held by blockers":"clear")+".";
    $("coord-dev").replaceChildren(...r.developers.map(d=>{const tr=document.createElement("tr");for(const v of [d.id,d.state,d.holding+"/"+d.limit,d.reason]){const td=document.createElement("td");td.textContent=v;tr.append(td)}return tr}));
    const items=[["Ready",r.queues.ready],["Awaiting review",r.queues.awaitingReview],["Integration order",r.queues.integrationReady],["Stalled",r.stalled],["Blocked",r.blocked.map(b=>b.id)],["Revision drift",(r.drift||[]).map(d=>d.id)]];
    $("coord-lists").replaceChildren(...items.map(x=>{const li=document.createElement("li");li.textContent=x[0]+": "+(x[1].length?x[1].join(", "):"none");return li}));
  }catch(e){T.textContent="UNAVAILABLE";T.dataset.trust="unavailable";st.textContent="— the coordination report could not be read.";clear()}
}
loadCoordination();setInterval(loadCoordination,30000);
async function doctor(){const d=await (await fetch("/api/doctor")).json();$("doctor").innerHTML="<h2>Is this PC ready?</h2><table>"+d.rows.map(r=>"<tr><td class='"+(r.level=="ok"?"ok":r.level=="warn"?"warn":"bad")+"'>"+(r.level=="ok"?"ok":r.level=="warn"?"note":"FAIL")+"</td><td>"+esc(r.name)+"</td><td><small>"+esc(r.detail)+(r.fix?"<br>-> "+esc(r.fix):"")+"</small></td></tr>").join("")+"</table><div style='margin-top:6px'><b>"+esc(d.summary)+"</b></div>"}
const es=new EventSource("/api/log");es.onmessage=e=>{const l=$("log"),atEnd=l.scrollTop+l.clientHeight>=l.scrollHeight-8;l.textContent+=JSON.parse(e.data)+"\\n";if(atEnd)l.scrollTop=l.scrollHeight;if(/^finished:/.test(JSON.parse(e.data))){refresh();doctor()}};
refresh();doctor();setInterval(refresh,4000);
</script>`;

if (require.main === module) {
  const args = process.argv.slice(2), opt = Object.fromEntries(args.filter(a => a.startsWith("--")).map(a => { const [k, v] = a.slice(2).split("="); return [k, v === undefined ? true : v]; }));
  create({ port: +opt.port || 8765 }).then(d => { console.log(`QA laboratory dashboard: ${d.url}\n(only this computer can open it; press Ctrl+C or close this window to stop)`); if (opt.open) { try { const w = process.platform === "win32"; cp.spawn(w ? "cmd" : process.platform === "darwin" ? "open" : "xdg-open", w ? ["/c", "start", "", d.url] : [d.url], { stdio: "ignore", detached: true, windowsHide: true }).unref(); } catch (e) { } } }).catch(e => { console.error("Could not start the dashboard: " + e.message); process.exit(1); });
}
module.exports = { create, TASKS };
