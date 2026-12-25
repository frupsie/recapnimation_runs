// Turns a GPS track into a plain shape: centred, north up, scaled. No position is left in it.
const H = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const cum = p => { const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + H(p[i], p[i - 1])); return s; };
const catmull = (p, k = 4) => { const o = [], n = p.length; for (let i = 0; i < n - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n - 1, i + 2)]; for (let j = 0; j < k; j++) { const t = j / k; o.push([0, 1].map(z => .5 * (2 * b[z] + (c[z] - a[z]) * t + (2 * a[z] - 5 * b[z] + 4 * c[z] - d[z]) * t * t + (3 * b[z] - a[z] - 3 * c[z] + d[z]) * t ** 3))); } } o.push(p[n - 1]); return o; };
const resample = (p, n) => { const s = cum(p), L = s.at(-1), o = []; let j = 0; for (let i = 0; i < n; i++) { const t = L * i / (n - 1); while (j < s.length - 2 && s[j + 1] < t) j++; const f = (t - s[j]) / ((s[j + 1] - s[j]) || 1); o.push([p[j][0] + f * (p[j + 1][0] - p[j][0]), p[j][1] + f * (p[j + 1][1] - p[j][1])]); } return o; };
const span = q => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, y] of q) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } return [a, b, c, d, Math.max(b - a, d - c)]; };
const mid = a => a.sort((x, y) => x - y)[a.length >> 1];
function loop(q) { // a run that repeats one loop becomes one clean averaged lap
  const L = cum(q).at(-1), N = 900, g = resample(q, N), E = span(g)[4], res = [];
  for (let k = Math.max(12, Math.floor(1.6 * E / L * N)); k < Math.floor(N / 1.85); k++) { const d = []; for (let i = 0; i < N - k; i += 3) d.push(H(g[i], g[i + k])); res.push([mid(d) / E, k]); }
  if (!res.length) return null; const m = Math.min(...res.map(r => r[0])); if (m > .13) return null;
  const k0 = res.find(r => r[0] <= m * 1.35 + .01)[1], k = res.filter(r => Math.abs(r[1] - k0) <= Math.max(3, k0 * .08)).sort((a, b) => a[0] - b[0])[0][1], n = Math.floor(N / k), T = 72; let lap = [];
  for (let t = 0; t < T; t++) { const P = []; for (let c = 0; c <= n; c++) { const x = (c + t / T) * k, i = Math.floor(x); if (i + 1 < N) P.push([0, 1].map(z => g[i][z] + (x - i) * (g[i + 1][z] - g[i][z]))); } lap.push([mid(P.map(p => p[0])), mid(P.map(p => p[1]))]); }
  for (let r = 0; r < 2; r++) lap = lap.map((_, i) => [0, 1].map(z => (lap[(i + T - 1) % T][z] + 2 * lap[i][z] + lap[(i + 1) % T][z]) / 4)); return { len: L * k / N, pts: [...lap, lap[0]] };
}
export function shape(geo, hero) { // geo: [[lat, lon], ...]
  let q; const r = Math.PI / 180;
  if (geo.length > 5) { const k = Math.cos(geo[0][0] * r); q = geo.map(p => [((p[1] - geo[0][1] + 540) % 360 - 180) * k * 111195, (p[0] - geo[0][0]) * 111195]); if (span(q)[4] < 25) q = null; }
  if (!q) q = Array.from({ length: 321 }, (_, t) => [80 * Math.cos(t / 40 * 2 * Math.PI), 42 * Math.sin(t / 40 * 2 * Math.PI)]); // treadmill: a plain oval
  if (q.length > 600) q = q.map((_, i) => { const w = q.slice(Math.max(0, i - 3), i + 4); return [0, 1].map(z => w.reduce((s, p) => s + p[z], 0) / w.length); });
  const g = [q[0]]; for (const p of q) if (H(p, g.at(-1)) > 4) g.push(p); q = g.length < 500 ? catmull(g) : g;
  const E = span(q)[4], L = cum(q).at(-1), laps = L / (2.6 * E), lp = loop(q); let n = Math.floor(Math.min(hero ? 700 : 420, Math.max(150, laps > 1.5 ? laps * 64 : 240))), lap = 0;
  if (lp) { q = lp.pts; lap = +(L / lp.len).toFixed(1); } else q = resample(q, n);
  const [a, b, c, d] = span(q); q = q.map(p => [p[0] - (a + b) / 2, p[1] - (c + d) / 2]); const m = Math.max(...q.map(p => Math.hypot(...p))); return { lap, p: q.flatMap(p => p.map(v => Math.round(v / m * 2000))) };
}
