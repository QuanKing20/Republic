"use strict";
// Background pictures, drawn by hand as flat shapes in the style of printart.js ("Life before politics"). Each follows a real place (photos.json).
//   node tools/scenes/draw.js [key ...]      draws desktop-preview/assets/scenes/<key>.webp (1600x900) and updates index.js; then run tools/qa/repin.js
// The page shows the top right of a picture and fades its left half, so the subject stands right of the middle and in the upper half.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const K = { ink: "#0d1724", deep: "#142437", navy: "#1c3450", blue: "#2b4d6e", steel: "#4d7390", mist: "#8fadbd", pale: "#c9d6d6", cream: "#efe3c8", sand: "#cfb88d", gold: "#e6b45a", wood: "#7a4a2e", oak: "#a0673d", rust: "#9c4a38", pine: "#2f5a50", leaf: "#4d7d64", dark: "#4b2c20" };
const R = (x, y, w, h, c, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"${r ? ` rx="${r}"` : ""} fill="${K[c] || c}"/>`;
const C = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${K[c] || c}"/>`;
const EL = (x, y, a, b, c) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${K[c] || c}"/>`;
const P = (d, c) => `<path d="${d}" fill="${K[c] || c}"/>`;
const L = (d, c, w) => `<path d="${d}" fill="none" stroke="${K[c] || c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const N = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const G = (x, y, s, h) => `<g transform="translate(${x} ${y}) scale(${s})">${h}</g>`;
const sky = (a = "blue", b = "steel") => R(0, 0, 1600, 900, a) + P("M0 560 1600 60V420L0 900z", b);
const wall = (a = "navy", b = "blue") => R(0, 0, 1600, 900, a) + `<g opacity=".22">${P("M900 0h420L880 900H420z", b)}</g>`;
const cloud = (x, y, s, c = "mist") => G(x, y, s, P("M0 60h300q10-34-34-36-10-40-58-30-24-40-72-20-36 14-32 44-34-10-46 14-50-4-58 28z", c));
const tree = (x, y, s, a = "pine", b = "leaf") => G(x, y, s, R(-9, 60, 18, 120, "dark") + C(0, 0, 78, a) + C(-56, 42, 58, a) + C(58, 44, 60, a) + C(18, -22, 46, b) + C(-44, 24, 32, b) + C(66, 30, 30, b));
const win = (x, y, w, h, a = "navy", f = "cream") => R(x - 5, y - 5, w + 10, h + 10, f) + R(x, y, w, h, a) + R(x + w / 2 - 2, y, 4, h, f) + R(x, y + h / 2 - 2, w, 4, f);
const arch = (x, y, w, h, c) => P(`M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}z`, c);
const column = (x, y, w, h, a = "cream", b = "sand") => R(x, y, w, h, a) + R(x + w * .62, y, w * .38, h, b) + R(x - w * .22, y - w * .32, w * 1.44, w * .32, a) + R(x - w * .22, y + h, w * 1.44, w * .3, a);
const books = (x, y, w, h, seed = 1) => { let o = "", cx = x, i = seed; const col = ["rust", "steel", "cream", "pine", "oak", "mist", "wood", "sand"]; while (cx < x + w - 10) { const bw = 13 + (i * 7) % 12, bh = h * (.72 + ((i * 13) % 7) / 25); if (cx + bw > x + w) break; o += R(cx, y + h - bh, bw - 2, bh, col[(i * 5 + (i >> 2)) % 8]) + R(cx + 2, y + h - bh + 9, bw - 6, 5, i % 3 ? "gold" : "ink"); cx += bw; i++; if (i % 11 === 0) cx += 16; } return o; };
const shelf = (x, y, w, rows, rh, seed = 3) => R(x - 12, y - 12, w + 24, rows * rh + 24, "wood") + R(x, y, w, rows * rh, "ink") + N(rows, i => books(x + 4, y + i * rh + 10, w - 8, rh - 24, seed + i * 5) + R(x, y + i * rh + rh - 14, w, 14, "oak"));
const chair = (x, y, s, a = "ink", b = "blue") => G(x, y, s, P("M-46 0q0-26 46-26t46 26l8 120h-108z", a) + P("M-32 6q0-16 32-16t32 16l5 90h-74z", b) + R(-62, 112, 124, 26, a, 8) + R(-6, 138, 12, 44, a) + R(-44, 178, 88, 10, a, 5));
const lamp = (x, y, s) => G(x, y, s, P("M-70 0 -44-84h88L70 0z", "cream") + P("M10-84h34L70 0H26z", "sand") + R(-4, 0, 8, 18, "gold") + P("M-22 18h44l10 52q-10 34-32 34t-32-34z", "rust") + R(-30, 104, 60, 12, "gold", 4));
// The flag of Executive Order 10834: 13 stripes, 50 stars, 1.9 to 1, canton 7 stripes deep and 0.76 long. h is its height.
const flag = (x, y, h) => R(x, y, h * 1.9, h, "#f3ecdc") + N(7, i => R(x, y + i * 2 * h / 13, h * 1.9, h / 13, "#a63a33")) + R(x, y, h * .76, h * 7 / 13, "#1f3a63") + N(9, j => N(j % 2 ? 5 : 6, i => C(x + h * .063 * (1 + 2 * i + j % 2), y + h * .054 * (1 + j), h * .0308, "#f3ecdc")));
// Things set evenly around a drum, seen from the front: closer together and narrower toward the sides.
const round = (n, r, f) => N(n, i => { const a = (-1 + 2 * (i + .5) / n) * 1.4, c = Math.cos(a); return f(r * Math.sin(a), c, a); });
const S = {};
module.exports = { S, K, R, C, EL, P, L, N, G, sky, wall, cloud, tree, win, arch, column, books, shelf, chair, lamp };
// The same flag in a light wind: every stripe follows one wave, and the far end drops a little.
const flagWave = (x, y, h) => { const w = h * 1.9, dy = u => y + h * (.13 * Math.sin(u * 6.6) * (.25 + u) + .2 * u * u), ln = (a, b, v) => N(13, i => `${i ? "L" : ""}${(x + w * (a + (b - a) * i / 12)).toFixed(1)} ${(dy(a + (b - a) * i / 12) + h * v).toFixed(1)}`), box = (a, b, v0, v1, c) => P(`M${ln(a, b, v0)}L${ln(b, a, v1)}z`, c);
  return box(0, 1, 0, 1, "#f3ecdc") + N(7, i => box(0, 1, i * 2 / 13, (i * 2 + 1) / 13, "#a63a33")) + box(0, .4, 0, 7 / 13, "#1f3a63") + N(9, j => N(j % 2 ? 5 : 6, i => { const u = .063 * (1 + 2 * i + j % 2) / 1.9; return C((x + w * u).toFixed(1), (dy(u) + h * .054 * (1 + j)).toFixed(1), (h * .0308).toFixed(2), "#f3ecdc"); })) + `<g opacity=".16">${box(.3, .5, 0, 1, "ink") + box(.78, 1, 0, 1, "ink")}</g>`; };
// The White House, south front, measured on the photograph: a half-round portico of six columns 22.6 degrees apart, seen from the lawn, so every level above the eye rises toward the middle.
S["president-office"] = () => { const X = 1100, r = 225, E = 505, rise = y => (E - y) * .075, Y = (y, a) => y + rise(y) * (1 - Math.cos(a)), D = Math.PI / 180,
  band = (y0, y1, q, c) => P(`M${X - q} ${y0 + rise(y0)}A${q} ${Math.abs(rise(y0)) + .01} 0 0 ${y0 < E ? 1 : 0} ${X + q} ${y0 + rise(y0)}V${y1 + rise(y1)}A${q} ${Math.abs(rise(y1)) + .01} 0 0 ${y1 < E ? 0 : 1} ${X - q} ${y1 + rise(y1)}z`, c),
  at = (d, q = r) => [X + q * Math.sin(d * D), Math.cos(d * D)], bays = [-45.2, -22.6, 0, 22.6, 45.2],
  pane = (x, y, w, h, c) => R(x - w / 2 - 4, y - 5, w + 8, h + 8, "cream") + R(x - w / 2, y, w, h, "navy") + P(`M${x - w / 2} ${y + h * .45}L${x + w / 2} ${y + h * .2}V${y}H${x - w / 2}z`, "blue") + R(x - 1.5, y, 3, h, "cream") + N(2, i => R(x - w / 2, y + h * (i + 1) / 3 - 1, w, 2.5, "cream")),
  bal = (x0, x1, y) => R(x0, y, x1 - x0, 7, "cream") + R(x0, y + 26, x1 - x0, 8, "cream") + R(x0, y + 7, x1 - x0, 19, "sand") + N(Math.floor((x1 - x0) / 9), i => R(x0 + 2 + i * 9, y + 7, 5, 19, "cream")) + N(Math.ceil((x1 - x0) / 92), i => R(x0 + i * 92, y - 2, 16, 36, "cream"));
  const wing = (x0, x1, xs) => R(x0, 240, x1 - x0, 330, "cream") + bal(x0, x1, 206) + R(x0, 240, x1 - x0, 6, "sand") + R(x0, 262, x1 - x0, 4, "sand") + R(x0, 498, x1 - x0, 8, "sand") + xs.map(x => pane(x, 296, 36, 72) + pane(x, 410, 36, 80) + P(`M${x - 28} 402l28-14 28 14z`, "sand") + pane(x, 522, 30, 34)).join("");
  const stair = m => G(X, 0, 1, `<g transform="scale(${m} 1)">${P("M196 500h34q26 6 44 70H196z", "sand") + N(6, i => R(214 + i * 9, 506 + i * 11, 20, 5, "cream")) + L("M228 486q30 8 50 66", "ink", 3) + N(4, i => L(`M${232 + i * 13} ${490 + i * 14}v22`, "ink", 2)) }</g>`);
  return sky("blue", "steel") + cloud(1370, 70, .7) + cloud(640, 60, .8)
  // roof: chimneys, the low top floor and the staff on it
  + R(560, 190, 1040, 22, "steel") + [-306, -117, 117, 306].map(d => R(X + d - 19, 138, 38, 66, "cream") + R(X + d + 5, 138, 14, 66, "sand") + R(X + d - 24, 130, 48, 10, "cream") + R(X + d - 9, 120, 7, 11, "sand") + R(X + d + 4, 122, 7, 9, "sand")).join("")
  + P("M990 200l14-22h192l14 22z", "steel") + P("M1004 178l96-12 96 12z", "mist") + N(6, i => R(1014 + i * 30, 182, 20, 12, "navy")) + R(1097, 30, 6, 138, "pale") + P("M1088 168h24l-6-10h-12z", "pale") + C(1100, 27, 6, "gold") + flagWave(1104, 36, 50)
  + wing(520, 880, [560, 650, 740, 830]) + wing(1320, 1600, [1370, 1460, 1550])
  // behind the columns: the curved wall in shade, two floors of windows, the balcony between them
  + band(262, 506, r - 4, "sand") + `<g opacity=".28">${band(262, 300, r - 4, "oak")}</g>` + bays.map((d, i) => { const [x, c] = at(d, r - 8), w = 36 * c; return pane(x, Y(304, d * D), w, 74) + pane(x, Y(428, d * D), w, 76) + (i % 2 ? P(`M${x - w / 2 - 8} ${Y(420, d * D)}l${w / 2 + 8}-12 ${w / 2 + 8} 12z`, "cream") : P(`M${x - w / 2 - 8} ${Y(420, d * D)}q${w / 2 + 8}-20 ${w + 16} 0z`, "cream")); }).join("")
  + band(392, 404, r + 2, "cream") + band(404, 408, r + 2, "oak") + N(45, i => { const [x] = at(-66 + i * 3, r); return R((x - .8).toFixed(1), Y(372, (-66 + i * 3) * D).toFixed(1), 1.6, 21, "ink"); }) + band(370, 373, r, "ink")
  // ground floor under the porch, with its arches, and the two curved stairs
  + band(514, 570, r, "cream") + band(508, 520, r + 8, "cream") + band(520, 524, r + 4, "sand") + bays.map(d => { const [x, c] = at(d, r - 4); return arch(x - 15 * c, 530, 30 * c, 46, "navy"); }).join("") + stair(1) + stair(-1)
  // six round columns with scrolled tops and square feet
  + [-56.5, -33.9, -11.3, 11.3, 33.9, 56.5].map(d => { const [x] = at(d), a = d * D, t = Y(284, a), b = 500 + 4 * Math.cos(a); return P(`M${x - 10} ${t + 10}h20l2 ${b - t - 16}h-24z`, "cream") + P(`M${x + 3} ${t + 10}h7l2 ${b - t - 16}h-9z`, "sand") + P(`M${x + 8} ${t + 10}h2l2 ${b - t - 16}h-4z`, "oak") + C(x - 10, t + 6, 5.5, "cream") + C(x + 10, t + 6, 5.5, "sand") + R(x - 13, t - 1, 26, 7, "cream") + R(x - 13, b - 8, 26, 5, "cream") + R(x - 16, b - 3, 32, 11, "cream") + R(x + 5, b - 3, 11, 11, "sand"); }).join("")
  // the entablature and the balustrade run round the bow in the same curve
  + band(240, 284, r + 6, "cream") + band(262, 265, r + 6, "sand") + band(280, 284, r + 6, "sand") + band(232, 242, r + 14, "cream") + band(242, 245, r + 12, "oak") + band(190, 234, r + 4, "sand") + band(190, 197, r + 6, "cream") + band(216, 234, r + 6, "cream")
  + N(66, i => { const d = -81 + i * 2.5, [x, c] = at(d, r + 4); return i % 9 === 0 ? R(x - 9 * c, Y(188, d * D), 18 * c, 34, "cream") : R(x - 2.6 * c, Y(196, d * D), 5.2 * c, 22, "cream"); })
  // lawn, hedge and trees
  + R(0, 570, 1600, 330, "pine") + P("M0 660Q800 590 1600 660V900H0z", "leaf") + [820, 868, 1332, 1382].map((x, i) => EL(x, 566, 34, 22 + i % 2 * 6, i % 2 ? "leaf" : "pine")).join("") + EL(1100, 676, 150, 22, "pale") + EL(1100, 673, 132, 15, "steel") + [-104, -62, 0, 62, 104].map((d, i) => L(`M${X + d} 672q${-d * .1}-${[40, 56, 74, 56, 40][i]} ${-d * .3} -8`, "pale", 4)).join("") + P("M1092 672q2-60 8-70 6 10 8 70z", "pale")
  + tree(570, 400, 1.6) + tree(742, 486, .95) + tree(1560, 420, 1.5) + tree(1462, 500, .9); };
const dome = (x, y, s) => G(x, y, s, /* Freedom, robed, on her pedestal */ P("M-9-282l2-16h14l2 16z", "sand") + P("M-10-298q-1-22 3-36h12q7 16 6 36z", "dark") + P("M4-334q7 16 6 36H3z", "oak") + C(0, -339, 5, "dark") + P("M-6-341q6-9 12 0z", "oak") + R(-20, -282, 40, 9, "cream") + round(6, 22, (a, c) => R(a - 2.6 * c, -274, 5.2 * c, 52, "cream")) + R(-30, -222, 60, 12, "cream") + P("M-34-210h68l10 16h-88z", "sand")
  + P("M-150-40q0-154 150-156t150 156z", "cream") + P("M10-196q140 6 140 156H92Q90-140 10-196z", "sand") + [-1.15, -.78, -.4, 0, .4, .78, 1.15].map(a => { const k = Math.sin(a); return L(`M${150 * k}-42Q${142 * k}-150 ${30 * k}-194`, "mist", 4); }).join("") + [-.97, -.59, -.2, .2, .59, .97].map(a => { const k = Math.sin(a), c = Math.cos(a); return EL(144 * k, -80 + 5 * c, 7.5 * c, 11, "navy"); }).join("")
  + R(-166, -42, 332, 16, "cream") + R(-150, -26, 300, 44, "sand") + round(15, 150, (a, c) => R(a - 7 * c, -20, 14 * c, 34, "navy")) + R(-178, 18, 356, 14, "cream") + R(-160, 32, 320, 96, "steel") + round(20, 161, (a, c) => R(a - 6.5 * c, 32, 13 * c, 96, a > 84 ? "sand" : "cream")) + R(-180, 128, 360, 18, "cream") + R(-196, 146, 392, 40, "sand") + R(-196, 146, 392, 10, "cream"));
// The Capitol, front, both wings
S["house-office"] = () => sky("blue", "steel") + cloud(1260, 90, 1) + cloud(640, 110, .9) + dome(1080, 340, .88)
  + R(560, 500, 1040, 190, "cream") + R(560, 500, 1040, 12, "pale") + P("M930 500 1080 440l150 60z", "cream") + P("M962 494 1080 450l118 44z", "sand") + R(930, 500, 300, 14, "cream") + R(940, 514, 280, 176, "steel") + N(8, i => column(948 + i * 36, 524, 16, 156))
  + N(8, i => win(590 + i * 42, 534, 20, 44) + win(590 + i * 42, 612, 20, 44)) + N(8, i => win(1262 + i * 42, 534, 20, 44) + win(1262 + i * 42, 612, 20, 44))
  + R(0, 690, 1600, 210, "pine") + N(5, i => R(900 - i * 22, 690 + i * 14, 360 + i * 44, 14, i % 2 ? "sand" : "cream")) + tree(640, 640, 1.1) + tree(1510, 640, 1.2) + tree(760, 690, .7);
// The Capitol dome over trees at dusk
S["senate-office"] = () => R(0, 0, 1600, 900, "navy") + P("M0 420 1600 140V900H0z", "blue") + P("M0 640 1600 380V900H0z", "rust") + `<g opacity=".55">${P("M0 640 1600 380V470L0 730z", "gold")}</g>` + C(780, 130, 40, "cream") + dome(1150, 420, 1.15) + R(700, 634, 900, 160, "sand") + R(700, 634, 900, 14, "cream") + N(18, i => R(726 + i * 50, 660, 22, 120, "cream"))
  + tree(760, 560, 1.5, "ink", "pine") + tree(1500, 580, 1.4, "ink", "pine") + tree(980, 720, 1, "ink", "pine") + tree(1290, 730, 1, "ink", "pine") + R(0, 780, 1600, 120, "ink");
// Desk before a garden window, two lamps (Lilly House)
S["governor-office"] = () => wall("deep", "navy") + R(760, 0, 640, 520, "wood") + [790, 1012, 1234].map((x, k) => R(x, 24, 136, 470, "pale") + P(`M${x} 494v-170q40-60 70-20 30-50 66-10v200z`, "leaf") + P(`M${x} 494v-96q60-40 136 0v96z`, "pine") + R(x + 64, 24, 9, 470, "oak") + [150, 300].map(y => R(x, y, 136, 9, "oak")).join("")).join("")
  + P("M690 0h150q-10 260-60 520h-110z", "rust") + P("M800 0h40q-10 260-60 520h-40q50-260 60-520z", "#7c382b") + P("M1470 0h-150q10 260 60 520h110z", "rust") + P("M1360 0h-40q10 260 60 520h40q-50-260-60-520z", "#7c382b")
  + G(1080, 330, 1.2, P("M-70 0q0-60 70-60t70 60v120h-140z", "ink") + P("M-54 6q0-46 54-46t54 46v100h-108z", "leaf") + P("M8-39q46 4 46 45v100H24V6q0-30-16-45z", "pine") + [[-34, 4], [0, -14], [34, 4], [-34, 44], [0, 30], [34, 44]].map(([a, b]) => C(a, b, 3.4, "gold")).join("")) + lamp(850, 340, 1.05) + lamp(1310, 340, 1.05)
  + P("M740 460h680l30 34H710z", "oak") + R(740, 494, 680, 26, "wood") + R(760, 520, 640, 200, "dark") + R(790, 540, 170, 160, "wood") + R(1200, 540, 170, 160, "wood") + [580, 640].map(y => R(850, y, 50, 9, "gold", 4) + R(1260, y, 50, 9, "gold", 4)).join("") + P("M980 466 1180 466 1160 452H1000z", "cream") + R(1036, 434, 90, 20, "rust", 3)
  + R(0, 720, 1600, 180, "ink") + EL(1080, 790, 620, 60, "rust") + EL(1080, 790, 560, 46, "navy");
// Paneled meeting room
S["legislative-office"] = () => R(0, 0, 1600, 900, "pine") + R(0, 0, 1600, 16, "cream") + R(560, 16, 1040, 8, "oak")
  // The window, with a statehouse outside
  + R(930, 40, 330, 300, "cream") + R(942, 52, 306, 276, "blue") + P("M942 250 1248 150v178H942z", "steel") + cloud(1130, 66, .34, "pale") + cloud(950, 100, .28, "pale")
  + R(1088, 66, 6, 22, "gold") + P("M1056 142q0-44 35-44t35 44z", "gold") + P("M1091 98q35 0 35 44h-20q0-34-15-44z", "oak") + R(1084, 86, 14, 13, "cream") + R(1050, 142, 82, 34, "cream") + N(6, i => R(1056 + i * 13, 148, 6, 28, "steel")) + R(1044, 174, 94, 9, "sand") + R(1034, 183, 114, 32, "cream") + R(1034, 183, 114, 5, "pale") + R(1052, 192, 16, 12, "steel") + R(1114, 192, 16, 12, "steel")
  + R(972, 212, 238, 70, "cream") + P("M1030 216l61-26 61 26z", "sand") + P("M1040 214l51-21 51 21z", "cream") + N(5, i => R(1048 + i * 20, 214, 10, 68, "sand")) + N(4, i => [0, 1].map(j => R(980 + i * 15, 224 + j * 26, 8, 14, "steel") + R(1152 + i * 15, 224 + j * 26, 8, 14, "steel")).join("")) + P("M942 282h306v46H942z", "leaf") + C(972, 280, 22, "pine") + C(1222, 282, 26, "pine")
  + [1016, 1166].map(x => R(x, 52, 6, 276, "cream")).join("") + R(918, 336, 354, 14, "cream") + P("M922 36h40q-4 180-34 300h-6zM1268 36h-40q4 180 34 300h6z", "rust") + R(908, 28, 374, 12, "gold", 5)
  // Books on one side, framed certificates and a plain blue flag on the other
  + shelf(640, 44, 236, 4, 88, 5) + R(1330, 60, 92, 70, "gold") + R(1338, 68, 76, 54, "cream") + R(1348, 80, 56, 5, "steel") + R(1354, 92, 44, 4, "mist") + R(1346, 108, 22, 4, "ink") + C(1396, 108, 7, "rust") + R(1330, 152, 92, 70, "gold") + R(1338, 160, 76, 54, "blue") + P("M1338 214l28-30 18 16 14-12 16 26z", "leaf") + C(1392, 176, 8, "cream")
  + R(1480, 60, 8, 340, "gold") + C(1484, 54, 11, "gold") + P("M1488 70q70 34 62 300-40-22-62-6z", "blue") + P("M1488 70q34 40 30 288l-30 6z", "navy")
  // The desk, its lamp, papers and chair
  + G(1090, 340, .95, P("M-70 100V10q0-46 70-46t70 46v90z", "dark") + P("M-52 100V18q0-36 52-36t52 36v82z", "rust")) + R(700, 412, 780, 26, "oak") + R(720, 438, 740, 330, "wood") + R(748, 466, 200, 270, "dark") + R(1232, 466, 200, 270, "dark") + R(976, 466, 228, 270, "oak") + [560, 650].map(y => R(828, y, 44, 9, "gold", 4) + R(1312, y, 44, 9, "gold", 4)).join("")
  + G(810, 306, .9, P("M-62 40q0-52 62-52t62 52z", "leaf") + P("M10-12q52 6 52 52H30z", "pine") + R(-4, 40, 8, 64, "gold") + R(-34, 104, 68, 13, "gold", 5)) + `<g opacity=".16">${P("M750 344h120l60 68H690z", "gold")}</g>` + P("M930 408l130-6 22 12-160 6z", "cream") + R(1230, 390, 130, 22, "cream") + R(1238, 372, 118, 18, "rust") + R(1246, 356, 104, 16, "steel") + R(1400, 380, 44, 32, "ink", 4) + L("M1410 380v-34M1424 380l8-40M1434 380l14-28", "gold", 5)
  + R(0, 768, 1600, 132, "wood") + P("M620 790h940l70 110H540z", "navy") + P("M650 800h880l44 80H596z", "blue");
// Gabled house with a porch
S["citizen-office"] = () => sky("steel", "mist") + cloud(1180, 60, .8, "pale") + cloud(720, 80, .7, "pale") + P("M860 330 1080 110l220 220z", "rust") + P("M890 326 1080 138l190 188z", "cream") + P("M1080 110l220 220h60L1140 110z", "dark") + R(890, 326, 470, 270, "cream") + R(1270, 326, 90, 270, "sand") + win(1050, 210, 60, 84, "gold", "wood") + win(930, 370, 60, 100, "gold", "wood") + win(1290, 370, 46, 100, "navy", "wood")
  + P("M1010 400h380l40 46H980z", "wood") + R(980, 444, 450, 12, "oak") + R(1040, 456, 340, 140, "blue") + R(1130, 470, 70, 126, "rust") + C(1188, 536, 5, "gold") + win(1240, 480, 90, 66, "gold", "wood") + [1000, 1100, 1210, 1310, 1404].map(x => R(x, 456, 14, 150, "cream")).join("") + R(990, 540, 130, 8, "cream") + R(1210, 540, 210, 8, "cream") + N(9, i => R(1000 + i * 14, 548, 5, 48, "cream")) + N(15, i => R(1216 + i * 14, 548, 5, 48, "cream")) + R(980, 596, 450, 18, "wood") + R(1120, 614, 90, 14, "sand") + R(1110, 628, 110, 14, "cream")
  + R(0, 620, 1600, 280, "leaf") + P("M1110 642h110l110 258H960z", "sand") + tree(800, 430, 1.25) + tree(1530, 400, 1.55) + R(700, 590, 10, 60, "dark") + R(676, 566, 64, 30, "rust", 8);
// Courthouse-square shops, bunting across the street
S["campaign-hq"] = () => { // Each front has its own windows (k): arched, tall sashes, or wide ones with a blind half down; and its own trade over the door.
  const pane = (k, x, y, w, lit, d) => { const g = lit ? "gold" : "navy", f = k ? "cream" : d; return k === 0 ? arch(x, y, w, 84, g) + R(x + w / 2 - 1.5, y, 3, 84, d) + R(x, y + 40, w, 3, d) : k === 1 ? R(x - 4, y - 4, w + 8, 92, f) + R(x, y, w, 84, g) + R(x, y + 40, w, 4, f) + R(x + w / 2 - 1.5, y, 3, 84, f) + R(x - 8, y - 12, w + 16, 8, d) : R(x - 2, y + 4, w + 4, 80, d) + R(x + 2, y + 8, w - 4, 72, g) + R(x + 2, y + 8, w - 4, lit ? 18 : 40, "sand") + R(x + w / 2 - 1, y + (lit ? 26 : 48), 2, 6, "ink"); };
  const word = (x, y, t, z) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="DejaVu Serif,serif" font-weight="700" font-size="${z}" letter-spacing="2" fill="${K.cream}">${t}</text>`;
  const shop = (x, y, w, c, d, aw, n, k = 0, sign = "", z = 17) => R(x, y, w, 620 - y, c) + R(x - 6, y - 16, w + 12, 18, d) + N(n, i => R(x + 8 + i * ((w - 16) / n), y - 2, (w - 16) / n - 8, 9, d)) + N(Math.floor((478 - y) / 118), j => N(n, i => { const ww = (w - 20) / n; return pane(k, x + 14 + i * ww, y + 34 + j * 118, ww - 14, [1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0][(i * 3 + j * 5 + n + k) % 11], d) + R(x + 10 + i * ww, y + 118 + j * 118, ww - 6, 7, d); })) + R(x + 10, 510, w - 20, 110, "ink") + R(x + 20, 526, w * .52, 80, "gold") + R(x + w * .66, 526, w * .2, 94, d) + P(`M${x + 4} 480h${w - 8}l12 40H${x - 8}z`, aw) + (sign ? word(x + w / 2, 506, sign, z) : N(Math.floor(w / 40), i => P(`M${x + 14 + i * 40} 480h18l4 40h-20z`, "cream")));
  return sky("blue", "steel") + cloud(300, 130, .8) + shop(560, 230, 200, "steel", "mist", "pine", 3, 1) + shop(766, 180, 190, "rust", "sand", "blue", 3, 1, "HARDWARE") + shop(962, 110, 280, "sand", "cream", "rust", 4, 0, "HEADQUARTERS", 22) + shop(1248, 170, 180, "oak", "sand", "pine", 3, 2) + shop(1434, 210, 200, "blue", "mist", "rust", 3, 1, "BAKERY")
    // the pennants hang from the rope itself, above the roofs, where every color shows
    + (y => L("M" + N(33, i => `${i ? "L" : ""}${i * 50} ${y(i * 50).toFixed(1)}`), "ink", 4) + N(27, i => { const x = 14 + i * 60; return P(`M${x} ${y(x).toFixed(1)}L${x + 34} ${y(x + 34).toFixed(1)}L${x + 17} ${(y(x + 17) + 36).toFixed(1)}z`, ["rust", "cream", "gold"][i % 3]); }))(x => 8 + 34 * (1 - ((x - 1000) / 1000) ** 2))
    + R(0, 620, 1600, 26, "mist") + R(0, 646, 1600, 254, "deep") + [952, 1434].map(x => R(x, 420, 8, 210, "ink") + C(x + 4, 408, 18, "cream") + R(x - 8, 384, 24, 8, "ink")).join(""); };
