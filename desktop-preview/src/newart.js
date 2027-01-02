"use strict";
// The new angular portraits (docs/research/new-portraits.md). assets/portraits-new/index.js lists them: {cast, judges, retired, labels:{id:{h,g,f}}}.
// Display only: who owns which face, saves and the seeded random stream are never touched, and a picture that does not load falls back to the same person's painting.
// people: cast members who were never painted, drawn for the game in 2027 (docs/PORTRAITS-FORTY-NEW-PEOPLE.md). Settings has no painting of them to go back to.
const NA=NEW_PORTRAITS,naOnly=new Set((NA.people||[]).map(e=>e.i)),NA_ROOT="assets/portraits-new/",naAll=new Set([...NA.cast,...NA.judges,...NA.retired]);
// Settings can go back to the original paintings. "paint" was the same choice before the new drawings came; whoever had it sees the new ones once and can choose again.
const naOn=()=>!(typeof ST!="undefined"&&ST&&ST.pst==="old"),naHas=id=>(naOn()||naOnly.has(id))&&naAll.has(id);
// What the new drawing shows, where it differs from the painting. h: hair, skin and color as in CW_LOOKS; g: glasses; f: first age with facial hair, or null for none.
const naLab=id=>(naOn()||naOnly.has(id))&&NA.labels[id]||{};
const naGlasses=e=>{const g=naLab(e.i).g;return g===undefined?!!e.gl:!!g};
const naFacial=(e,age)=>{const f=naLab(e.i).f;return f===undefined?!!e.fh:f!==null&&pfBandOf(age)>=pfBandOf(f)};
