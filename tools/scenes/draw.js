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
// White House, south front: round portico, balustrade, chimneys, fountain
S["president-office"] = () => sky("blue", "steel") + cloud(1400, 34, .8) + cloud(600, 30, .72)
  // the pole stands on the roof, behind the balustrade
  + R(1097, 16, 6, 160, "pale") + C(1100, 14, 6, "gold") + flag(1103, 22, 42)
  + [860, 1300].map(x => R(x, 96, 46, 60, "cream") + R(x + 28, 96, 18, 60, "sand") + R(x - 6, 88, 58, 10, "cream")).join("") + [960, 1204].map(x => R(x, 112, 36, 44, "cream") + R(x + 22, 112, 14, 44, "sand")).join("")
  + R(640, 180, 920, 330, "cream") + R(640, 180, 920, 14, "pale") + R(640, 156, 920, 6, "cream") + N(46, i => R(646 + i * 20, 160, 8, 20, "cream")) + R(640, 206, 920, 8, "sand")
  + N(4, i => [0, 1, 2].map(j => win(670 + i * 62, 232 + j * 92, 32, j === 2 ? 50 : 60)).join("") + [0, 1, 2].map(j => win(1316 + i * 62, 232 + j * 92, 32, j === 2 ? 50 : 60)).join(""))
  + P("M930 510V206q170 46 340 0v304q-170 40-340 0z", "sand") + P("M930 236V198q170 48 340 0v38q-170 46-340 0z", "cream")
  + N(5, i => win(966 + i * 58, 262 + [0, 8, 11, 8, 0][i], 36, 76) + win(966 + i * 58, 372 + [0, 8, 11, 8, 0][i], 36, 84)) + P("M930 356q170 44 340 0v12q-170 44-340 0z", "cream")
  + N(6, i => { const x = 936 + i * 62, d = [0, 15, 23, 23, 15, 0][i]; return R(x, 224 + d, 20, 280, "cream") + R(x + 13, 224 + d, 7, 280, "sand"); })
  + P("M930 504q170 40 340 0v28q-170 40-340 0z", "cream") + R(0, 510, 1600, 390, "pine") + P("M0 640Q800 560 1600 640V900H0z", "leaf") + EL(1100, 640, 130, 20, "pale") + EL(1100, 638, 112, 13, "steel") + L("M1100 634V500", "pale", 9) + [14, 30, 48, 68].map((d, i) => L(`M1100 ${636 - i}q${d * .5}-${150 - i * 26} ${d} 0M1100 ${636 - i}q-${d * .5}-${150 - i * 26} -${d} 0`, i % 2 ? "mist" : "pale", 5)).join("") + EL(1100, 637, 82, 6, "pale")
  + tree(610, 380, 1.5) + tree(820, 440, 1) + tree(1580, 390, 1.5) + tree(1400, 450, .95);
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
  + R(1088, 66, 6, 22, "gold") + P("M1056 142q0-44 35-44t35 44z", "gold") + P("M1091 98q35 0 35 44h-20q0-34-15-44z", "oak") + R(1084, 86, 14, 13, "cream") + R(1050, 142, 82, 34, "cream") + N(6, i => R(1056 + i * 13, 148, 6, 28, "steel")) + R(1044, 174, 94, 9, "sand")
  + R(972, 212, 238, 70, "cream") + P("M1036 212l55-34 55 34z", "cream") + N(5, i => R(1048 + i * 20, 214, 10, 68, "sand")) + N(4, i => [0, 1].map(j => R(980 + i * 15, 224 + j * 26, 8, 14, "steel") + R(1152 + i * 15, 224 + j * 26, 8, 14, "steel")).join("")) + P("M942 282h306v46H942z", "leaf") + C(972, 280, 22, "pine") + C(1222, 282, 26, "pine")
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
S["campaign-hq"] = () => { const shop = (x, y, w, c, d, aw, n) => R(x, y, w, 620 - y, c) + R(x - 6, y - 16, w + 12, 18, d) + N(n, i => R(x + 8 + i * ((w - 16) / n), y - 2, (w - 16) / n - 8, 9, d)) + N(Math.floor((478 - y) / 118), j => N(n, i => { const ww = (w - 20) / n; return arch(x + 14 + i * ww, y + 34 + j * 118, ww - 14, 84, (i + j) % 3 ? "navy" : "gold") + R(x + 10 + i * ww, y + 118 + j * 118, ww - 6, 7, d); })) + R(x + 10, 510, w - 20, 110, "ink") + R(x + 20, 526, w * .52, 80, "gold") + R(x + w * .66, 526, w * .2, 94, d) + P(`M${x + 4} 480h${w - 8}l12 40H${x - 8}z`, aw) + N(Math.floor(w / 40), i => P(`M${x + 14 + i * 40} 480h18l4 40h-20z`, "cream"));
  return sky("blue", "steel") + cloud(300, 130, .8) + shop(560, 230, 200, "steel", "mist", "pine", 3) + shop(766, 180, 190, "rust", "sand", "blue", 3) + shop(962, 110, 280, "sand", "cream", "rust", 4) + shop(1248, 170, 180, "oak", "sand", "pine", 3) + shop(1434, 210, 200, "blue", "mist", "rust", 3)
    // the pennants hang from the rope itself, above the roofs, where every color shows
    + (y => L("M" + N(33, i => `${i ? "L" : ""}${i * 50} ${y(i * 50).toFixed(1)}`), "ink", 4) + N(27, i => { const x = 14 + i * 60; return P(`M${x} ${y(x).toFixed(1)}L${x + 34} ${y(x + 34).toFixed(1)}L${x + 17} ${(y(x + 17) + 36).toFixed(1)}z`, ["rust", "cream", "gold"][i % 3]); }))(x => 8 + 34 * (1 - ((x - 1000) / 1000) ** 2))
    + R(0, 620, 1600, 26, "mist") + R(0, 646, 1600, 254, "deep") + N(6, i => R(180 + i * 260, 760, 130, 12, "sand")) + [880, 1330].map(x => R(x, 420, 8, 210, "ink") + C(x + 4, 408, 18, "cream") + R(x - 8, 384, 24, 8, "ink")).join(""); };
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
