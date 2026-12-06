# %%
"""Republic Office source-trace benchmark v2. Fixed synthetic fixtures, no private data.
Pinned source: d5310a8417311c6ebf131e735bb4c2b78d4dde5a. Not a browser or visual test.
One inference per model; strict JSON grading, no generated code executed.
"""
import json
import re
import kaggle_benchmarks as kbench

SOURCE = "function post(k,o){if(G.off<0&&OFFK.includes(k))return null;if(o.key&&G.inbox.some(i=>i.key==o.key&&i.st==\"open\"))return null;const it={id:G.iid++,k,q:G.n.q,due:G.n.q+(o.dl||2),st:\"open\",...o};if(!Array.isArray(it.opts)||!it.opts.length)it.opts=[{id:\"ok\",l:\"Noted\"}];if(it.why==null)it.why=\"\";G.inbox.push(it);if(G.inbox.length>60)G.inbox=G.inbox.filter(i=>i.st==\"open\").concat(G.inbox.filter(i=>i.st!=\"open\").slice(-20));return it}\n\nfunction inboxAct(id,oid){const it=G.inbox.find(i=>i.id==id);if(!it||it.st!=\"open\")return;const m=it.mid?who(it.mid):null,b=it.bill?(G.bills.find(x=>x.id==it.bill)||G.done.find(x=>x.id==it.bill)||(G.arch||[]).find(x=>x.id==it.bill)):null;let res=\"\";\n const done=t=>{it.st=\"done\";it.res=t||res;it.end=G.n.q};\n if(it.k==\"sx\"){return sxInbox(it,oid,done)}\n if(oid==\"talk\"&&b&&it.mid&&who(it.mid)){it.st=\"done\";it.res=`You went to speak with ${who(it.mid).nm}.`;tab=\"Legislature\";CHV=b.ch;G.foc=b.id;return talk(it.mid,b.id)}\n if(oid==\"go\"){it.st=\"done\";it.res=\"You took it up.\";if(it.tab){tab=it.tab;return render()}if(b){tab=\"Legislature\";CHV=b.ch;G.foc=b.id}return render()}\n if(it.k==\"hear\"){if(oid==\"staff\")done(\"Your staff will choose witnesses.\")}\n else if(it.k==\"carry\")done(carryAct(it,oid))\n else if(it.k==\"sign\")done(signAct(it,oid))\n else if(it.k==\"obj\"||it.k==\"floor\"){done(\"Noted.\")}\n else if(it.k==\"vote\"){if(oid==\"y\"||oid==\"n\"||oid==\"p\")G.act[\"v\"+it.bill]=oid==\"y\"?1:oid==\"p\"?2:0;done(oid==\"auto\"?\"You left it to your own judgment.\":`You decided to vote ${oid==\"y\"?\"Yea\":oid==\"p\"?\"Present\":\"Nay\"}.`)}\n\nfunction staleInbox(){for(const it of G.inbox){if(it.st!=\"open\")continue;const gone=it.yr&&NEXTY()>it.yr?\"That election has passed.\":it.k==\"run\"&&G.off>=0?\"You hold office again.\":\"\";if(gone){it.st=\"expired\";it.end=G.n.q;it.res=gone}}}\nfunction expireInbox(){staleInbox();for(const it of G.inbox){if(it.st!=\"open\"||it.due>G.n.q)continue;it.st=\"expired\";it.end=G.n.q;\n  if(it.k==\"ask\"){const m=who(it.mid);if(m)remember(m,\"slight\",-1,`you never answered their request (${it.t})`,0);it.res=\"You never answered; they noticed.\"}\n  else if(it.k==\"con\"){const c=G.con.find(x=>x.id==it.cid);if(c&&(G.sal[c.iss]||0)>1)pub(\"silence\",-.5,`${c.nm} wrote about ${CATS[c.iss]} and heard nothing`);it.res=\"Left unanswered.\"}\n  else if(it.k==\"grp\"||it.k==\"ecn\"){G.grp[it.g].rel=cl(G.grp[it.g].rel-1,-100,100);it.res=\"Left unanswered.\"}\n  else if(it.k==\"sx\"){sxExpire(it);it.res=it.res||\"Left unanswered.\"}\n  else if(it.k==\"camp\"){if(it.sub==\"atk\"&&G.camp){const s=cs(G.camp,G.me);s.fav=cl(s.fav-4,-60,60)}it.res=\"Left unanswered.\"}\n  else if(it.k==\"hear\"){it.res=\"Your staff chose the witnesses.\"}\n  else if(it.k==\"sto\")storyAct(it,\"auto\");else if(it.k==\"exec\"){it.st=\"open\";exAct(it,\"auto\",1);if(it.st==\"open\"){it.st=\"expired\";it.res=\"Passed without action.\"}}else it.res=\"Passed without action.\"}}\n\nfunction hire(){if(!OFFB[G.off]){msg=\"Without an office there is no payroll to put staff on.\";return render()}if(G.stf>=STAFFMAX){msg=\"The office has no room for more staff.\";return render()}G.stf++;msg=`You hired a staffer. Salaries cost $${SAL}k a quarter from your office budget.`;render()}\nfunction letGo(){if(G.stf>0){G.stf--;G.cap=Math.min(G.cap,slotMax());msg=\"You let a staffer go.\"}render()}\n\nfunction balDrive(k){const key=balKey(k||CD.sel||\"seat\"),b=balOf(G.home,key);if(!b.sig){msg=\"This office takes a filing fee, not signatures.\";return render()}if(G.cap<1){msg=\"Your schedule is full this quarter.\";return render()}\n G.cap--;const n=Math.round(30+(G.stf||0)*18+(G.me.nid||0)*.5);if(key==\"seat\"){G.me.gr=G.me.gr||{sig:0};G.me.gr.sig=(G.me.gr.sig||0)+n}else{G.me.pet=G.me.pet||{};G.me.pet[key]=(G.me.pet[key]||0)+n}\n msg=`Your team collected ${n} valid signatures for the ${officeFor(k).t} petition (${petHave(key)} of ${b.sig}).`;render()}\n\nfunction citizenBriefH(){\n const yr=NEXTY(),a=avail(\"seat\",yr),lg=legal(\"seat\"),ba=balRoute(\"seat\"),C=G.camp,active=C&&!C.dead&&inRace(C);\n const tasks=[],add=(t,d,action,disabled=false)=>tasks.push({t,d,action,disabled});\n if(active)add(\"Open campaign headquarters\",\"Your filed campaign has its own strategy, budget and opponents.\",\"jumpCamp()\");\n else if(a.ok&&filingOpen()){\n  if(!ba.ok&&ba.b.sig)add(\"Collect ballot signatures\",ba.have+\" of \"+ba.b.sig+\" required signatures. One schedule slot.\",\"balDrive('seat')\",G.cap<1);\n  if(!ba.ok&&ba.b.fee)add(\"Raise campaign funds\",\"The filing fee is \"+balMon(ba.b.fee)+\". Fundraising takes one schedule slot.\",\"fund()\",G.cap<1);\n  if(lg.ok)add(\"Review your candidacy\",\"You qualify to file. Review the office and consequences before declaring.\",\"CD.sel='seat';CD.ask=null;tab='Elections';render()\");\n  else if(ba.ok)add(\"Review eligibility\",lg.bar||\"Review the requirements for this office.\",\"CD.sel='seat';CD.ask=null;tab='Elections';render()\");\n }else add(\"Plan the next election\",a.ok?\"The filing window has closed. Build your reputation for the next cycle.\":a.why,\"CD.sel='seat';CD.ask=null;tab='Elections';render()\");\n add(\"Build local relationships\",\"Choose a community project, meet voters or work with local organizations.\",\"tab='Stories';render()\");\n const rows=tasks.map(x=>`<div class=\"career-task\"><div><b>${esc(x.t)}</b><small>${esc(x.d)}</small></div><button class=\"s\" onclick=\"${x.action}\" ${x.disabled?\"disabled\":\"\"}>${esc(x.t)}</button></div>`).join(\"\");\n return `<section class=\"c career-brief\"><div class=\"career-brief-head\"><div><small class=\"command-kicker\">Career briefing · ${esc(qlab(G.n.q))}</small><h3>${active?\"Your first campaign\":\"From citizen to candidate\"}</h3><p>${esc(sn(G.home))} · ${esc(officeFor(\"seat\").t)}. Choose how to use your time; no action guarantees election.</p></div><div class=\"career-brief-stat\"><b>${G.cap}</b><small>schedule slots</small><b>${esc(hqMoney(G.cash))}</b><small>campaign funds</small></div></div><div class=\"career-tasks\">${rows}</div></section>`;\n}"
CASES = json.loads("[[\"01\",\"Allocation exists, staff limit 4, stf=3, cap=2, bud=80, SAL=15. Call hire twice. Return [stf,cap,bud].\",[4,2,80]],[\"02\",\"No allocation, stf=0, cap=2, bud=80. Call hire then letGo. Return [stf,cap,bud].\",[0,2,80]],[\"03\",\"Allocation exists; initial stf=3, cap=5; slotMax() returns 2+stf. Call letGo twice then hire once (STAFFMAX=4). Return [stf,cap,slotMax()].\",[2,3,4]],[\"04\",\"Signature office seat, sig requirement 150, initial gr.sig=20, cap=2, stf=1, nid=31. Call balDrive('seat') three times. Return [gr.sig,cap].\",[148,0]],[\"05\",\"Fee-only office, cap=3, gr.sig=7. Call balDrive('seat') twice. Return [gr.sig,cap].\",[7,3]],[\"06\",\"Signature office gov, initial pet.gov=10, cap=1, stf=2, nid=17. Call balDrive('gov') twice. Return [pet.gov,cap].\",[85,0]],[\"07\",\"Current q=8, iid=4, off=0, empty inbox; post('ask',{key:'X',dl:0}), post('ask',{key:'X',dl:9}), post('ask',{key:'Y',dl:1}). Return [inbox.length,iid,first.due,last.due].\",[2,6,10,9]],[\"08\",\"Current q=9, iid=11, off=-1, OFFK contains 'vote' but not 'ask'. Empty inbox. post('vote',{}), then post('ask',{key:'A',dl:3}), then post('ask',{key:'A'}). Return [inbox.length,iid,first.id,first.due].\",[1,12,11,12]],[\"09\",\"Current q=12; an open vote inbox item bill=17, existing G.act.v17=0. inboxAct(id,'p') then inboxAct(id,'y'). Return [G.act.v17,it.st,it.end].\",[2,\"done\",12]],[\"10\",\"Current q=10, NEXTY()=2030, off=-1. An open ask has yr=2028, due=10, valid mid. Call expireInbox(). Return [it.st,it.end,remember_calls].\",[\"expired\",10,0]],[\"11\",\"Current q=10, NEXTY()=2030, off=0. Open run item has yr=2032, due=20. Call expireInbox(). Return [it.st,it.end,it.res].\",[\"expired\",10,\"You hold office again.\"]],[\"12\",\"Current q=5, NEXTY()=2028, off=-1. Two open group items with due 5 and 6, both same group, relation=-100. Call expireInbox(). Return [first.st,second.st,relation].\",[\"expired\",\"open\",-100]],[\"13\",\"Current q=8; an open camp attack item due 8, campaign favorability=-58. No stale flags. Call expireInbox twice. Return [favorability,it.st].\",[-60,\"expired\"]],[\"14\",\"Active campaign, cap=0, legal false, availability false. Return the ordered list of task titles added by citizenBriefH.\",[\"Open campaign headquarters\",\"Build local relationships\"]],[\"15\",\"No active campaign, availability true, filing open, ba.ok=false, ba.b.sig=120, ba.b.fee=0, lg.ok=true, cap=0. Return ordered task titles, each paired with its disabled boolean.\",[[\"Collect ballot signatures\",true],[\"Review your candidacy\",false],[\"Build local relationships\",false]]],[\"16\",\"No active campaign, availability true, filing closed, ba.ok=true, lg.ok=true, cap=3. Return ordered task titles.\",[\"Plan the next election\",\"Build local relationships\"]]]")

