"use strict";
// CH46 isolation control only: runtime-level Math.pow replaced by a deterministic exp/log implementation shared by both Node runtimes.
// Not a production/gameplay change and not a proposed gate fix; used only to test whether Math.pow is the runtime-divergence source.
const orig = Math.pow;
function detPow(a, b) {
  a = +a; b = +b;
  if (b === 0) return 1;
  if (Number.isNaN(a) || Number.isNaN(b)) return NaN;
  if (a === 1) return 1;
  if (a === 0) return b < 0 ? Infinity : 0;
  if (Number.isInteger(b) && Math.abs(b) <= 32) {
    let r = 1, n = Math.abs(b), x = a;
    while (n > 0) { if (n & 1) r *= x; x *= x; n >>= 1; }
    return b < 0 ? 1 / r : r;
  }
  if (a < 0) return orig.call(Math, a, b);
  return Math.exp(b * Math.log(a));
}
Math.pow = detPow;
