// rng.js — a tiny seeded random source, so a battle can be replayed and
// screenshots staged deterministically. Mulberry32: fast, good enough for
// hit rolls, and identical in every browser.

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return {
    next() {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    int(lo, hi) { return lo + Math.floor(this.next() * (hi - lo + 1)); },
    chance(pct) { return this.next() * 100 < pct; },
    pick(list) { return list[Math.floor(this.next() * list.length)]; },
  };
}