# %%
def unique(pairs):
    out = {}
    for key, value in pairs:
        if key in out:
            raise ValueError("duplicate-key")
        out[key] = value
    return out


def reject_constant(_):
    raise ValueError("invalid-json")


def grade(raw):
    if not isinstance(raw, str):
        raise ValueError("non-text-response")
    payload = raw.strip()
    fence = re.fullmatch(r"```(?:json)?[ \t]*\r?\n(.*?)\r?\n```",
                         payload, flags=re.IGNORECASE | re.DOTALL)
    response_format = "json-fenced" if fence else "json"
    try:
        obj = json.loads(fence[1] if fence else payload, object_pairs_hook=unique,
                         parse_constant=reject_constant)
    except json.JSONDecodeError as exc:
        raise ValueError("empty-response" if not payload else "invalid-json") from exc
    expected = {c[0]: c[2] for c in CASES}
    if not isinstance(obj, dict) or set(obj) != set(expected):
        raise ValueError("case-ids")
    # JSON canonicalization distinguishes true from 1 and false from 0.
    canon = lambda x: json.dumps(x, sort_keys=True, separators=(",", ":"))
    results = {k: canon(obj[k]) == canon(v) for k, v in expected.items()}
    return sum(results.values()), results, response_format

@kbench.task(name="republic-office-source-trace-v2")
def office_source_trace(llm) -> float:
    """Trace multi-step Office interactions from real pinned source."""
    instructions = """Trace these independent synthetic fixtures using the excerpts only. Each case resets state. Helpers not defined here are stubs: render and message assignment have no other effects; balKey returns the given key; balOf returns the described signature or fee rule; petHave reads the matching current count; cl clamps inclusively; slotMax is specified when relevant; who returns a valid person when specified; all unstated stale flags are absent; missing optional values are undefined. Group relation is G.grp[it.g].rel. Use JavaScript Math.round. The inboxAct excerpt is intentionally partial: for vote items use only the shown vote branch, then return. Return exactly one JSON object mapping each two-digit ID to the requested array. Do not include markdown or explanations. Do not assume intended behavior when code differs."""
    questions = "\n".join(c[0] + ". " + c[1] for c in CASES)
    response = llm.prompt(instructions + "\nSOURCE:\n" + SOURCE + "\nCASES:\n" + questions)
    summary = {"schema": 1, "kind": "republic-office-source-trace-v2",
               "graderVersion": 2, "total": len(CASES)}
    try:
        correct, results, response_format = grade(response)
    except (ValueError, RecursionError) as exc:
        reason = "invalid-json" if isinstance(exc, RecursionError) else str(exc)
        if reason not in ("non-text-response", "empty-response", "invalid-json",
                          "duplicate-key", "case-ids"):
            reason = "invalid-json"
        print(json.dumps({**summary, "formatValid": False, "formatError": reason,
                          "correct": 0}))
        return 0.0
    print(json.dumps({**summary, "formatValid": True, "responseFormat": response_format,
                      "correct": correct, "cases": results}, sort_keys=True))
    return correct / len(CASES)

# %%
office_source_trace.run(kbench.llm)
