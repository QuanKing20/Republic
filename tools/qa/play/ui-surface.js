"use strict";
// UI action surface for scripted players.
//
// A real player can only do what a button on screen lets them do. The scripted players in bot.js call game functions
// directly (fund(), setRun(...), adBuy(...)), which can succeed in states where no control exists. This module renders
// the game's own screens to HTML strings (the same functions render0() uses, with no DOM), lists every button that is
// exposed and enabled, and answers one question for a proposed action: "could a player have pressed this?"
//
// It never edits the game. Rendering is checked for purity by `assertPure()` (saved game and RNG state are identical
// before and after a scan); screen state that lives outside the game (tab, CD) is saved and restored.
const SCAN = opt => `(()=>{
  const V={Office:vOf,Stories:vSt,State:vO,Economy:vEc,Justice:vJust,Energy:vEnergy,Legislature:vL,People:vP,Draft:vD,Laws:vLaws,Elections:vE,News:vN,Executive:vX,Courts:vCt,History:vHist};
  const o={tab,cd:{sel:CD.sel,ask:CD.ask,open:CD.open},msg},out=[],M=${JSON.stringify({deep:!!opt.deep,tabs:opt.tabs||null})};
  const grab=(t,state,h)=>{out.push({t,s:state,h})};
  try{
    for(const t of TABS.map(x=>x[0])){
      if(M.tabs&&!M.tabs.includes(t))continue;
      tab=t;
      if(t==="Elections"&&M.deep){
        for(const open of [false,true])for(const sel of CDO){CD.open=open;CD.sel=sel;CD.ask=null;grab(t,{open,sel,ask:null},V[t]());
          CD.ask=sel;grab(t,{open,sel,ask:sel},V[t]())}
        CD.ask="none";CD.open=true;grab(t,{open:true,sel:CD.sel,ask:"none"},V[t]());
      } else { grab(t,{open:CD.open,sel:CD.sel,ask:CD.ask},V[t]()) }
    }
    tab="Office";grab("ribbon",{},typeof dossierRibbonH==="function"?dossierRibbonH(0):"");
  }finally{tab=o.tab;CD.sel=o.cd.sel;CD.ask=o.cd.ask;CD.open=o.cd.open;msg=o.msg}
  return out})()`;

const dec = s => s.replace(/&quot;/g, '"').replace(/&#39;|&#x27;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
/** `adBuy('rec', 1)` and `adBuy(rec,1)` are the same control */
const norm = s => dec(String(s)).replace(/;+\s*$/, "").replace(/['"\s]/g, "");
/** the signature of a call as the interface would write it */
const sig = (name, args) => norm(`${name}(${args.map(a => typeof a === "string" ? "'" + a + "'" : String(a)).join(",")})`);

function parse(h, where) {
  const out = [];
  for (const m of h.matchAll(/<(button|a)\b([^>]*)>([\s\S]*?)<\/\1>/g)) {
    const attrs = m[2], on = attrs.match(/\sonclick="([^"]*)"/) || attrs.match(/^onclick="([^"]*)"/);
    if (!on) continue;
    out.push({ ...where, el: m[1], onclick: dec(on[1]), key: norm(on[1]), disabled: /(^|\s)disabled(\s|=|$)/.test(attrs) || /aria-disabled="true"/.test(attrs), label: dec(m[3].replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim().slice(0, 80) });
  }
  return out;
}

class Surface {
  constructor(bot) { this.bot = bot; this.scans = 0; }
  /** every enabled or disabled onclick control, with the screen it is on. deep=true also walks the candidacy screen's states */
  controls(opt = {}) {
    const raw = this.bot.g.run(SCAN(opt));
    this.scans++;
    const all = [];
    for (const r of raw) all.push(...parse(r.h, { tab: r.t, ...r.s }));
    return all;
  }
  /** is a control whose handler is exactly this call exposed and enabled? Returns the control or null. */
  find(name, args, opt = {}) {
    const want = sig(name, args || []);
    return this.controls(opt).find(c => !c.disabled && c.key === want) || null;
  }
  /** an enabled control whose handler starts with `name(` */
  any(name, opt = {}) { return this.controls(opt).filter(c => !c.disabled && c.key.startsWith(name + "(")); }
  /** open decisions the game keeps in the inbox that no screen offers a button for (the player can never answer them) */
  orphans() {
    const open = this.bot.call("orph", "openI().filter(i=>i.opts&&i.opts.some(o=>!o.lock)&&i.k!='sx').map(i=>({id:i.id,k:i.k,t:i.t.slice(0,60),ch:i.ch||null,due:i.due,opts:i.opts.filter(o=>!o.lock).map(o=>o.id)}))") || [];
    const seen = new Set(this.controls().filter(c => !c.disabled && c.key.startsWith("inboxAct(")).map(c => c.key.match(/^inboxAct\((\d+),/)[1]));
    return open.filter(i => !seen.has(String(i.id)));
  }
  /** reading is pure: saved game and RNG state must be identical before and after a full scan (used by tests) */
  assertPure() {
    const g = this.bot.g, a = g.run("saveText()+'|'+R");
    this.controls({ deep: true });
    const b = g.run("saveText()+'|'+R");
    if (a !== b) throw new Error("rendering the screens changed the game or consumed random numbers");
    return true;
  }
}

module.exports = { Surface, parse, norm, sig };
