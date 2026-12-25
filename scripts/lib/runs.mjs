// Cleans the runs, drops double recordings, and finds the fastest time over any distance.
export const DIST = { '1k': [1000, '1 km', '1 km'], '1mi': [1609.344, 'mile', 'Mile'], '2.4k': [2400, '2.4 km', '2.4 km'], '5k': [5000, '5K', '5K'], '10k': [10000, '10K', '10K'], '15k': [15000, '15K', '15K'], '10mi': [16093.44, '10 miles', '10 mi'], half: [21097.5, 'half marathon', 'Half'], marathon: [42195, 'marathon', 'Marathon'], '50k': [50000, '50K', '50K'] };
const ALIAS = { '21k': 'half', '21.1k': 'half', '21.0975k': 'half', hm: 'half', 'half-marathon': 'half', halfmarathon: 'half', '42k': 'marathon', '42.2k': 'marathon', '42.195k': 'marathon', fm: 'marathon', full: 'marathon', 'full-marathon': 'marathon', '1.5mi': '2.4k', '2400m': '2.4k', mile: '1mi', '1.6k': '1mi', furthest: 'longest' };
export function distance(key) { // '5k', '21km', 'half', '12.5k', '8mi', 'longest'
  let k = String(key).toLowerCase().replace(/\s+/g, '').replace(/kms?$/, 'k').replace(/miles?$/, m => (/^\d/.test(key) ? 'mi' : m)); k = ALIAS[k] || k; if (k === 'longest') return { key: k };
  if (DIST[k]) return { key: k, m: DIST[k][0], name: DIST[k][1], short: DIST[k][2] }; const x = k.match(/^(\d+(?:\.\d+)?)(k|mi)$/); if (!x || !(+x[1] > 0)) throw Error(`I don't know the distance "${key}". Examples: 5k, 10k, half, marathon, 12k, 8mi, longest`);
  const n = x[2] === 'k' ? (+x[1] % 1 ? x[1] + ' km' : x[1] + 'K') : x[1] + (x[2] === 'mi' ? ' mi' : ''); return { key: k, m: +x[1] * (x[2] === 'k' ? 1000 : 1609.344), name: n, short: n };
}
export const hav = (a, b) => { const r = Math.PI / 180, s = Math.sin((b.lat - a.lat) * r / 2), c = Math.sin((b.lon - a.lon) * r / 2); return 12742000 * Math.asin(Math.min(1, Math.sqrt(s * s + Math.cos(a.lat * r) * Math.cos(b.lat * r) * c * c))); };
export function clean(a, zone) {
  let P = a.pts.filter(p => p.lat == null || (Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180 && !(p.lat === 0 && p.lon === 0))), G = P.filter(p => p.lat != null && p.lon != null), K = [], miss = 0;
  for (const p of G) { const q = K[K.length - 1]; if (q && p.t != null && q.t != null) { if (p.t <= q.t) continue; if (hav(q, p) / (p.t - q.t) > 12 && miss < 5) { miss++; continue; } if (miss >= 5 && K.length < 60) K = []; } miss = 0; K.push({ ...p }); }
  // distance along the run: the watch's own figure if it has one, else from lightly smoothed positions
  if (K.length > 1 && !(K[K.length - 1].d > 0 && K.every(p => p.d != null))) { const S = K.map((_, i) => { const w = K.slice(Math.max(0, i - 2), i + 3); return { lat: w.reduce((s, p) => s + p.lat, 0) / w.length, lon: w.reduce((s, p) => s + p.lon, 0) / w.length }; }); K[0].d = 0; for (let i = 1; i < K.length; i++) K[i].d = K[i - 1].d + hav(S[i - 1], S[i]); if (a.dist > 0 && K.at(-1).d > 0 && Math.abs(a.dist / K.at(-1).d - 1) < 0.15) { const k = a.dist / K.at(-1).d; K.forEach(p => p.d *= k); } }
  const T = (P.every(p => p.d != null && p.t != null) && P.length > 1 ? P : K).filter(p => p.t != null && p.d != null).map(p => [p.t, p.d]), L = T.length ? T.at(-1)[1] - T[0][1] : K.length ? K.at(-1).d : 0;
  const start = a.start ?? P.find(p => p.t != null)?.t ?? null; if (start == null) return null; let el = a.elapsed ?? (T.length ? T.at(-1)[0] - T[0][0] : a.moving), mv = a.moving;
  if (mv == null && T.length) { mv = 0; for (let i = 1; i < T.length; i++) { const dt = T[i][0] - T[i - 1][0], v = (T[i][1] - T[i - 1][1]) / dt; if (v > 0.5 || (dt <= 3 && v > 0.2)) mv += dt; } }
  let up = a.climb; if (up == null) { up = 0; const E = K.filter(p => p.e != null).map(p => p.e), S = E.map((_, i) => { const w = E.slice(Math.max(0, i - 5), i + 6); return w.reduce((s, x) => s + x, 0) / w.length; }); let lo = S[0]; for (const e of S) { if (e < lo) lo = e; else if (e - lo > 3) { up += e - lo; lo = e; } } }
  const off = a.tz ?? zone(start), day = new Date((start + off) * 1000).toISOString().slice(0, 10);
  return { start, day, m: a.dist || L, moving: mv || el || 0, elapsed: el || mv || 0, climb: up || 0, id: a.id, eff: a.eff, geo: K.map(p => [+p.lat.toFixed(6), +p.lon.toFixed(6), p.t == null ? null : +p.t.toFixed(1), +p.d.toFixed(1)]), T };
}
export function dedupe(R) { // two devices recording the same run count once
  R.sort((a, b) => a.start - b.start); const out = [], gone = []; const score = r => (r.eff ? 4 : 0) + (r.geo.length > 1 ? 2 : 0) + (r.T.length > 1 ? 1 : 0);
  for (const r of R) { const i = out.findIndex((q, j) => j >= out.length - 4 && Math.min(q.start + q.elapsed, r.start + r.elapsed) - Math.max(q.start, r.start) > 0.5 * Math.min(q.elapsed, r.elapsed)); if (i < 0) { out.push(r); continue; } const q = out[i], keep = score(r) > score(q) || (score(r) === score(q) && r.m > q.m) ? r : q; out[i] = keep; const x = keep === r ? q : r; gone.push(`${x.day} ${(x.m / 1000).toFixed(2)} km`); }
  return { runs: out.sort((a, b) => a.start - b.start), gone };
}
export function best(r, D) { // Strava's own best effort if it lists one, else the fastest stretch of D metres, stops included
  const T = r.T; let b = null;
  if (T.length > 5 && T.at(-1)[1] - T[0][1] >= D) { let j = 0; for (let i = 1; i < T.length; i++) { while (j + 1 < i && T[i][1] - T[j + 1][1] >= D) j++; if (T[i][1] - T[j][1] < D) continue; const f = Math.min(1, (T[i][1] - D - T[j][1]) / (T[j + 1][1] - T[j][1] || 1)), t = T[i][0] - (T[j][0] + f * (T[j + 1][0] - T[j][0])); if (t / D * 1000 > 135 && (!b || t < b.s)) b = { s: t, a: T[i][1] - D, b: T[i][1], how: 'measured' }; } }
  if (!b && r.m >= D * 0.995 && r.m <= D * 1.02 && r.elapsed) { const s = r.elapsed * D / r.m; if (s / D * 1000 > 135) b = { s, a: 0, b: r.m, how: 'whole run' }; } // 20.99 km on the watch still counts as a half
  if (b) b.s = Math.ceil(b.s - 0.05); // round up to the second, as races and Strava do
  if (r.eff?.[D]) return { a: b ? b.a : 0, b: b ? b.b : r.m, s: r.eff[D], how: 'Strava' };
  return b;
}
export const clock = s => { s = Math.floor(s + 1e-6); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), p = v => String(v).padStart(2, '0'); return h ? `${h}:${p(m)}:${p(s % 60)}` : `${m}:${p(s % 60)}`; };
export const secs = t => { const p = String(t).split(':').map(Number); if (p.length < 2 || p.some(x => !Number.isFinite(x))) throw Error('Write times like 25:30 or 1:52:33, not ' + t); return p.reduce((a, b) => a * 60 + b, 0); };