require("./draw-rooms.js");
if (require.main === module) (async () => {
  const dst = path.join(__dirname, "..", "..", "desktop-preview", "assets", "scenes"), out = process.env.OUT || dst, keys = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(S);
  const { chromium } = require("playwright"), b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage(), ix = path.join(dst, "index.js"), js = fs.readFileSync(ix, "utf8"), at = js.indexOf("=") + 1, m = JSON.parse(js.slice(at).trim().replace(/;$/, ""));
  for (const k of keys) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">${S[k]()}</svg>`;
    const u = await p.evaluate(async s => { const i = new Image(); i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s); await i.decode(); const c = document.createElement("canvas"); c.width = 1600; c.height = 900; c.getContext("2d").drawImage(i, 0, 0); return c.toDataURL("image/webp", .92); }, svg);
    const f = Buffer.from(u.split(",")[1], "base64"); fs.writeFileSync(path.join(out, k + ".webp"), f); m[k] = { file: k + ".webp", width: 1600, height: 900, bytes: f.length, sha256: crypto.createHash("sha256").update(f).digest("hex") }; console.log(k, Math.round(f.length / 1024) + " KB");
  }
  if (out === dst) fs.writeFileSync(ix, js.slice(0, at) + " " + JSON.stringify(m, null, 2) + ";\n"); await b.close();
})();
