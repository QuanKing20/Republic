// CH62 optimized arm: exact-guarded 128-bit fixed-point sine fast path.
// Returns null when the input is out of the proven fast range or the result is near a
// double rounding boundary; callers then use unmodified CH32 224-bit trig.
var CH62_FAST_SIN = (function () {
  const B = 128n, SCALE = Number(1n << B), S = 1n << B;
  const HALF_PI = 534514292032483373929840186580935391650n; // nearest pi/2 * 2^128
  const GUARD = 1n << 64n; // 2^-64 absolute margin; reduction error <=|x|*2^-129 <2^-69 for |x|<=2^60
  const stats = { calls: 0, fast: 0, zero: 0, outOfRange: 0, small: 0, sumZero: 0, guardFallback: 0 };
  function fast(x) {
    stats.calls++;
    if (x === 0) { stats.zero++; return null; }
    if (Math.abs(x) > 2 ** 60) { stats.outOfRange++; return null; }
    if (Math.abs(x) < 2 ** -28) { stats.small++; return null; }
    const a = BigInt(x * SCALE);
    const n = (a + (a < 0n ? -HALF_PI / 2n : HALF_PI / 2n)) / HALF_PI;
    const r = a - n * HALF_PI;
    const quadrant = Number(n & 3n);
    const square = -((r * r) >> B);
    let term = quadrant & 1 ? S : r, sum = term;
    for (let i = quadrant & 1 ? 2n : 3n; i <= 49n; i += 2n) {
      term = ((term * square) >> B) / (i * (i - 1n));
      if (!term) break;
      sum += term;
    }
    if (quadrant >= 2) sum = -sum;
    if (sum === 0n) { stats.sumZero++; return null; }
    const abs = sum < 0n ? -sum : sum;
    const bl = abs.toString(2).length;
    const shift = bl - 53;
    if (shift <= 0) return null;
    const ulp = 1n << BigInt(shift), rem = abs & (ulp - 1n), half = ulp >> 1n;
    const dist = rem < half ? half - rem : rem - half;
    if (dist <= GUARD) { stats.guardFallback++; return null; }
    stats.fast++;
    return Number(sum) / SCALE;
  }
  fast.stats = stats;
  return fast;
})();
var CH62_SIN_ORIG = CH62_MATH.sin;
CH62_MATH.sin = function (x) {
  const y = CH62_FAST_SIN(x);
  return y === null ? CH62_SIN_ORIG(x) : y;
};
