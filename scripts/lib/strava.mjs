// Collects what the Strava connector returned. Claude Code keeps each result on this computer, in the log of the current session
// or in a file next to it, so nothing has to be retyped. Only results of the four Strava tools below are used.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const TOOLS = /__(search_activities|list_activities|get_athlete_best_efforts|get_activity_streams|get_activity_performance)$/;
export const EFFORT = { Fastest1k: 1000, FastestMile: 1609.344, Fastest5k: 5000, Fastest10k: 10000, Fastest15k: 15000, Fastest10Mile: 16093.44, FastestHalfMarathon: 21097.5, FastestMarathon: 42195, Fastest50k: 50000 };
const real = p => { try { return fs.realpathSync(p); } catch { return null; } };
function* fromLog(file, home) {
  const use = new Map(); for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.includes('tool_')) continue; let c; try { c = JSON.parse(line).message?.content; } catch { continue; } if (!Array.isArray(c)) continue;
    for (const b of c) {
      const m = b.type === 'tool_use' && TOOLS.exec(b.name || ''); if (m) use.set(b.id, { tool: m[1], input: b.input || {} });
      const u = b.type === 'tool_result' && use.get(b.tool_use_id); if (!u) continue; let t = typeof b.content === 'string' ? b.content : (b.content || []).map(x => x.text || '').join('');
      const s = t.match(/saved to:? ([^\n]+?\.(?:txt|json))/); if (s) { const p = real(s[1].trim()); if (!p || !p.startsWith(home + path.sep)) continue; t = fs.readFileSync(p, 'utf8'); }
      try { yield { ...u, result: JSON.parse(t) }; } catch { /* an error message, not data */ }
    }
  }
}
export function collect(folder) { // folder: only if Claude saved the results itself, one JSON file each: { "tool", "input", "result" }
  if (folder) return fs.readdirSync(folder).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(folder, f), 'utf8'))).filter(x => x.tool && x.result);
  const id = process.env.CLAUDE_CODE_SESSION_ID, home = real(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude')); if (!id || !/^[\w-]+$/.test(id) || !home) return null; const out = [], root = path.join(home, 'projects');
  for (const d of fs.existsSync(root) ? fs.readdirSync(root) : []) { const main = path.join(root, d, id + '.jsonl'), sub = path.join(root, d, id); if (fs.existsSync(main)) out.push(...fromLog(main, home)); if (fs.existsSync(sub)) for (const f of fs.readdirSync(sub, { recursive: true })) if (String(f).endsWith('.jsonl')) out.push(...fromLog(path.join(sub, String(f)), home)); }
  return out;
}
export function merge(db, L) { // db is kept in run-recap/strava.json, so a later session can carry on
  let wrong = 0; const pages = L.filter(x => x.result.has_next_page), more = pages.filter(p => { const next = p.result.next_offset ?? p.result.end_cursor, same = i => JSON.stringify({ ...i, offset: 0, after: 0, first: 0 }); return !L.some(x => x.tool === p.tool && same(x.input || {}) === same(p.input || {}) && String(x.input.offset ?? x.input.after) === String(next)); }).filter(p => p.input?.start_date_min || p.input?.range_start).map(p => p.result.next_offset ?? p.result.end_cursor);
  for (const { tool, input, result: r } of L) {
    if (Array.isArray(r.activities)) for (const a of r.activities) { if (!/^(Run|TrailRun|VirtualRun)$/.test(a.sport_type) || !a.summary) continue; if ('distance_display' in a.summary) { wrong++; continue; } const o = db.acts[a.id] || {}; db.acts[a.id] = { start: a.start_local, m: a.summary.distance, mv: a.summary.moving_time, el: a.summary.elapsed_time, up: a.summary.elevation_gain || 0, line: a.reduced_polyline || o.line || '' }; }
    if (Array.isArray(r.efforts)) for (const e of r.efforts) { const D = EFFORT[e.best_effort_type]; if (D && e.unit === 'seconds') { (db.eff[e.activity_id] ||= { day: e.date, t: {} }).t[D] = e.value; } }
    if (tool === 'get_activity_performance' && r.activity_id) for (const e of r.best_efforts || []) { const D = EFFORT[e.type_value]; if (D && e.unit === 'seconds') (db.eff[r.activity_id] ||= { day: (r.start_local || '').slice(0, 10), t: {} }).t[D] = e.value; }
    if (tool === 'get_activity_streams' && input.activity_id && (input.streams || []).includes('location')) { r.location ||= []; /* no GPS */ const o = db.streams[input.activity_id], full = x => x && x.time && x.distance ? 1 : 0; if (!o || full(r) > full(o) || (full(r) === full(o) && r.location.length >= o.location.length)) db.streams[input.activity_id] = { location: r.location, time: r.time, distance: r.distance }; }
  } return { wrong, more };
}
const decode = s => { const P = []; let i = 0, a = 0, b = 0; const next = () => { let n = 0, k = 0, c; do { c = s.charCodeAt(i++) - 63; n |= (c & 31) << k; k += 5; } while (c >= 32 && i < s.length); return n & 1 ? ~(n >> 1) : n >> 1; }; while (i < s.length) { a += next(); b += next(); P.push([a / 1e5, b / 1e5]); } return P; };
export function activities(db) {
  const out = []; for (const [id, a] of Object.entries(db.acts)) { const t0 = Date.parse(a.start + 'Z') / 1000, s = db.streams[id]; if (!Number.isFinite(t0)) continue; out.push({ id, start: t0, tz: 0, dist: a.m, moving: a.mv, elapsed: a.el, climb: a.up, eff: db.eff[id]?.t, pts: s ? s.location.map((p, i) => ({ lat: p?.[0], lon: p?.[1], t: s.time ? t0 + s.time[i] : null, d: s.distance?.[i] ?? null })).filter(p => p.lat != null) : a.line ? decode(a.line).map(p => ({ lat: p[0], lon: p[1], t: null })) : [] }); }
  // best times from runs that were not listed, such as last year's
  const past = Object.entries(db.eff).filter(([id, e]) => !db.acts[id] && e.day).map(([id, e]) => ({ id, ghost: true, day: e.day, start: Date.parse(e.day + 'T12:00:00Z') / 1000, m: Math.max(...Object.keys(e.t).map(Number)), moving: 0, elapsed: 0, climb: 0, geo: [], T: [], eff: e.t })); return { acts: out, past };
}
