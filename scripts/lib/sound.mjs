// Makes the whole soundtrack from scratch (no samples): wind that follows the arrow, a tick per run, a pop per streak week, a rise and a hit per highlight.
import fs from 'node:fs'; import vm from 'node:vm';
export function fly(recapJs, flightJs) { // runs the flight without drawing, to learn when each run is passed
  const gl = new Proxy({}, { get: (_, k) => k === 'getProgramParameter' ? (p, x) => x === 'ACTIVE_UNIFORMS' ? 0 : true : k === 'getShaderParameter' ? () => true : k === 'getParameter' ? () => 8 : /^[A-Z0-9_]+$/.test(String(k)) ? String(k) : () => ({}) });
  const w = { console, document: { getElementById: () => ({ getContext: () => gl }) } }; w.window = w; vm.createContext(w); vm.runInContext(recapJs, w); vm.runInContext(flightJs, w); const F = w.FLIGHT, end = w.CUE.end;
  return { hits: [...F.hits], heroes: [...F.heroes], pose: F.R.map(r => r.pose), size: F.R.map(r => r.len), s: Array.from({ length: Math.round(end * 30) + 1 }, (_, i) => F.sAt(i / 30)) };
}
const SR = 48000;
export function sound(file, f, cue, pops) {
  const n = Math.round(cue.end * SR), L = new Float32Array(n), R = new Float32Array(n); let sd = 26; const rnd = () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, nz = () => rnd() + rnd() + rnd() - 1.5;
  const bi = (hp, fc) => { const w = 2 * Math.PI * fc / SR, c = Math.cos(w), al = Math.sin(w) / Math.SQRT2, a0 = 1 + al, b = hp ? [(1 + c) / 2, -(1 + c), (1 + c) / 2] : [(1 - c) / 2, 1 - c, (1 - c) / 2]; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return x => { const y = (b[0] * x + b[1] * x1 + b[2] * x2 + 2 * c * y1 - (1 - al) * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }; };
  const band = (a, b) => { const h = bi(true, a), l = bi(false, b), o = new Float32Array(n); let q = 0; for (let i = 0; i < n; i++) { o[i] = l(h(nz())); q += o[i] ** 2; } q = Math.sqrt(q / n); for (let i = 0; i < n; i++) o[i] /= q; return o; };
  const low = band(55, 170), a = [band(240, 900), band(240, 900)], hi = [band(900, 3200), band(900, 3200)], cl = x => Math.max(0, Math.min(1, x));
  let sp = f.s.map((s, i) => Math.min(45, i ? (s - f.s[i - 1]) * 30 : 0) / 33); for (let k = 0; k < 3; k++) sp = sp.map((_, i) => { const w = sp.slice(Math.max(0, i - 3), i + 4); return w.reduce((x, y) => x + y, 0) / w.length; });
  const V = t => { const x = t * 30, i = Math.min(sp.length - 2, Math.floor(x)); return sp[i] + (sp[i + 1] - sp[i]) * (x - i); }, passW = new Float32Array(n), passP = new Float32Array(n).fill(.5), passF = new Float32Array(n);
  f.hits.forEach((h, i) => { if (f.heroes.includes(i)) return; const c = h + .1, p = .5 + (i % 2 ? .33 : -.33), amp = .055 * Math.min(1.3, .7 + f.size[i] / 90); for (let k = Math.max(0, Math.floor((c - .4) * SR)); k < Math.min(n, (c + .6) * SR); k++) { const t = k / SR - c, e = Math.exp(-((t / (t < 0 ? .11 : .17)) ** 2)) * amp; if (e > passW[k]) passP[k] = p; passW[k] = Math.max(passW[k], e * (f.pose[i] === 'flat' ? .6 : 1)); if (f.pose[i] === 'flat') passF[k] = Math.max(passF[k], e * .9); } });
  const stops = Object.values(cue.stops), l0 = Math.min(...Object.values(cue.light));
  for (let i = 0; i < n; i++) { const t = i / SR, v = Math.max(0, V(t)); let d = cl(t / .35) * cl((cue.end - t) / .9) * (1 - .6 * cl((t - l0 + .35) / .15)); for (const q of stops) d *= 1 - .75 * cl((t - q.hit + .38) / .12) * cl((q.out - .1 - t) / .45); const b = .012 + .03 * v, r = .012 * v ** 1.5, m = (.022 + .022 * v + passF[i]) * low[i], w = passW[i]; L[i] = (b * a[0][i] + r * hi[0][i] + m + (hi[0][i] * .55 + a[0][i] * .8) * w * Math.sqrt(1 - passP[i])) * d; R[i] = (b * a[1][i] + r * hi[1][i] + m + (hi[1][i] * .55 + a[1][i] * .8) * w * Math.sqrt(passP[i])) * d; }
  let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); const k = .18 / Math.max(.18, pk); for (let i = 0; i < n; i++) { L[i] *= k; R[i] *= k; }
  const put = (t, len, fn) => { const i0 = Math.round(t * SR); for (let i = 0; i < len * SR; i++) if (i0 + i >= 0 && i0 + i < n) { const y = fn(i / SR, i / (len * SR)); L[i0 + i] += y; R[i0 + i] += y; } };
  const tick = (t, g, r) => { const h = bi(true, 1500); put(t, .05, x => g * (Math.sin(2 * Math.PI * 2100 * r * x) * Math.exp(-x / .006) + .7 * h(nz()) * Math.exp(-x / .003))); };
  const pop = (t, g, r) => put(t, .14, x => g * Math.min(1, x / .002) * Math.sin(2 * Math.PI * r * (420 * x + 900 * x * x)) * Math.exp(-x / .032));
  const hit = (t, g) => { const lp = bi(false, 320); put(t, 1.6, x => g * Math.tanh(1.5 * (Math.sin(2 * Math.PI * (46 * x + 3.2 * (1 - Math.exp(-x / .07)))) * Math.exp(-x / .38) * Math.min(1, x / .002) + 1.6 * lp(nz()) * Math.exp(-x / .035)))); };
  const rush = (t, len, g, peak, lo, top) => { const h = bi(true, lo), l = bi(false, top); put(t, len, (x, u) => g * l(h(nz())) * (u < peak ? (u / peak) ** 2 : ((1 - u) / (1 - peak)) ** 2)); };
  const quiet = pops.length ? [pops[0] - .2, pops.at(-1) + .3] : [9e9, 0]; let last = -1;
  f.hits.forEach((h, i) => { if (f.heroes.includes(i) || (h >= quiet[0] && h <= quiet[1]) || h - last < .045) return; last = h; tick(h, (h < 6 ? .17 : .12) * (.85 + .3 * rnd()), [1, 1.08, .94, 1.15][i % 4]); });
  pops.forEach((t, i) => pop(t, .13 + .1 * i / pops.length, .8 + .5 * i / pops.length)); if (pops.length) rush(pops[0] - .3, .5, .12, .6, 500, 2600);
  stops.forEach((q, i) => { rush(q.hit - 1.7, 1.75, .10, .94, 300, 1800); hit(q.hit, .3 + .07 * (i === stops.length - 1)); rush(q.out - .13, .5, .12, .5, 500, 2600); });
  rush(cue.gather - 1.2, 3, .14, .5, 220, 1500); Object.values(cue.light).sort((x, y) => x - y).forEach((t, i, A) => hit(t, .24 + .14 * i / Math.max(1, A.length - 1)));
  const b = Buffer.alloc(44 + n * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i])) * 32000), 44 + i * 4); b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i])) * 32000), 46 + i * 4); } fs.writeFileSync(file, b);
}
