"use strict";
// Wide backgrounds that a page stands in: the room behind a desk, a hall behind a question. Drawn by hand as flat planes, three values to a surface and one light, like the people.
//   node tools/scenes/wide.js [key ...]    draws desktop-preview/assets/scenes/<key>.webp and updates index.js; then run tools/qa/repin.js
// Each follows a real place (accuracy.json). Strips (2400x300) stand behind a page head with their foot on the desk; stages (1800x760) stand behind a whole panel, subject right of the middle.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { R, C, EL, P, L, N, G } = require("./draw.js");
let sd = 1; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647; // the same drawing every time
const op = (o, h) => `<g opacity="${o}">${h}</g>`;
const grad = (id, a, b, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${[a, b].map((s, i) => `<stop offset="${i}" stop-color="${s[0]}" stop-opacity="${s[1] ?? 1}"/>`).join("")}</linearGradient>`;
const glow = (id, c, o = .8) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${o}"/><stop offset=".45" stop-color="${c}" stop-opacity="${o * .36}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
const U = id => `url(#${id})`;
const books = (x, y, w, h, s) => { sd = s; let o = "", c = x; const col = [["#8d3f31", "#6b2d24"], ["#3c627f", "#2b4a63"], ["#c8b58c", "#a08c62"], ["#3f6b5b", "#2d4f43"], ["#9a6a3c", "#744c28"], ["#56402f", "#3c2b1f"]]; while (c < x + w - 8) { const b = 12 + rn() * 13, k = h * (.7 + rn() * .28), q = col[rn() * 6 | 0]; if (rn() > .9) { c += 14; continue; } o += R(c, y + h - k, b, k, q[0]) + R(c + b * .66, y + h - k, b * .34, k, q[1]) + (rn() > .45 ? R(c, y + h - k * .8, b, 4, "#dcb765") : ""); c += b + 1.5; } return o; };
const shelf = (x, y, w, rows, rh, s) => R(x - 14, y - 16, w + 28, rows * rh + 40, "#5d3a24") + R(x - 14, y - 16, 10, rows * rh + 40, "#7f5334") + R(x, y, w, rows * rh, "#1d1712") + N(rows, i => books(x + 4, y + i * rh + 6, w - 8, rh - 18, s + i * 97) + R(x, y + i * rh + rh - 12, w, 12, "#7f5334") + R(x, y + i * rh + rh - 4, w, 4, "#4a2c1b")) + R(x - 22, y - 28, w + 44, 14, "#8f6140");
const curtain = (x, w, h, a, b, c, dir) => N(6, i => P(`M${x + i * w / 6} 0h${w / 6}l${dir * 6} ${h}h-${w / 6}z`, [a, b, a, c, a, b][i]));
const lampG = (x, y, s) => G(x, y, s, P("M-58-150h116l22 54H-80z", "#2f7a5c") + P("M10-150h48l22 54H22z", "#1f5a44") + P("M-58-150h28l-14 54h-36z", "#57a283") + R(-80, -98, 160, 7, "#e9d9a4") + R(-4, -92, 9, 74, "#c99a47") + R(2, -92, 3, 74, "#8d6527") + P("M-44 0q4-20 44-20t44 20z", "#c99a47") + P("M4-20q36 2 40 20H8z", "#8d6527"));
const phone = (x, y, s) => G(x, y, s, P("M-50 0l10-34h80l10 34z", "#20242b") + P("M12-34h28l10 34H16z", "#12151a") + P("M-54-40q0-16 20-16h68q20 0 20 16v8h-26v-6h-56v6h-26z", "#2c323b") + C(0, -17, 12, "#c9c1ac") + C(0, -17, 5, "#20242b"));
const papers = (x, y, s) => G(x, y, s, P("M-60 0l6-12H62l-4 12z", "#b9a67c") + P("M-56-12l6-9H64l-4 9z", "#efe5cb") + P("M-52-21l4-8H58l-3 8z", "#d8c9a2"));
const cup = (x, y, s) => G(x, y, s, L("M-6-30l-8-38M2-30l2-46M10-30l12-34", "#d9b45f", 4) + R(-18, -34, 36, 34, "#7b3a2c") + R(6, -34, 12, 34, "#57271d"));
const frame = (x, y, w, h, inner, a = "#c99a47", b = "#8d6527") => R(x + 6, y + 8, w, h, "#0008") + R(x, y, w, h, a) + R(x + w - 7, y, 7, h, b) + R(x, y + h - 7, w, 7, b) + R(x + 9, y + 9, w - 18, h - 18, "#efe3c8") + inner;
// a flag at rest on an indoor staff: cloth gathered at the top, falling in folds
const flag = (x, h, a, b, c, more = "") => R(x, 14, 9, h, "#c99a47") + R(x + 6, 14, 3, h, "#8d6527") + P(`M${x - 4} 14l8-16 8 16z`, "#e6c06a") + P(`M${x + 9} 24l26 6 30 70 16 176-20 8-14-7-16 9-12-8-10 6z`, a) + P(`M${x + 9} 24l14 3 12 110 2 146-14-7-14 9z`, b) + P(`M${x + 35} 30l14 34 10 90 4 126-13 4-3-130z`, c) + P(`M${x + 52} 66l13 34 16 176-14 5-4-124z`, b) + more;
const wain = (a, b, c) => R(0, 226, 2400, 74, a) + R(0, 222, 2400, 9, c) + N(20, i => R(18 + i * 122, 244, 92, 56, b) + R(18 + i * 122, 244, 92, 4, c));
const shaft = (x, w, o, c = "#f3d9a0") => op(o, P(`M${x} 0h${w}l-320 300h-${w * 1.3}z`, c));
const S = {};

// A legislator's office: shelves, a tall window with the statehouse at the end of the day, a green desk lamp (office of a state capitol)
S["wide-legislator"] = { w: 2400, h: 300, d: () => grad("w", ["#20483f"], ["#16332e"]) + glow("lg", "#ffdc8a", .75) + grad("sk", ["#34618a"], ["#eab473"]),
  s: () => R(0, 0, 2400, 300, U("w")) + N(14, i => op(.28, P(`M${i * 190 - 60} 0h90l-120 300h-90z`, i % 2 ? "#2c5b4f" : "#122a26"))) + wain("#4f3120", "#3c2417", "#7f5334")
    // a county map and a clock on the quiet side
    + op(.75, frame(560, 52, 190, 130, P("M590 84l44-12 30 16 50-8 12 40-22 34-60 8-46-10z", "#7fa08c") + P("M634 72l30 16-6 76-24-4z", "#5f8472") + L("M600 130q40-20 60 4t60-10", "#3c627f", 4)))
    + shelf(900, 6, 380, 3, 92, 31)
    // window
    + R(1420, 0, 430, 262, "#d9c9a0") + R(1438, 0, 394, 246, U("sk")) + P("M1438 130l150-40 244 60v96h-394z", "#d98f5a") + op(.55, P("M1470 60h180q-8-20-34-16-16-24-50-10-30-12-44 8-44-2-52 18zM1690 96h130q-10-18-34-12-20-16-44 0-36-4-52 12z", "#f6dcae"))
    + G(1566, 244, .98, R(-170, -66, 340, 66, "#e9dcb9") + R(40, -66, 130, 66, "#bda878") + N(13, i => R(-160 + i * 25, -58, 9, 50, i > 7 ? "#9c8657" : "#c9b78a")) + P("M-58-66L0-96l58 30z", "#f3e8c9") + P("M0-96l58 30H12z", "#bda878") + R(-44, -132, 88, 44, "#e9dcb9") + R(14, -132, 30, 44, "#bda878") + N(6, i => R(-38 + i * 14, -126, 6, 34, "#8f7a4d")) + P("M-46-132q0-62 46-64 46 2 46 64z", "#dca646") + P("M6-196q40 6 40 64H18q0-40-12-64z", "#a06f24") + P("M-30-140q2-36 20-48-6 20-6 48z", "#f4cf80") + R(-7, -212, 14, 18, "#f3e8c9") + R(-2, -226, 4, 16, "#a06f24"))
    + op(.9, P("M1832 246v-62q-38-24-62 6-30-16-64 12v44z", "#2c5142")) + R(1630, 0, 10, 246, "#efe3c8") + R(1438, 92, 394, 8, "#efe3c8") + R(1408, 246, 454, 18, "#efe3c8") + R(1408, 260, 454, 6, "#a08c62")
    + curtain(1366, 84, 268, "#8e3d2f", "#a44b3a", "#6c2b21", -1) + curtain(1820, 84, 268, "#8e3d2f", "#6c2b21", "#a44b3a", 1)
    + shaft(1470, 130, .12) + shaft(1660, 130, .1)
    + frame(1968, 40, 120, 88, R(1990, 62, 76, 5, "#3c627f") + R(1996, 76, 64, 4, "#9fb0b0") + R(1986, 90, 84, 4, "#9fb0b0") + C(2054, 104, 8, "#a44b3a")) + frame(1980, 150, 96, 66, R(1994, 164, 68, 38, "#5b87a0") + P("M1994 202l26-24 20 16 22-12v20z", "#2f5a50"))
    + flag(2140, 290, "#2f567c", "#1f3c5a", "#4a78a0")
    + EL(2300, 190, 330, 260, U("lg")) + lampG(2290, 300, 1.15) + papers(1180, 300, 1) + cup(1310, 300, 1) + phone(1960, 300, .95) };

// A governor's study: paneled walnut, tall lamps, garden window
S["wide-governor"] = { w: 2400, h: 300, d: () => grad("w", ["#4a2d1e"], ["#2e1b12"]) + glow("lg", "#ffd98a", .8) + grad("sk", ["#6f9db5"], ["#dce4cf"]),
  s: () => R(0, 0, 2400, 300, U("w")) + N(13, i => R(20 + i * 186, 0, 150, 200, "#3c2417") + R(20 + i * 186, 0, 6, 200, "#6b4530") + R(20 + i * 186, 194, 150, 6, "#6b4530") + P(`M${26 + i * 186} 0h60l-60 120z`, "#4a2e1f")) + R(0, 212, 2400, 12, "#8a5a38") + N(13, i => R(20 + i * 186, 236, 150, 64, "#3c2417") + R(20 + i * 186, 236, 150, 4, "#6b4530"))
    + frame(820, 20, 250, 168, R(829, 29, 232, 150, "#8fb0ba") + P("M829 120l70-50 60 34 52-26 50 30v71H829z", "#5c8a78") + P("M829 150q80-24 130 0t102-8v37H829z", "#3b6a58") + P("M940 179l30-40 24 40z", "#c8b58c"))
    + [1250, 1470, 1690].map(x => R(x, 0, 176, 232, "#efe3c8") + R(x + 12, 0, 152, 220, U("sk")) + P(`M${x + 12} 220v-90q30-40 62-12 34-40 90-4v106z`, "#4f8166") + P(`M${x + 12} 220v-44q50-30 152 6v38z`, "#2f5a48") + R(x + 84, 0, 7, 220, "#efe3c8") + R(x + 12, 104, 152, 6, "#efe3c8") + R(x - 8, 220, 192, 16, "#efe3c8") + R(x - 8, 232, 192, 5, "#a08c62")).join("")
    + curtain(1160, 92, 250, "#2d5a70", "#3b7088", "#1e4253", -1) + curtain(1864, 92, 250, "#2d5a70", "#1e4253", "#3b7088", 1) + R(1150, 0, 820, 12, "#c99a47") + shaft(1300, 110, .13) + shaft(1520, 110, .12) + shaft(1740, 110, .1)
    + flag(2030, 290, "#2f567c", "#1f3c5a", "#4a78a0") + EL(2280, 190, 340, 270, U("lg")) + lampG(2280, 300, 1.2) + papers(1110, 300, 1.1) + phone(1980, 300, .9) + G(720, 300, 1, R(-44, -40, 88, 40, "#8d3f31") + R(-50, -60, 92, 22, "#3c627f") + R(-40, -76, 84, 18, "#c8b58c")) };

// The Oval Office: three tall windows behind the desk, gold curtains, two flags, curved wall
S["wide-president"] = { w: 2400, h: 300, d: () => grad("w", ["#d3c19a"], ["#a98f63"]) + glow("lg", "#ffe3a0", .7) + grad("sk", ["#8db4c6"], ["#e9ead6"]) + grad("dk", ["#1a1420", .0], ["#1a1420", .0]) + grad("lf", ["#131a26"], ["#131a26", 0], 1, 0),
  s: () => R(0, 0, 2400, 300, U("w")) + N(30, i => op(.35, R(i * 80, 0, 38, 300, i % 2 ? "#e0cfa8" : "#bba274"))) + P("M0 0H2400V26Q1200 62 0 26z", "#efe6cf") + P("M0 26Q1200 62 2400 26v10Q1200 72 0 36z", "#b59c6a") + R(0, 250, 2400, 50, "#efe6cf") + R(0, 246, 2400, 6, "#b59c6a")
    + frame(700, 70, 130, 150, R(709, 79, 112, 132, "#5f7f86") + P("M730 211q0-60 35-62 36 2 36 62z", "#2b3b4b") + C(765, 128, 21, "#d6b48c") + P("M770 107q20 4 16 30l-12 12z", "#a98355"))
    + [1180, 1440, 1700].map(x => R(x, 46, 168, 214, "#f6efdc") + R(x + 12, 58, 144, 196, U("sk")) + P(`M${x + 12} 254v-80q34-34 70-8 30-30 74 0v88z`, "#4f8166") + P(`M${x + 12} 254v-36q60-24 144 4v32z`, "#2f5a48") + R(x + 81, 58, 6, 196, "#f6efdc") + N(3, i => R(x + 12, 100 + i * 48, 144, 5, "#f6efdc"))).join("")
    + [1116, 1376, 1636, 1896].map((x, i) => N(5, j => P(`M${x + j * 13} 40h13l${i < 2 ? -3 : 3} 220h-13z`, ["#c9952f", "#e2b450", "#a87820", "#d5a23c", "#a87820"][j])) + P(`M${x - 8} 40h80v26q-40 20-80 0z`, "#e2b450") + P(`M${x + 30} 40h42v26q-22 11-42 10z`, "#a87820")).join("")
    + shaft(1210, 110, .2, "#fff3cf") + shaft(1480, 110, .18, "#fff3cf") + shaft(1740, 110, .16, "#fff3cf")
    + flag(1036, 290, "#efe3cb", "#b43f38", "#b43f38", P("M1045 24l26 6 30 70 6 64q-30 8-62-4z", "#24466b") + P("M1045 24l14 3 10 138-24-5z", "#183453") + N(7, i => C([1064, 1082, 1074, 1092, 1060, 1084, 1098][i], [62, 74, 98, 112, 126, 140, 150][i], 3, "#f3ead2")) + P("M1082 168l10 0 8 110-12 4z", "#8f2f2a")) + flag(2010, 290, "#24466b", "#183453", "#365f8c", C(2056, 176, 15, "#dcb765") + C(2056, 176, 9, "#24466b"))
    + EL(2260, 180, 330, 260, U("lg")) + G(2260, 300, 1.15, P("M-54-150h108l26 62H-80z", "#f6e6ba") + P("M10-150h44l26 62H26z", "#d9bb78") + R(-5, -88, 10, 24, "#c99a47") + P("M-24-64h48l8 30q-8 34-32 34t-32-34z", "#2d5a8a") + P("M6-64h18l8 30q-8 32-26 34z", "#1d3f65")) + phone(1900, 300, .95) + papers(1290, 300, 1.1)
    + R(0, 0, 1500, 300, "#0000") };

// The top of a walnut desk, lamp light falling from the upper right
S["wide-desk"] = { w: 1600, h: 1000, d: () => grad("b", ["#4c2e1c"], ["#2a180e"]) + `<radialGradient id="p" cx=".86" cy="0" r=".95"><stop offset="0" stop-color="#ffcf7d" stop-opacity=".62"/><stop offset=".4" stop-color="#e79a4b" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity=".34"/></radialGradient>`,
  s: () => { sd = 77; return R(0, 0, 1600, 1000, U("b")) + N(5, i => op(.5, R(0, i * 200, 1600, 200, ["#4a2c1a", "#3f2516", "#4f301d", "#40261a", "#482b1a"][i])) + R(0, i * 200 + 197, 1600, 3, "#1e1109"))
    + N(150, i => { const y = rn() * 1000, x = rn() * 1500 - 100, w = 260 + rn() * 900, d = (rn() - .5) * 16; return op((.1 + rn() * .22).toFixed(2), L(`M${x.toFixed(0)} ${y.toFixed(0)}q${(w / 2).toFixed(0)} ${d.toFixed(1)} ${w.toFixed(0)} 0`, rn() > .5 ? "#7f5334" : "#1e1109", (1 + rn() * 2.4).toFixed(1))); })
    + N(4, i => { const x = 220 + i * 390, y = 110 + (i * 290) % 800; return op(.3, EL(x, y, 46, 9, "#1e1109") + EL(x, y, 30, 5, "#5f3a23") + L(`M${x - 150} ${y}q150-40 300 0M${x - 150} ${y}q150 40 300 0`, "#1e1109", 2)); }) + R(0, 0, 1600, 1000, U("p")) + R(0, 0, 1600, 5, "#a06a40"); } };
// Letter paper: fibers and a slightly darker edge
S["wide-paper"] = { w: 900, h: 900, d: () => grad("b", ["#f2e8d1"], ["#ebdfc4"]), s: () => { sd = 9; return R(0, 0, 900, 900, "#efe5cc") + N(260, i => op((.1 + rn() * .2).toFixed(2), L(`M${(rn() * 900).toFixed(0)} ${(rn() * 900).toFixed(0)}q${(rn() * 14 - 7).toFixed(0)} ${(rn() * 10).toFixed(0)} ${(rn() * 30 - 15).toFixed(0)} ${(rn() * 16 - 8).toFixed(0)}`, rn() > .5 ? "#c9b78f" : "#fffaf0", 1))); } };

// ---- stages, 1800x760 ----
// heads and shoulders from behind, cut from paper: a dark shape, one lit edge toward the light at lx
const head = (x, y, s, lx, base, lit, k) => { const d = x < lx ? 1 : -1; return G(x, y, s, [
  P("M-74 120q0-58 42-72l20-10v-20h24v20l20 10q42 14 42 72z", base) + EL(0, -12, 29, 36, base) + `<g transform="scale(${d} 1)">${P("M14-44q18 12 15 36-2 20-13 30l-6-4q12-26 4-62zM22 42l12 6q36 14 40 62h-12q-6-48-40-68z", lit)}</g>`,
  P("M-70 120q0-58 40-72l20-10v-20h20v20l20 10q40 14 40 72z", base) + P("M-34-16q-2-38 34-38t34 38q4 30 8 56-42 16-84 0 6-26 8-56z", base) + `<g transform="scale(${d} 1)">${P("M14-50q20 12 20 34t8 54l-14 4q0-52-14-92zM30 46q36 14 40 64h-11q-6-46-36-62z", lit)}</g>`,
  P("M-80 120q0-60 46-74l20-8v-20h28v20l20 8q46 14 46 74z", base) + EL(0, -10, 31, 34, base) + P("M-34-14q0-34 34-34t34 34l10 4h-88z", base) + `<g transform="scale(${d} 1)">${P("M12-44q20 8 20 34l10 4h-26zM24 42q48 14 54 68h-13q-6-50-42-64z", lit)}</g>`][k % 3]); };
const crowd = (rows, lx, seed) => { sd = seed; return rows.map(([y, sc, step, base, lit]) => { let o = "", i = 0; for (let x = -40 + rn() * 60; x < 1860; x += step * (.82 + rn() * .36)) if (rn() > .07) o += head(x, y + rn() * 16 * sc, sc * (.92 + rn() * .16), lx, base, lit, [0, 1, 0, 1, 2, 1, 0][rn() * 7 | 0]), i++; return o; }).join(""); };
const buntings = (x, y, w, n) => N(n, i => { const a = x + i * w, r = w / 2; return P(`M${a} ${y}h${w}a${r} ${r * .86} 0 0 1-${w} 0z`, "#a8392f") + P(`M${a + w * .14} ${y}h${w * .72}a${r * .72} ${r * .62} 0 0 1-${w * .72} 0z`, "#efe3c8") + P(`M${a + w * .28} ${y}h${w * .44}a${r * .44} ${r * .38} 0 0 1-${w * .44} 0z`, "#24466b") + P(`M${a + r} ${y}h${r}a${r} ${r * .86} 0 0 1-${r} ${r * .86}z`, "#0b1220") .replace("<path", '<path opacity=".22"'); });
const spot = (x, y, tx, ty, w, o, c = "#ffe2a0") => op(o, P(`M${x - 14} ${y}h28L${tx + w} ${ty}H${tx - w}z`, c)) + op(o * .9, P(`M${x - 8} ${y}h16L${tx + w * .55} ${ty}H${tx - w * .55}z`, c));

// A town hall the evening of a public meeting: a lit lectern nobody stands at yet, and the town in its chairs
S["wide-hall"] = { w: 1800, h: 760, d: () => grad("w", ["#1b3350"], ["#122238"]) + glow("lg", "#ffe0a0", .95) + grad("fl", ["#3a2618"], ["#150d09"]) + grad("bk", ["#31506b"], ["#1c3149"]),
  s: () => R(0, 0, 1800, 760, U("w")) + N(5, i => op(.35, P(`M${i * 220 - 60} 0h110l-170 480h-110z`, "#2a4a6c")))
    // tall night windows on the quiet side
    + [90, 330, 570].map(x => P(`M${x} 330V110q0-64 60-64t60 64v220z`, "#8a5f3a") + P(`M${x + 10} 320V112q0-54 50-54t50 54v208z`, "#0f1d33") + P(`M${x + 10} 320v-66q40-30 100-8v74z`, "#17324a") + R(x + 57, 58, 6, 262, "#8a5f3a") + R(x + 10, 150, 100, 5, "#8a5f3a") + R(x + 10, 232, 100, 5, "#8a5f3a") + C(x + 30, 100, 2.5, "#efe3c8") + C(x + 86, 128, 2, "#efe3c8") + R(x - 10, 330, 140, 12, "#8a5f3a")).join("")
    + R(0, 372, 820, 12, "#6b4530") + R(0, 384, 820, 120, "#3c2417") + N(7, i => R(16 + i * 118, 398, 92, 90, "#2e1b12"))
    // the stage
    + R(800, 0, 1000, 500, "#4f3120") + R(800, 0, 26, 500, "#7f5334") + R(1774, 0, 26, 500, "#7f5334") + R(842, 36, 916, 420, U("bk")) + N(7, i => op(.5, P(`M${842 + i * 140} 36h70l-60 420h-70z`, "#3f6484")))
    + EL(1300, 250, 430, 300, U("lg")) + N(8, i => P(`M${842 + i * 17} 36h17l${-4 + i} 420h-17z`, ["#a8392f", "#7c2821", "#b9473a", "#8f3027"][i % 4]) + P(`M${1758 - i * 17} 36h-17l${4 - i} 420h17z`, ["#7c2821", "#a8392f", "#6a211b", "#8f3027"][i % 4])) + P("M826 20h948v40q-60 34-118 0-60 34-118 0-60 34-119 0-60 34-118 0-60 34-119 0-60 34-118 0-60 34-119 0-60 34-119 0z", "#8f3027") + P("M1300 20h474v40q-60 34-118 0-60 34-118 0-60 34-119 0-60 34-119 0z", "#7c2821") + R(820, 12, 960, 12, "#c99a47")
    + R(842, 448, 916, 16, "#a0673d") + R(826, 464, 948, 60, "#5d3a24") + buntings(842, 464, 114.5, 8)
    + flag(1560, 434, "#efe3cb", "#b43f38", "#b43f38", P("M1569 24l26 6 30 70 6 64q-30 8-62-4z", "#24466b") + P("M1569 24l14 3 10 138-24-5z", "#183453")).replace(/^/, '<g transform="translate(0 150) scale(1 .69)">') + "</g>"
    + spot(900, 0, 1300, 452, 130, .16) + spot(1700, 0, 1300, 452, 110, .1)
    // the lectern
    + EL(1300, 452, 150, 14, "#f3cf86") + G(1300, 452, 1.5, P("M-44-112h88l8-16H-52z", "#d99a5b") + P("M-40-112h80l-8 112h-64z", "#a0673d") + P("M6-112h34l-8 112H6z", "#74472a") + R(-46, -6, 92, 8, "#d99a5b") + P("M0-88l7 15 17 2-12 11 3 17-15-8-15 8 3-17-12-11 17-2z", "#f3cf86") + L("M-12-128q-4-30 6-44M12-128q4-28-4-40", "#20242b", 3.4) + EL(-5, -176, 6, 10, "#20242b") + EL(7, -172, 6, 10, "#20242b"))
    + R(0, 504, 826, 256, U("fl")) + R(826, 524, 974, 236, U("fl")) + op(.35, P("M1170 524h260l150 236H1020z", "#8a5a38"))
    + crowd([[520, .62, 86, "#1a2436", "#c98f54"], [590, .84, 118, "#121a29", "#a56f40"], [680, 1.12, 156, "#0b111c", "#6e4a30"]], 1300, 41) };
require("./wide-places.js")({ S, op, grad, glow, U, rn, head, crowd, books, shelf, flag, spot, buntings, frame, lampG });
require("./start-places.js")({ S, op, grad, glow, U, rn });
require("./start-desk.js")({ S, op, grad, rn, seed: v => (sd = v) });
module.exports = { S };
if (require.main === module) (async () => {
  const dst = path.join(__dirname, "..", "..", "desktop-preview", "assets", "scenes"), out = process.env.OUT || dst, keys = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(S);
  const { chromium } = require("playwright"), b = await chromium.launch(), p = await (await b.newContext()).newPage(), ix = path.join(dst, "index.js"), js = fs.readFileSync(ix, "utf8"), at = js.indexOf("=") + 1, m = JSON.parse(js.slice(at).trim().replace(/;$/, ""));
  for (const k of keys) {
    const { w, h, d, s } = S[k], z = h === 760 || k === "start-street" ? 1.5 : 1, svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * z}" height="${h * z}" viewBox="0 0 ${w} ${h}"><defs>${d()}<filter id="gr" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .45  0 0 0 0 .4  0 0 0 .9 -.36"/></filter></defs>${s()}<rect width="${w}" height="${h}" filter="url(#gr)" opacity="${k.startsWith("start-") || k === "wide-street" ? 0 : .16}"/></svg>`;
    const u = await p.evaluate(async ([s, w, h, pt, wb, cell]) => { const i = new Image(); i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s); await i.decode(); const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.drawImage(i, 0, 0); if (pt) { const d = x.getImageData(0, 0, w, h); (0, eval)("(" + pt + ")")(d.data, w, h, { cell, facet: .05, bounce: .32, wobble: wb }); x.putImageData(d, 0, 0); } return c.toDataURL("image/webp", .9); }, [svg, w * z, h * z, k.startsWith("start-") || k === "wide-street" ? require("./paint.js").toString() : "", k.startsWith("start-desk") ? .12 : .42, k.startsWith("start-") ? 84 * z : 84]);
    const f = Buffer.from(u.split(",")[1], "base64"); fs.writeFileSync(path.join(out, k + ".webp"), f); m[k] = { file: k + ".webp", width: w * z, height: h * z, bytes: f.length, sha256: crypto.createHash("sha256").update(f).digest("hex") }; console.log(k, f.length);
  }
  if (out === dst) fs.writeFileSync(ix, js.slice(0, at) + " " + JSON.stringify(m, null, 2) + ";\n"); await b.close();
})();
