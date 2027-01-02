// Paper tone: how far the light surfaces can be dimmed before the ink stops passing.
//
// The light surfaces in Federalis are paper (#efe7d3) with dark ink (#2a2417) and muted ink (#6a5e46). At night a
// near-white panel is the brightest thing on a dark screen, and the eye re-adapts every time it looks at one. The fix is
// not "make it dark": the muted ink is the binding constraint. This module is the arithmetic that says where the limit
// is, so a tone can be chosen once and checked by a test instead of by taste.
//
// Pure functions, no browser: the numbers are WCAG 2.1 relative luminance and contrast, the same formula the rest of the
// tooling uses.

const hex = (h) => h.replace("#", "").trim();

function luminance(colour) {
  const h = hex(colour);
  if (!/^[0-9a-f]{6}$/i.test(h)) throw new Error("not a six-digit hex colour: " + colour);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const f = (v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function contrast(a, b) {
  const x = luminance(a), y = luminance(b);
  return +(((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2));
}

// The shipped pair, and three candidates with the measured cost of each.
const INK = { body: "#2a2417", muted: "#6a5e46" };
const TONES = [
  { id: "shipped", paper: "#efe7d3", note: "what ships today" },
  { id: "dim-soft", paper: "#e9dfca", note: "a first step; muted ink stays well above the floor" },
  { id: "dim-safe", paper: "#e6dcc6", note: "the furthest a tone can go while muted ink still passes AA" },
  { id: "dim-fails", paper: "#e3d8bd", note: "one step too far: muted ink falls to 4.49, below AA" },
];

function table() {
  return TONES.map((t) => ({
    ...t,
    body: contrast(t.paper, INK.body),
    muted: contrast(t.paper, INK.muted),
    bodyPass: contrast(t.paper, INK.body) >= 4.5,
    mutedPass: contrast(t.paper, INK.muted) >= 4.5,
  }));
}

module.exports = { luminance, contrast, table, TONES, INK };
