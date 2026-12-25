// Reads run files from any app: GPX, TCX, FIT, the Strava, Apple Health and Polar exports, and a simple JSON list.
// Everything stays on this computer. Files are only ever read as data.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import zlib from 'node:zlib'; import readline from 'node:readline'; import { spawnSync } from 'node:child_process';
const num = v => { const x = parseFloat(v); return Number.isFinite(x) ? x : null; };
const attr = (s, k) => { const m = s.match(new RegExp(`\\b${k}\\s*=\\s*["']([^"']*)["']`)); return m ? m[1] : null; };
const tag = (s, k) => { const m = s.match(new RegExp(`<(?:\\w+:)?${k}(?:\\s[^>]*)?>([^<]*)<`)); return m ? m[1].trim() : null; };
const ms = s => { const t = s ? Date.parse(s) : NaN; return Number.isFinite(t) ? t / 1000 : null; };
const isRun = s => /run|jog|treadmill|lauf|course|correr|corrida|corsa|跑/i.test(s || '');

export function gpx(txt) {
  const out = [];
  for (const T of txt.match(/<trk>[\s\S]*?<\/trk>|<trk\s[\s\S]*?<\/trk>/g) || []) {
    const pts = []; for (const m of T.matchAll(/<trkpt\b([^>]*?)(?:\/>|>([\s\S]*?)<\/trkpt>)/g)) { const b = m[2] || ''; pts.push({ lat: num(attr(m[1], 'lat')), lon: num(attr(m[1], 'lon')), t: ms(tag(b, 'time')), e: num(tag(b, 'ele')) }); }
    const type = tag(T.replace(/<trkseg[\s\S]*/, ''), 'type'); if (pts.length) out.push({ type: type === '9' ? 'running' : type, pts });
  }
  return out;
}
export function tcx(txt) {
  const out = [];
  for (const m of txt.matchAll(/<Activity\b([^>]*)>([\s\S]*?)<\/Activity>/g)) {
    const pts = [], A = m[2]; for (const p of A.matchAll(/<Trackpoint>([\s\S]*?)<\/Trackpoint>/g)) pts.push({ lat: num(tag(p[1], 'LatitudeDegrees')), lon: num(tag(p[1], 'LongitudeDegrees')), t: ms(tag(p[1], 'Time')), e: num(tag(p[1], 'AltitudeMeters')), d: num(tag(p[1], 'DistanceMeters')) });
    let secs = 0, dist = 0; for (const l of A.split(/<Lap\b/).slice(1)) { const h = l.replace(/<Track>[\s\S]*<\/Track>/, ''); secs += num(tag(h, 'TotalTimeSeconds')) || 0; dist += num(tag(h, 'DistanceMeters')) || 0; }
    out.push({ type: attr(m[1], 'Sport'), start: ms(tag(A, 'Id')) || (pts[0] && pts[0].t), moving: secs || null, dist: dist || null, pts });
  }
  return out;
}
const EPOCH = 631065600, BT = { 0: [1, 'getUint8', 255], 1: [1, 'getInt8', 127], 2: [1, 'getUint8', 255], 0x83: [2, 'getInt16', 0x7fff], 0x84: [2, 'getUint16', 0xffff], 0x85: [4, 'getInt32', 0x7fffffff], 0x86: [4, 'getUint32', 0xffffffff], 0x88: [4, 'getFloat32', NaN], 0x89: [8, 'getFloat64', NaN], 0x0a: [1, 'getUint8', 0], 0x8b: [2, 'getUint16', 0], 0x8c: [4, 'getUint32', 0] };
export function fit(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength), recs = [], ses = []; let off = 0, tz = null, sport = null;
  while (off + 12 <= buf.length) {
    const hs = buf[off]; if (hs < 12 || buf.toString('latin1', off + 8, off + 12) !== '.FIT') { if (!off) throw Error('not a FIT file'); break; }
    const end = Math.min(buf.length, off + hs + dv.getUint32(off + 4, true)), defs = {}; let p = off + hs, last = 0;
    try { while (p < end) {
      const h = buf[p++]; let loc, ct = null;
      if (h & 0x80) { loc = (h >> 5) & 3; ct = h & 31; }
      else if (h & 0x40) {
        const le = buf[p + 1] === 0, g = dv.getUint16(p + 2, le), nf = buf[p + 4], f = []; p += 5; let size = 0; for (let i = 0; i < nf; i++, p += 3) { f.push([buf[p], size, buf[p + 1], buf[p + 2]]); size += buf[p + 1]; }
        if (h & 0x20) { const nd = buf[p++]; for (let i = 0; i < nd; i++, p += 3) size += buf[p + 1]; }
        defs[h & 15] = { le, g, f, size }; continue;
      } else loc = h & 15;
      const D = defs[loc]; if (!D) throw Error('damaged'); const v = {};
      if (p + D.size > end) break;
      if (D.g === 20 || D.g === 18 || D.g === 34 || D.g === 12 || ct === null) for (const [n, o, sz, bt] of D.f) { const T = BT[bt]; if (!T || sz < T[0]) continue; const x = dv[T[1]](p + o, D.le); if (x !== T[2] && !Number.isNaN(x)) v[n] = x; }
      p += D.size; if (v[253] != null) last = v[253]; else if (ct !== null) { last += (ct - (last & 31) + 32) & 31; v[253] = last; }
      if (D.g === 20) recs.push({ t: v[253] + EPOCH, lat: v[0] != null && v[1] != null ? v[0] * 180 / 2 ** 31 : null, lon: v[0] != null && v[1] != null ? v[1] * 180 / 2 ** 31 : null, d: v[5] != null ? v[5] / 100 : null, e: v[78] != null ? v[78] / 5 - 500 : v[2] != null ? v[2] / 5 - 500 : null });
      else if (D.g === 18) ses.push(v); else if (D.g === 12) sport = v[0]; else if (D.g === 34 && v[5] != null && v[253] != null) tz = Math.round((v[5] - v[253]) / 900) * 900;
    } } catch (e) { if (!recs.length) throw e; }
    off = end + 2;
  }
  if (!ses.length) return recs.length ? [{ type: sport === 1 ? 'running' : sport == null ? null : 'other', tz, pts: recs }] : [];
  return ses.map(s => { const a = (s[2] ?? s[253]) + EPOCH, b = a + (s[7] || 0) / 1000 + 5; return { type: s[5] === 1 ? 'running' : 'other', tz, start: a, elapsed: s[7] / 1000 || null, moving: s[8] / 1000 || null, dist: s[9] / 100 || null, climb: s[22] ?? null, pts: ses.length > 1 ? recs.filter(r => r.t >= a && r.t <= b) : recs }; });
}
export function csv(txt) { const R = []; let r = [], f = '', q = false; for (let i = 0; i < txt.length; i++) { const c = txt[i]; if (q) { if (c === '"') { if (txt[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; } else if (c === '"') q = true; else if (c === ',') { r.push(f); f = ''; } else if (c === '\n') { r.push(f.replace(/\r$/, '')); R.push(r); r = []; f = ''; } else f += c; } if (f || r.length) { r.push(f); R.push(r); } return R; }
const dur = s => { const m = String(s || '').match(/^PT(?:([\d.]+)H)?(?:([\d.]+)M)?(?:([\d.]+)S)?$/); return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : null; };
function polar(j) { return (j.exercises || []).map(x => { const s = x.samples || {}, off = (j.timeZoneOffset ?? x.timezoneOffset ?? null), z = v => v == null ? null : /Z|[+-]\d\d:?\d\d$/.test(v) ? ms(v) : off == null ? ms(v) : ms(v + 'Z') - off * 60; return { type: x.sport || j.sport || j.name, tz: off == null ? null : off * 60, start: z(x.startTime || j.startTime), moving: dur(x.duration || j.duration), dist: x.distance ?? j.distance ?? null, climb: x.ascent ?? null, pts: (s.recordedRoute || []).map(p => ({ lat: p.latitude, lon: p.longitude, e: p.altitude ?? null, t: z(p.dateTime) })) }; }); }
const plain = r => ({ type: r.type || 'running', start: typeof r.start === 'number' ? r.start : ms(r.start), tz: r.tz_offset_s ?? null, dist: r.distance_m ?? null, moving: r.moving_s ?? null, elapsed: r.elapsed_s ?? null, climb: r.climb_m ?? null, pts: (r.points || []).map(p => ({ lat: p[0], lon: p[1], t: p[2] ?? null, d: p[3] ?? null, e: p[4] ?? null })) });

function unzip(file, dir) { // the system's own tool, into a new empty folder
  fs.mkdirSync(dir, { recursive: true }); const win = process.platform === 'win32', r = process.platform === 'linux' ? spawnSync('unzip', ['-qq', '-o', file, '-d', dir]) : spawnSync(win ? path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe') : '/usr/bin/tar', ['-xf', file, '-C', dir]);
  if (r.error || (r.status && r.status > 1)) throw Error(`could not open ${path.basename(file)}: ${r.error?.message || r.stderr}`); return dir;
}
const walk = (p, o = []) => { const s = fs.lstatSync(p); if (s.isSymbolicLink()) return o; if (s.isDirectory()) { if (path.basename(p) !== '__MACOSX') for (const f of fs.readdirSync(p)) walk(path.join(p, f), o); } else o.push(p); return o; };
async function apple(file) { // export.xml can be gigabytes, so it is read line by line
  const out = []; let w = null, m; const num2 = (l, k) => num(attr(l, k));
  for await (const l of readline.createInterface({ input: fs.createReadStream(file) })) {
    if (l.includes('<Workout ')) { w = { act: attr(l, 'workoutActivityType'), start: attr(l, 'startDate'), end: attr(l, 'endDate'), duration: num2(l, 'duration'), du: attr(l, 'durationUnit'), dist: num2(l, 'totalDistance'), unit: attr(l, 'totalDistanceUnit') }; if (/\/>\s*$/.test(l)) { out.push(w); w = null; } }
    else if (w) { if (l.includes('DistanceWalkingRunning') && l.includes('<WorkoutStatistics')) { w.dist = num2(l, 'sum'); w.unit = attr(l, 'unit'); } else if (l.includes('<FileReference')) w.route = attr(l, 'path'); else if (l.includes('HKElevationAscended') && (m = (attr(l, 'value') || '').match(/([\d.]+)\s*cm/))) w.climb = m[1] / 100; else if (l.includes('</Workout>')) { out.push(w); w = null; } }
  }
  return out.filter(w => /Running/.test(w.act || '')).map(w => { const o = (w.start || '').match(/([+-])(\d\d)(\d\d)$/), iso = s => ms((s || '').replace(/^(\S+) (\S+) ([+-]\d\d)(\d\d)$/, '$1T$2$3:$4')); return { type: 'running', start: iso(w.start), tz: o ? (o[1] === '-' ? -1 : 1) * (+o[2] * 3600 + +o[3] * 60) : null, moving: w.duration ? w.duration * (w.du === 's' ? 1 : w.du === 'hr' ? 3600 : 60) : null, elapsed: iso(w.end) - iso(w.start) || null, dist: w.dist ? w.dist * (/mi/.test(w.unit) ? 1609.344 : /km/.test(w.unit) ? 1000 : 1) : null, climb: w.climb ?? null, route: w.route, pts: [] }; });
}
export async function readAll(inputs, log = () => {}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'run-recap-')), acts = [], bad = []; let nz = 0;
  try {
    let files = []; for (const i of inputs) { if (!fs.existsSync(i)) throw Error('Not found: ' + i); files.push(...walk(path.resolve(i))); }
    for (let i = 0; i < files.length; i++) if (/\.zip$/i.test(files[i])) { try { files.push(...walk(unzip(files[i], path.join(tmp, 'z' + nz++)))); } catch (e) { bad.push([files[i], e.message]); } }
    files = files.filter(f => !/\.zip$/i.test(f)); const kinds = {}, skip = new Set(), meta = new Map(), push = (f, k, L) => { L.forEach(a => acts.push({ ...a, src: k, file: path.basename(f) })); kinds[k] = (kinds[k] || 0) + L.length; };
    for (const f of files.filter(f => path.basename(f).toLowerCase() === 'activities.csv')) { // Strava export
      const R = csv(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')), H = R[0].map(s => s.trim()), at = (r, n, lastOne) => { const k = lastOne ? H.lastIndexOf(n) : H.indexOf(n); return k < 0 ? null : r[k]; }; if (H.indexOf('Filename') < 0) { log('activities.csv is not in English, so run types come from the files themselves.'); continue; }
      const root = path.dirname(f); for (const r of R.slice(1)) { if (r.length < 5) continue; const fn = at(r, 'Filename'), two = H.indexOf('Distance') !== H.lastIndexOf('Distance'), dk = num((at(r, 'Distance', true) || '').replace(/,/g, '')), a = { type: at(r, 'Activity Type'), start: ms((at(r, 'Activity Date') || '') + ' UTC'), dist: dk == null ? null : two ? dk : dk * 1000, moving: num(at(r, 'Moving Time')), elapsed: num(at(r, 'Elapsed Time', true)), climb: num(at(r, 'Elevation Gain')) }; if (fn) meta.set(path.resolve(root, fn), a); else if (isRun(a.type) && a.dist) push(f, 'Strava, no file', [{ ...a, pts: [] }]); }
    }
    for (const f of files.filter(f => path.basename(f) === 'export.xml' || /^(export|exportar|exportieren|导出)\.xml$/i.test(path.basename(f)))) {
      const L = await apple(f), dir = path.dirname(f); files.forEach(g => { if (g.startsWith(dir + path.sep) && /workout-routes/.test(g)) skip.add(g); });
      for (const a of L) if (a.route) { const g = path.join(dir, a.route); if (fs.existsSync(g)) { const G = gpx(fs.readFileSync(g, 'utf8')); a.pts = G.flatMap(x => x.pts); } } push(f, 'Apple Health', L);
    }
    for (const f of files) {
      if (skip.has(f)) continue; let n = f.toLowerCase(), M = meta.get(f); if (M && !isRun(M.type)) { kinds['not a run'] = (kinds['not a run'] || 0) + 1; continue; }
      const g = n.endsWith('.gz'); if (g) n = n.slice(0, -3); const ext = path.extname(n); if (!['.gpx', '.tcx', '.fit', '.json'].includes(ext)) continue;
      try {
        let b = fs.readFileSync(f); if (g) b = zlib.gunzipSync(b); let L, k = ext.slice(1).toUpperCase();
        if (ext === '.fit') L = fit(b); else if (ext === '.gpx') L = gpx(b.toString('utf8')); else if (ext === '.tcx') L = tcx(b.toString('utf8'));
        else { const j = JSON.parse(b.toString('utf8')); if (Array.isArray(j.exercises)) { L = polar(j); k = 'Polar'; } else if (Array.isArray(j.runs)) { L = j.runs.map(plain); k = 'JSON'; } else continue; }
        if (M) L = L.slice(0, 1).map(a => ({ ...a, ...Object.fromEntries(Object.entries(M).filter(([, v]) => v != null)) })); const all = L.length; L = L.filter(a => a.type == null || a.type === '' || isRun(a.type)); if (all > L.length) kinds['not a run'] = (kinds['not a run'] || 0) + all - L.length; if (L.length) push(f, k, L);
      } catch (e) { bad.push([f, e.message]); }
    }
    return { acts, bad: bad.map(([f, m]) => [path.basename(f), m]), kinds };
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
