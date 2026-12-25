// Decides what the video shows and when: highlights, streak, which runs are flown through, every cue.
import { DIST, distance, best, clock, secs } from './runs.mjs'; import { shape } from './shape.mjs';
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DAY = 864e5, cl = (x, a, b) => Math.max(a, Math.min(b, x));
export const MAX = 4;
const say = (d, mi) => { const [, m, x] = d.split('-').map(Number); return mi ? `${MON[m - 1]} ${x}` : `${x} ${MON[m - 1]}`; };
export function table(all, year) { // fastest time for every usual distance this year, and the best from earlier years
  const now = all.filter(r => !r.ghost && +r.day.slice(0, 4) === year), old = all.filter(r => +r.day.slice(0, 4) < year);
  const find = (L, D) => { let b = null; const known = L.filter(r => r.eff?.[D]); for (const r of known.length ? known : L) { const x = best(r, D); if (x && (!b || x.s < b.s)) b = { ...x, run: r }; } return b; };
  return { now, old, find, rows: Object.keys(DIST).map(k => ({ ...distance(k), hit: find(now, DIST[k][0]) })).filter(r => r.hit) };
}
export function choose(all, { year, highlights, picks = {}, mi }) {
  const T = table(all, year), notes = []; if (!T.now.length) throw Error(`No runs found in ${year}.`);
  const far = T.now.reduce((a, b) => (b.m > a.m ? b : a)); let want = highlights && highlights.map(distance); const get = D => {
    if (D.key === 'longest') return { ...D, run: far, s: far.moving, a: 0, b: far.m, m: far.m, longest: true, how: 'whole run' }; const p = picks[D.key]; let h;
    if (p?.day) { const L = T.now.filter(r => r.day === p.day); if (!L.length) throw Error(`No run on ${p.day}.`); h = T.find(L, D.m); if (!h) { if (!p.time) throw Error(`The run on ${p.day} is shorter than ${D.name}, or has no times in it.`); const r = L.reduce((a, b) => (b.m > a.m ? b : a)); h = { run: r, a: 0, b: r.m, s: p.time }; } } else h = T.find(T.now, D.m);
    if (!h) return null; const o = { ...D, ...h }; if (p?.time) { o.s = p.time; o.how = 'given by you'; } const was = T.find(T.old, D.m); if (was && was.s > o.s) o.was = { s: was.s, year: was.run.day.slice(0, 4) }; return o;
  };
  let H = [];
  if (want) { want = want.filter((d, i) => want.findIndex(x => x.key === d.key) === i); if (want.length > MAX) throw Error(`The video has room for ${MAX} highlights at most; you asked for ${want.length}.`); for (const D of want) { const h = get(D); if (h) H.push(h); else notes.push(`No run in ${year} covers ${D.name}, so it is left out.`); } }
  else { const used = new Set(); for (const k of ['marathon', 'half', '10k', '5k', ...(mi ? ['1mi'] : ['2.4k', '1k'])]) { if (H.length === 3) break; const h = get(distance(k)); if (!h) continue; if (used.has(h.run)) { notes.push(`The fastest ${h.name} was set inside another highlight's run, so it is not shown unless asked for.`); continue; } used.add(h.run); H.push(h); } }
  if (!want && H.length && H.length < 3 && !H.some(h => h.run === far) && far.m > 1.15 * Math.max(...H.map(h => h.m))) H.push(get(distance('longest')));
  if (!H.length) { H = [get(distance('longest'))]; notes.push('No highlight distance was found, so the longest run is the highlight.'); }
  H.sort((a, b) => a.m - b.m); return { T, H, notes, far };
}
export function plan(all, o) {
  const { mi, year } = o, { T, H, notes } = choose(all, o), U = mi ? 1609.344 : 1000, unit = mi ? 'mi' : 'km', now = T.now, jan = Date.UTC(year, 0, 1), mon = jan - ((new Date(jan).getUTCDay() + 6) % 7) * DAY, wk = d => Math.floor((Date.parse(d) - mon) / DAY / 7), weeks = wk(`${year}-12-31`) + 1;
  const heroRuns = [...new Set(H.map(h => h.run))]; H.forEach(h => { h.id = 'h' + heroRuns.indexOf(h.run); });
  // very busy years: fly through 120 runs spread over the year and let the counters include every run
  const cap = 120; let show = now; if (now.length > cap) { const rest = now.filter(r => !heroRuns.includes(r)), want = cap - heroRuns.length, pick = new Set(heroRuns); for (let i = 0; i < want; i++) { const g = rest.slice(Math.floor(i * rest.length / want), Math.floor((i + 1) * rest.length / want)); pick.add(g.reduce((a, b) => (b.geo.length > 1) - (a.geo.length > 1) > 0 || (b.geo.length > 1) === (a.geo.length > 1) && b.m > a.m ? b : a)); } show = now.filter(r => pick.has(r)); notes.push(`The flight passes ${show.length} of the ${now.length} runs, spread over the year. Every number still counts all of them.`); }
  let km = 0, h = 0, el = 0, n = 0; const S = new Set(show), routes = [];
  for (const r of now) { km += r.m / U; h += r.moving / 3600; el += r.climb * (mi ? 3.28084 : 1); n++; if (!S.has(r)) continue; const k = heroRuns.indexOf(r), hh = H.filter(x => x.run === r).at(-1); let g = r.geo; if (hh && !hh.longest && g.length > 5 && hh.b - hh.a < 0.9 * r.m) { const c = g.filter(p => p[3] >= hh.a - 20 && p[3] <= hh.b + 20); if (c.length > 5) g = c; } routes.push({ m: MON[+r.day.slice(5, 7) - 1], w: wk(r.day), km: +km.toFixed(2), h: +h.toFixed(3), el: Math.round(el), no: n, run: +(r.m / 1000).toFixed(2), ...shape(g, k >= 0), ...(k >= 0 ? { hero: 'h' + k } : {}) }); }
  // streak: the longest line of weeks with at least one run
  const ran = [...new Set(now.map(r => wk(r.day)))].sort((a, b) => a - b); let st = [0, 0]; for (let i = 0, a = 0; i < ran.length; i++) { if (i && ran[i] !== ran[i - 1] + 1) a = i; if (i - a + 1 > st[1]) st = [ran[a], i - a + 1]; } const sr = now.filter(r => wk(r.day) >= st[0] && wk(r.day) < st[0] + st[1]), streak = o.streak !== false && st[1] >= 3 ? { from: st[0], n: st[1], text: `${say(sr[0].day, mi)} to ${say(sr.at(-1).day, mi)}` } : null;
  // time: about four runs a second between stops
  const at = routes.flatMap((r, i) => (r.hero ? [i] : [])), cut = [-1, ...at, routes.length], cnt = cut.slice(1).map((b, i) => b - cut[i] - 1), N = routes.length - at.length, per = N ? Math.max(0, cl(N <= 73 ? N / 3.83 : 19 + (N - 73) / 24, 5, 21) - 1.5) / N : 0, len = cnt.map((c, i) => Math.max(i === 0 ? 2 : c ? 1 : 0.7, c * per + (i === 0 ? 0.6 : 0.3))); if (!cnt.at(-1)) len[len.length - 1] = 0.3;
  let sk = -1; if (streak) { const e = routes.findLastIndex(r => r.w < st[0] + st[1]); sk = Math.max(0, cut.slice(1).findIndex(c => c >= e)); const need = i => (i ? 3.9 : 5.3); if (len[sk] < need(sk)) { const j = len.indexOf(Math.max(...len)); if (len[j] >= need(j)) sk = j; } len[sk] = Math.max(len[sk], need(sk)); }
  let t = 0; const seg = [], stops = {}; const f1 = x => +x.toFixed(2); len.forEach((L, i) => { seg.push([t, t + L]); t += L; if (i < at.length) { const last = i === at.length - 1, hit = t + [1.9, 2.3, 2.4][Math.min(2, H.findIndex(h => h.id === routes[at[i]].hero))], out = hit + 1.35 + (last ? 0.05 : 0); stops[routes[at[i]].hero] = { in: f1(t), hit: f1(hit), out: f1(out) }; t = out; } });
  const lastRun = f1(t), gather = f1(t + 2.4), light = {}; H.forEach((x, i) => { x.at = f1(gather + 1.5 + 0.6 * i); light[x.id] ??= x.at; }); const end = f1(H.at(-1).at + 1.8); let sp = null; if (streak) { const [a, b] = seg[sk], e = routes.findLastIndex(r => r.w < st[0] + st[1]), i0 = cut[sk] + 1, c = Math.max(1, cnt[sk]), z = a + (b - a) * cl((e - i0 + 1) / c, 0, 1), out = cl(z, a + (sk ? 3.6 : 4.9), b - 0.3); sp = { in: f1(out - 3.3), out: f1(out) }; }
  const gap = f1(cl(6.5 * Math.sqrt(67 / Math.max(1, N)), 4.8, 10)); // busy years stack closer, quiet years spread out
  const cue = { gap, stops, order: Object.keys(light).sort((a, b) => light[a] - light[b]), light, lastRun, gather, end: Math.ceil(end * 2) / 2 };
  const pace = (s, m) => `${clock(Math.round(s / m * U))} /${unit}`, dist = m => { const v = m / U; return v >= 100 ? String(Math.round(v)) : v.toFixed(1); }, nice = v => v.toLocaleString('en-US');
  H.forEach(x => { x.day = say(x.run.day, mi); x.title = x.longest ? 'Longest run' : 'Fastest ' + x.name; x.label = x.longest ? 'Longest' : x.short; x.big = x.longest ? dist(x.m) : clock(x.s); x.row = x.longest ? `${x.big} ${unit}` : x.big; x.small = x.longest ? clock(x.s) : pace(x.s, x.m); });
  return { cue, routes, H, streak, sp, weeks, ran, year, unit, up: mi ? 'ft' : 'm', total: km >= 1000 ? String(Math.round(km)) : km.toFixed(1), sum: km >= 1000 ? nice(Math.round(km)) : km.toFixed(1), hours: h.toFixed(1), climb: nice(Math.round(el)), n: now.length, notes, km, h };
}
export { clock, secs };
