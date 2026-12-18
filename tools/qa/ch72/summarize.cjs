"use strict";
// Summarises an audit JSON: per screen painted/drawn counts, distinct people, distinct faces, duplicate groups; roster coverage. Usage: node summarize.cjs audit.json [out.md]
const fs = require("fs"), R = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const dup = items => { const by = {}; for (const x of items) if (x.ident) (by[x.ident] = by[x.ident] || new Set()).add(x.id); return Object.entries(by).filter(([, s]) => s.size > 1).map(([k, s]) => ({ ident: k, ids: [...s] })); };
const S = { mode: R.meta.mode, careers: {} };
for (const [n, c] of Object.entries(R.careers)) {
  const o = { screens: {}, roster: {} };
  for (const [t, s] of Object.entries(c.screens)) { if (!s.items) { o.screens[t] = { err: s.err }; continue; } const people = new Map(); s.items.forEach(x => people.set(x.id + ":" + x.P, x)); const it = [...people.values()], painted = it.filter(x => x.ident), d = dup(it);
    o.screens[t] = { people: it.length, painted: painted.length, drawn: it.length - painted.length, distinctFaces: new Set(painted.map(x => x.ident)).size, dupGroups: d.length, dupPeople: d.reduce((a, g) => a + g.ids.length, 0) }; }
  const r = c.roster, pp = r.filter(x => x.ident), d = dup(r.map(x => ({ id: x.id, ident: x.ident })));
  o.roster = { people: r.length, painted: pp.length, drawn: r.length - pp.length, distinctFaces: new Set(pp.map(x => x.ident)).size, dupGroups: d.length, peopleInDupGroups: d.reduce((a, g) => a + g.ids.length, 0), worstGroup: d.sort((a, b) => b.ids.length - a.ids.length)[0] };
  const dg = c.dossier.map(x => x.items.filter(i => i.id === x.id).length); o.dossierOwnFace = `${dg.filter(v => v > 0).length}/${c.dossier.length}`;
  S.careers[n] = o; }
console.log(JSON.stringify(S, null, 1)); if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(S, null, 1));
