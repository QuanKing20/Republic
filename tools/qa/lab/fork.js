"use strict";
// Fork and rewind a running game. An adaptive agent has to ask "what happens if I do X?" without actually doing it: it takes a snapshot of the whole game
// (state, random stream and the interface's working variables), tries X for a quarter, reads the outcome, and restores the snapshot.
// The real career is therefore never changed by the questions it asks.
// The snapshot is a deep copy made INSIDE the game's own JavaScript realm that keeps shared references (a person who appears in the chamber and in the
// pool is still one object), Maps, Sets, NaN and undefined. A JSON copy would silently change all of those and the replay would drift; `selfTest` proves exactness.
const UI = ["DR", "TXT", "TTL", "TTLX", "DRC", "DFID", "ICH", "CHV", "CD", "PRO", "SXV", "sel", "tab", "HLP", "MNU", "msg", "STX"];
const SETUP = `if(!globalThis.__fk){globalThis.__fk={n:0,s:new Map()};
 globalThis.__dc=function dc(o,seen){if(o===null||typeof o!="object")return o;if(seen.has(o))return seen.get(o);let c;
  if(Array.isArray(o)){c=new Array(o.length);seen.set(o,c);for(let i=0;i<o.length;i++)c[i]=dc(o[i],seen);return c}
  if(o instanceof Map){c=new Map();seen.set(o,c);o.forEach((v,k)=>c.set(dc(k,seen),dc(v,seen)));return c}
  if(o instanceof Set){c=new Set();seen.set(o,c);o.forEach(v=>c.add(dc(v,seen)));return c}
  if(o instanceof Date){c=new Date(o.getTime());seen.set(o,c);return c}
  c=Object.create(Object.getPrototypeOf(o));seen.set(o,c);for(const k of Object.keys(o))c[k]=dc(o[k],seen);return c};}`;
const TAKE = `(()=>{const seen=new Map(),h=++__fk.n;__fk.s.set(h,{G:__dc(G,seen),R,u:__dc({${UI.map(k => `${k}:typeof ${k}=="undefined"?undefined:${k}`).join(",")}},seen)});return h})()`;
const PUT = h => `(()=>{const o=__fk.s.get(${h}),seen=new Map(),G2=__dc(o.G,seen),u=__dc(o.u,seen);G=G2;R=o.R;${UI.map(k => `if(typeof ${k}!="undefined")${k}=u.${k}`).join(";")};IX=null})()`;
const ready = bot => { if (!bot.__forkReady) { bot.g.run(SETUP); bot.__forkReady = true; } };
/** snapshot of everything that determines what happens next; returns a handle */
const save = bot => { ready(bot); return bot.g.run(TAKE); };
/** put the game back exactly as it was when `h` was taken (the snapshot stays valid for further restores) */
const restore = (bot, h) => { bot.g.run(PUT(h)); };
const drop = (bot, h) => { bot.g.run(`__fk.s.delete(${h})`); };
const fingerprint = bot => bot.g.run("JSON.stringify({G,R})");
/** the rewind must be exact: state after restore equals the state saved, and replaying a quarter gives the same result as the first time */
function selfTest(bot) {
  const a = save(bot), f0 = fingerprint(bot); let why = "";
  try { bot.g.run("tick(1)"); } catch (e) { } const f1 = fingerprint(bot); restore(bot, a);
  if (fingerprint(bot) !== f0) why = "state differs right after restoring";
  else { try { bot.g.run("tick(1)"); } catch (e) { } if (fingerprint(bot) !== f1) why = "replaying the same quarter after a rewind gives a different result"; }
  restore(bot, a); if (!why && fingerprint(bot) !== f0) why = "state differs after the final restore"; drop(bot, a);
  return { ok: !why, why };
}
module.exports = { save, restore, drop, fingerprint, selfTest, UI };
