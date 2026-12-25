/* The flight: one steady 3D shot, straight through the middle of every route, drawn as a pure function of time.
   Shapes and timings come from recap.js (window.ROUTES and window.CUE), written by build. Any number of runs, 1 to 4 highlights. */
(() => {
const CUE = window.CUE, R = window.ROUTES, N = R.length, TAU = Math.PI * 2;
const W = 1080, H = 1920, F = 1 / 0.42, LENS = 0.20; // focal length; the look-at point sits at 40% of the height
const BG = [0x26, 0x25, 0x27].map(v => v / 255), OR = [1, 0x5a / 255, 0x1f / 255], WH = [0.96, 0.952, 0.937];
// ---- maths
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(a[0], a[1], a[2]), norm = a => mul(a, 1 / (len(a) || 1)), mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, io = x => { x = cl(x); return x * x * x * (x * (6 * x - 15) + 10); }, outE = x => x >= 1 ? 1 : x <= 0 ? 0 : 1 - Math.pow(2, -9 * x);
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const spin = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a); return add(add(mul(v, c), cross(k, v), s), k, dot(k, v) * (1 - c)); };
// ---- the centre line: slow bends left and right, a slighter rise and dip. Every route stands near it, upright, leaning back a little
const up0 = [0, 1, 0], DS = 0.12, M = [], U = [], CU = [], BEND = 4.6, WAVE = 25, RISE = 1.35, SWELL = 19, GAP = CUE.gap || 6.5, BACK = 9, HIGH = 1.75;
const C = u => { const k = ss(0, 110, u); return [k * BEND * Math.sin(u / WAVE), k * RISE * Math.sin(u / SWELL + 0.8), -u]; }, dirAt = u => norm(sub(C(u + 0.05), C(u - 0.05))), // it starts straight, so the whole stack is in view, then begins to bend
  level = u => { const d = dirAt(u); return norm([d[0], 0, d[2]]); };
const put = (p, u, c) => { M.push(p); U.push(u); CU.push(c); };
const line = (pts, ups, cus) => { for (let i = 0; i < pts.length; i++) { const a = M[M.length - 1], b = pts[i], d = len(sub(b, a)), u0 = U[U.length - 1], c0 = CU[CU.length - 1], n = Math.floor(d / DS); for (let k = 1; k <= n; k++) put(add(a, sub(b, a), k * DS / d), norm(mix3(u0, ups[i], k / n)), mix(c0, cus[i], k / n)); } };
const hermite = (a, ta, b, tb, ua, ub, ca, cb) => { const d = len(sub(b, a)), P = [], Q = [], V = [], n = 40; for (let i = 1; i <= n; i++) { const t = i / n, t2 = t * t, t3 = t2 * t, h = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, -2 * t3 + 3 * t2, t3 - t2]; P.push([0, 1, 2].map(k => h[0] * a[k] + h[1] * ta[k] * d + h[2] * b[k] + h[3] * tb[k] * d)); Q.push(norm(mix3(ua, ub, t))); V.push(mix(ca, cb, t)); } line(P, Q, V); };
const glide = (u0, u1) => { const P = [], Q = [], V = []; for (let u = u0 + 0.5; u < u1; u += 0.5) { P.push(C(u)); Q.push(up0); V.push(u); } P.push(C(u1)); Q.push(up0); V.push(u1); line(P, Q, V); };
const here = () => (M.length - 1) * DS, rnd = rng(26); put(C(0), up0, 0);
// how each run is placed: a gate the line goes through, flat below the line, or tilted. Nothing moves; the arrow travels to them
const POSE = ['gate', 'flat', 'gate', 'tilt', 'gate', 'flat', 'gate', 'flat', 'tilt'];
let uNow = 0, uNext = 30;
R.forEach((r, i) => {
  const hero = r.hero, n0 = r.p.length / 2, X = [], Y = []; for (let j = 0; j < n0; j++) { X.push(r.p[2 * j]); Y.push(r.p[2 * j + 1]); }
  const hw = (Math.max(...X) - Math.min(...X)) / 2, hh = (Math.max(...Y) - Math.min(...Y)) / 2, k = hero ? Math.min(4.0 / hw, 3.4 / hh) : Math.min(6.4 / hw, 5.6 / hh) * (0.80 + 0.20 * cl((r.km - 2) / 8));
  // laps: the same clean loop laid on top of itself, a thin stack instead of a spring
  const laps = r.lap ? Math.max(1, Math.round(r.lap)) : 1; r.layers = laps; r.lift = r.lap ? Math.min(hero ? 0.085 : 0.014, laps * (hero ? 0.006 : 0.002)) * 2 * hw * k : 0;
  r.L = []; for (let q = 0; q < laps; q++) for (let j = q ? 1 : 0; j < n0; j++) r.L.push([X[j] * k, Y[j] * k, laps > 1 ? ((q + j / n0) / laps - 0.5) * r.lift : 0]);
  r.n = r.L.length; r.scale = 1; r.s = [0]; for (let j = 1; j < r.n; j++) r.s.push(r.s[j - 1] + len(sub(r.L[j], r.L[j - 1]))); r.len = r.s[r.n - 1];
  r.u = uNext; const d = level(r.u), rt = norm(cross(d, up0)), pose = hero ? 'hero' : POSE[i % POSE.length], q1 = rnd(), q2 = rnd(), q3 = rnd(), sd = i % 2 ? 1 : -1; r.pose = pose;
  const lean = (hero && laps > 1 ? 36 : hero ? 16 : pose === 'flat' ? 82 + 7 * q1 : pose === 'tilt' ? 42 + 16 * q1 : 4 + 14 * q1) * Math.PI / 180, turn = hero ? 0 : pose === 'gate' ? (q2 * 2 - 1) * 0.42 : pose === 'flat' ? (q2 * 2 - 1) * 0.9 : sd * (0.35 + 0.4 * q2), sp = v => spin(v, up0, turn);
  r.X = sp(rt); r.Y = sp(add(mul(up0, Math.cos(lean)), d, Math.sin(lean))); r.Z = sp(add(mul(d, -Math.cos(lean)), up0, Math.sin(lean)));
  r.O = hero ? C(r.u) : add(add(C(r.u), rt, sd * (0.6 + 1.5 * q3)), up0, pose === 'flat' ? -1.5 - 1.1 * q1 : pose === 'tilt' ? -0.6 : 0.5 + 0.9 * (q1 - 0.5)); r.pt = j => add(add(add(r.O, r.X, r.L[j][0]), r.Y, r.L[j][1]), r.Z, r.L[j][2]); r.ex = r.n - 1;
  if (!hero) { glide(uNow, r.u); r.S0 = r.S1 = here(); uNow = r.u; uNext = r.u + (R[i + 1] && R[i + 1].hero ? 13 : GAP); return; }
  // records: the arrow leaves the line, traces the route, and comes back to the line
  glide(uNow, r.u - 9); const m = laps > 1 ? n0 : r.n, walk = j => laps > 1 ? add(add(add(r.O, r.X, r.L[j][0]), r.Y, r.L[j][1]), r.Z, (j / (m - 1) - 0.5) * r.lift + 0.1) : r.pt(j); // on a stack the arrow goes round once while the laps land under it
  hermite(C(r.u - 9), d, walk(0), norm(sub(walk(3), walk(0))), up0, r.Z, r.u - 9, r.u - 6); r.S0 = here(); const P = [], Q = [], V = []; for (let j = 1; j < m; j++) { P.push(walk(j)); Q.push(r.Z); V.push(r.u - 6 + 1.5 * j / m); } line(P, Q, V); r.S1 = here();
  hermite(walk(m - 1), norm(sub(walk(m - 1), walk(m - 4))), C(r.u + 11), dirAt(r.u + 11), r.Z, up0, r.u - 4.5, r.u + 11); uNow = r.u + 11; uNext = r.u + (R[i + 1] && R[i + 1].hero ? 24 : 16);
});
glide(uNow, uNow + 170);
// smooth the arrow's line a little, and the camera's a lot
const blur = (A, sig) => { let B = A; for (let pass = 0; pass < 3; pass++) { const w = Math.max(1, Math.round(sig / DS)), n = B.length, C = new Array(n); let s = [0, 0, 0], a = 0, b = -1; for (let i = 0; i < n; i++) { const lo = Math.max(0, i - w), hi = Math.min(n - 1, i + w), q = Math.min(i - lo, hi - i); const l2 = i - q, h2 = i + q; while (b < h2) s = add(s, B[++b]); while (b > h2) s = sub(s, B[b--]); while (a < l2) s = sub(s, B[a++]); while (a > l2) s = add(s, B[--a]); C[i] = mul(s, 1 / (h2 - l2 + 1)); } B = C; } return B; };
const U1 = blur(U, 3).map(norm);
const at = (A, s) => { const x = cl(s / DS, 0, A.length - 1.001), i = Math.floor(x); return mix3(A[i], A[i + 1], x - i); };
// ---- time to distance along the path
const HERO = R.filter(r => r.hero); HERO.forEach(r => { r.c = CUE.stops[r.hero]; });
const RANK = CUE.order.map(k => HERO.find(r => r.hero === k)), SIZE = [[3.9], [3.0, 3.9], [2.8, 3.4, 3.95], [2.6, 3.0, 3.45, 3.95]][RANK.length - 1]; // finale: shortest lights first and sits smallest
RANK.forEach((r, i) => { r.fs = SIZE[i]; r.next = RANK[i + 1]; r.dir = r.layers > 1 ? [0, 0.55, 0.83] : [0, 0.16, 0.98]; }); const L0 = Math.min(...Object.values(CUE.light));
const lastS = R[N - 1].S1, K = [[0, 0]]; if (CUE.mid) K.push([CUE.mid[0], (R[CUE.mid[1]].S1 + R[CUE.mid[1] + 1].S0) / 2]); // the record stretches have their own ease, below
const runOn = r => r.c.runOn || 0.8; HERO.forEach(r => K.push([r.c.in, r.S0], [r.c.out, r.S1 + runOn(r)])); K.push([CUE.lastRun, lastS + (R[N - 1].hero ? 1.2 : 1)], [CUE.lastRun + 1.0, lastS + 13], [CUE.gather + 1.2, lastS + 26], [CUE.end, lastS + 27]);
const segs = K.slice(1).map((b, i) => (b[1] - K[i][1]) / (b[0] - K[i][0])), slope = K.map((_, i) => i === 0 ? segs[0] : i === K.length - 1 ? 0 : Math.min(3 * Math.min(segs[i - 1], segs[i]), 2 * segs[i - 1] * segs[i] / (segs[i - 1] + segs[i])));
HERO.forEach(r => { const i = K.findIndex(k => k[0] === r.c.in); r.v = Math.min(slope[i], (r.S1 - r.S0) / (r.c.hit - r.c.in) * 1.5); slope[i] = r.v; slope[i + 1] = 1.2; });
const sAt = t => {
  for (const r of HERO) if (t >= r.c.in && t <= r.c.out) { const T = r.c.hit - r.c.in, L = r.S1 - r.S0, x = (t - r.c.in) / T; if (x >= 1) return r.S1 + runOn(r) * Math.pow((t - r.c.hit) / (r.c.out - r.c.hit), 1.2 * (r.c.out - r.c.hit) / runOn(r)); const m = Math.min(r.v * T, L * 2.4), x2 = x * x, x3 = x2 * x; return r.S0 + (x3 - 2 * x2 + x) * m + (-2 * x3 + 3 * x2) * L; }
  let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
  const [a, sa] = K[i], [b, sb] = K[i + 1], T = b - a, x = cl((t - a) / T), x2 = x * x, x3 = x2 * x;
  return (2 * x3 - 3 * x2 + 1) * sa + (x3 - 2 * x2 + x) * T * slope[i] + (-2 * x3 + 3 * x2) * sb + (x3 - x2) * T * slope[i + 1];
};
const M1 = M.map((_, i) => i); { const A = blur(M, 0.14), B = blur(M, 1.1); for (let i = 0; i < M.length; i++) { const x = i * DS; let k = 0; for (const r of HERO) k = Math.max(k, ss(r.S0 - 10, r.S0 - 3, x) * (1 - ss(r.S1 + 3, r.S1 + 10, x))); M1[i] = mix3(B[i], A[i], k); } }
const cuAt = s => { const x = cl(s / DS, 0, CU.length - 1.001), i = Math.floor(x); return mix(CU[i], CU[i + 1], x - i); }, HZ = 60, TN = Math.ceil(CUE.end * HZ) + 1; // where the camera's place on the centre line is, eased over time
let CT = Array.from({ length: TN }, (_, i) => cuAt(sAt(i / HZ))); for (let p = 0; p < 3; p++) CT = CT.map((_, i) => { let q = 0, n = 0; for (let j = i - 7; j <= i + 7; j++) { q += CT[Math.max(0, Math.min(TN - 1, j))]; n++; } return q / n; });
const cuT = t => { const x = cl(t * HZ, 0, TN - 1.001), i = Math.floor(x); return mix(CT[i], CT[i + 1], x - i); };
// how much of route r is orange (0..1 of its length) when the arrow is at s
const fill = (r, s) => r.hero ? (s <= r.S0 ? 0 : r.layers > 1 ? Math.floor(cl((s - r.S0) / (r.S1 - r.S0)) * r.layers + 1e-4) / r.layers : cl((s - r.S0) / (r.S1 - r.S0))) : cl((s - r.S1 + 5) / 5); // a run draws itself just before the arrow reaches it
// ---- the numbers on screen, from the arrow's place on the path
const stats = t => { const s = sAt(t); let i = 0; while (i < N && R[i].S1 <= s) i++; const p = i ? R[i - 1] : { no: 0, km: 0, h: 0, el: 0, S1: 0 }, q = R[Math.min(i, N - 1)], f = i < N ? cl((s - p.S1) / (q.S1 - p.S1)) : 0; return { runs: p.no, done: i >= N, km: mix(p.km, q.km, f), h: mix(p.h, q.h, f), el: mix(p.el, q.el, f), m: (i ? p : q).m, w: i ? p.w : -1, s }; };
window.FLIGHT = { stats, R, sAt, heroes: HERO.map(r => R.indexOf(r)), hits: R.map(r => { let a = 0, b = CUE.end; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; sAt(m) < r.S1 ? a = m : b = m; } return +a.toFixed(3); }) };
// ---- records: the camera glides to a stop square in front of the route
HERO.forEach(r => { const d = mul(level(r.u), -1), f = mul(d, -1), x = norm(cross(f, up0)), y = up0; let D = 12, c = r.O; const pts = r.L.map((_, j) => r.pt(j)); for (let it = 0; it < 20; it++) { const cam = add(c, d, D); let a = [9, 9], b = [-9, -9]; pts.forEach(p => { const q = sub(p, cam), z = dot(q, f), X = dot(q, x) / z * F, Y = dot(q, y) / z * F * W / H; a = [Math.min(a[0], X), Math.min(a[1], Y)]; b = [Math.max(b[0], X), Math.max(b[1], Y)]; }); D *= Math.max((b[0] - a[0]) / 1.58, (b[1] - a[1]) / 0.66); c = add(add(c, x, (a[0] + b[0]) / 2 * D / F), y, (a[1] + b[1]) / 2 * D / F * H / W); } r.cam = [D, c, d]; });
const heroCam = (r, t) => { const [D, c, d] = r.cam, k = mix(1.06, 1.02, io((t - r.c.in) / (r.c.hit - r.c.in))) - 0.018 * (t - r.c.hit) / (r.c.out - r.c.hit), a = 0.075 * (t - r.c.hit) / (r.c.out - r.c.hit); return { p: add(c, spin(d, up0, a), D * k), l: c }; }; // the creep and slight turn never stop, so a hold is never a frozen picture
// ---- the finale: every route around one centre, straight ahead of the arrow
const endDir = norm(sub(M1[M1.length - 1], M1[M1.length - 200])), BALL = add(at(M1, lastS + 62), up0, 0.4), g = rng(7), bx = norm(cross(endDir, up0)), by = cross(bx, endDir);
R.forEach((r, i) => { let m = 0; r.L.forEach(p => m = Math.max(m, Math.hypot(p[0], p[1]))); r.gs = (r.hero ? r.fs : 4.6 + g() * 0.9) / m; const dirs = r.hero ? r.dir : null; const z = 2 * g() - 1, a = g() * TAU, q = Math.sqrt(1 - z * z); const n = norm(dirs ? add(add(mul(bx, dirs[0]), by, dirs[1]), endDir, -dirs[2]) : [q * Math.cos(a), z, q * Math.sin(a)]); let e = Math.abs(n[1]) > 0.9 ? bx : up0; const X = spin(norm(cross(e, n)), n, r.hero ? 0 : g() * TAU); r.gX = X; r.gY = cross(n, X); r.gZ = n; const z2 = 2 * g() - 1, a2 = g() * TAU, q2 = Math.sqrt(1 - z2 * z2); r.from = mul([q2 * Math.cos(a2), z2 * 0.8, q2 * Math.sin(a2)], 34 + g() * 30); r.gd = g() * 0.45; r.gj = mul([g() - 0.5, g() - 0.5, g() - 0.5], r.hero ? 0 : 1.1); });
// ---- WebGL
const cv = document.getElementById('sky'), gl = cv.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true, alpha: false });
if (!gl.getExtension('EXT_color_buffer_float')) console.warn('no float buffers');
const prog = (v, f) => { const p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
const tube = prog(`layout(location=0) in vec3 p; layout(location=1) in vec3 n1; layout(location=2) in vec3 n2; layout(location=3) in vec2 as;
uniform mat3 rot; uniform vec3 org; uniform vec3 cam, cx, cy, cz; uniform float scl, zs, u0, u1, rOn, rOff, pxOn, pxOff, taper, near2;
out vec3 vN; out vec3 vV; out float vS; out float vD;
void main(){ vec3 w=org+rot*(p*vec3(scl,scl,scl*zs)); float d=dot(w-cam,cz); float on=step(u0,as.y)*step(as.y,u1); if(taper>0.) on*=1.;
 float px=max(d,.1)*${(2 / F / W).toFixed(8)}; float r=mix(max(rOff,pxOff*px*.5), max(rOn,pxOn*px*.5), on); if(taper>0.) r*=smoothstep(u0,u0+taper,as.y)*step(as.y,u1);
 vec3 n=rot*(n1*cos(as.x)+n2*sin(as.x)); w+=n*r; vec3 q=w-cam; vN=n; vV=-normalize(q); vS=as.y; vD=dot(q,cz);
 gl_Position=vec4(dot(q,cx)*${F.toFixed(6)}, dot(q,cy)*${(F * W / H).toFixed(6)}+${LENS.toFixed(3)}*dot(q,cz), (dot(q,cz)*1.0002-.1), dot(q,cz)); }`,
`in vec3 vN; in vec3 vV; in float vS; in float vD; out vec4 o; uniform vec3 cOn,cOff,bg; uniform float u0,u1,dimOn,dimOff,fogA,fogB; uniform int pass; uniform vec3 key; uniform float soften;
void main(){ float on=step(u0,vS)*step(vS,u1); float soft=soften*on; if(pass==0&&soft>0.001) discard; if(pass==1&&soft<=0.001) discard;
 vec3 n=normalize(vN); float nv=max(dot(n,normalize(vV)),0.), l=.80+.24*dot(n,key); vec3 c=on>.5? cOn*l : cOff*(.94+.06*l);
 float k=(on>.5?dimOn:dimOff)*(1.-smoothstep(fogA,fogB,vD)); c=mix(bg,c,k);
 float a=pass==1? smoothstep(0.,.08+.85*soft,nv)*smoothstep(1.,3.2,vD)*k : 1.; if(pass==1) c=cOn*l; o=vec4(c,a); }`);
const flat = prog(`layout(location=0) in vec3 p; layout(location=1) in vec3 n; uniform vec3 pos,ax,ay,az,cam,cx,cy,cz; uniform float sz; uniform vec3 mulv; out vec3 vN;
void main(){ vec3 v=p*mulv; vec3 w=pos+sz*(ax*v.x+ay*v.y+az*v.z); vec3 q=w-cam; vN=ax*n.x+ay*n.y+az*n.z; gl_Position=vec4(dot(q,cx)*${F.toFixed(6)}, dot(q,cy)*${(F * W / H).toFixed(6)}+${LENS.toFixed(3)}*dot(q,cz), (dot(q,cz)*1.0002-.1), dot(q,cz)); }`,
`in vec3 vN; out vec4 o; uniform vec3 col; uniform float alpha; void main(){ o=vec4(col,alpha); }`);
const post = prog(`void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1.); gl_Position=vec4(p,0.,1.); }`, `uniform sampler2D t; uniform float k; out vec4 o; void main(){ o=vec4(texelFetch(t,ivec2(gl_FragCoord.xy),0).rgb*k,1.); }`);
const over = prog(`void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1.); gl_Position=vec4(p,0.,1.); }`, `uniform sampler2D t; out vec4 o; void main(){ o=texelFetch(t,ivec2(gl_FragCoord.xy),0); }`);
const RING = 7, mkTube = (P, S) => { // parallel transport keeps the tube from twisting
  const n = P.length, v = new Float32Array(n * RING * 11), ix = new Uint32Array((n - 1) * RING * 6); let a = null, o = 0;
  for (let i = 0; i < n; i++) { const t = norm(sub(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)])); if (!a) a = norm(cross(Math.abs(t[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], t)); a = norm(sub(a, mul(t, dot(a, t)))); const b = cross(t, a); for (let j = 0; j < RING; j++) { v.set([...P[i], ...a, ...b, j / RING * TAU, S[i]], o); o += 11; } }
  o = 0; for (let i = 0; i < n - 1; i++) for (let j = 0; j < RING; j++) { const q = i * RING + j, w = i * RING + (j + 1) % RING; ix.set([q, w, q + RING, w, w + RING, q + RING], o); o += 6; }
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 2, 36]].forEach(([l, s, f]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 44, f); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); return { vao, n, c: ix.length }; };
R.forEach(r => { r.tube = mkTube(r.L, r.s.map(s => s / r.len)); r.rot = new Float32Array([...r.X, ...r.Y, ...r.Z]); });
const TP = [], TS = []; for (let i = 0; i < M1.length; i += 2) { TP.push(M1[i]); TS.push(i * DS); } const trail = mkTube(TP, TS);
const flatMesh = (tris) => { const v = []; tris.forEach(([a, b, c, out]) => { let n = norm(cross(sub(b, a), sub(c, a))); if (dot(n, out) < 0) n = mul(n, -1); [a, b, c].forEach(p => v.push(...p, ...n)); }); const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); return { vao, n: v.length / 6 }; };
const rim = [[0, 1.05], [-0.74, -0.8], [0, -0.42], [0.74, -0.8]];
const arrowM = flatMesh([[0, 1, 2], [0, 2, 3]].map(k => [...k.map(i => [...rim[i], 0]), [0, 0, 1]]));
// buffers: multisampled scene -> texture -> summed over the shutter
const rb = (f, s) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, f, W, H); return r; };
const S = Math.min(8, gl.getParameter(gl.MAX_SAMPLES)), fbM = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbM); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb(gl.RGBA8, S)); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb(gl.DEPTH_COMPONENT24, S));
const tex = f => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, f, W, H); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); const b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, b }; };
const one = tex(gl.RGBA8), sum = tex(gl.RGBA16F), emptyV = gl.createVertexArray();
// ---- the world at time t
const heroOn = (r, t) => io((t - r.c.in + 0.45) / 1.15) * (1 - io((t - r.c.out + 0.10) / 0.95));
function camera(t) {
  const s = sAt(t), a = at(M1, s), u = cuT(t), g = v => { const q = C(v); return [q[0] * 0.86, q[1] * 0.70, q[2]]; }, b = g(u), dir = norm(sub(g(u - 2), g(u - 6))); const back = 5 * ss(CUE.lastRun - 0.3, CUE.gather + 0.6, t); let p = add(add(b, dir, -BACK - back), up0, HIGH + back * 0.35), l = add(b, up0, 0.72), rl = 0; // the camera takes the bends a little softer and later than the line, so the arrow and its trail drift across the frame
  let hero = null, hk = 0; for (const r of HERO) { const k = heroOn(r, t); if (k > 0) { const h = heroCam(r, t); p = mix3(p, h.p, k); l = mix3(l, h.l, k); rl *= 1 - k; hero = r; hk = k; } }
  const e = io((t - CUE.gather + 0.2) / 2.0); if (e > 0) { const an = 0.13 * ss(0, 3.0, t - CUE.gather) + 0.05 * Math.max(0, t - CUE.gather - 1), dd = spin(mul(endDir, -1), up0, -an), q = add(add(BALL, dd, 18.3), up0, 1.6); p = mix3(p, q, e); l = mix3(l, add(BALL, up0, -0.1), e); rl *= 1 - e; }
  const cz = norm(sub(l, p)); let cx = norm(cross(cz, up0)), cy = cross(cx, cz); if (rl) { cx = spin(cx, cz, rl); cy = spin(cy, cz, rl); }
  return { p, cx, cy, cz, s, a, u, hero, hk, e };
}
// which way the arrow points: the direction the line runs on the screen where the arrow is, smoothed over a few frames
const onScreen = (c, p) => { const q = sub(p, c.p), z = dot(q, c.cz); return [dot(q, c.cx) / z * F * W / 2, dot(q, c.cy) / z * F * W / 2]; };
let HT = []; for (let i = 0; i < TN; i++) { const c = camera(Math.min(i / HZ, CUE.gather)), a = onScreen(c, at(M1, c.s - 0.6)), b = onScreen(c, at(M1, c.s + 0.35)), h = Math.atan2(b[1] - a[1], b[0] - a[0]), o = i ? HT[i - 1] : h; HT.push(o + Math.atan2(Math.sin(h - o), Math.cos(h - o))); }
for (let p = 0; p < 3; p++) HT = HT.map((_, i) => { let q = 0; for (let j = i - 4; j <= i + 4; j++) q += HT[Math.max(0, Math.min(TN - 1, j))]; return q / 9; }); // a hairpin becomes a quick swing, never a flip
const heading = t => { const x = cl(t * HZ, 0, TN - 1.001), i = Math.floor(x); return mix(HT[i], HT[i + 1], x - i); };
const set3 = (l, v) => gl.uniform3f(l, v[0], v[1], v[2]);
function scene(t) {
  const c = camera(t), { s, hk, e } = c, key = norm(add(add(mul(c.cx, -0.55), c.cy, 0.75), c.cz, -0.45)), dim = 1 - 0.87 * hk;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbM); gl.viewport(0, 0, W, H); gl.depthMask(true); gl.clearColor(...BG, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND);
  gl.useProgram(tube.p); const u = tube.u; set3(u.cam, c.p); set3(u.cx, c.cx); set3(u.cy, c.cy); set3(u.cz, c.cz); set3(u.bg, BG); set3(u.cOn, OR); set3(u.cOff, WH); set3(u.key, key); gl.uniform1f(u.near2, 0);
  const inEnd = t >= CUE.gather - 0.35, lit = r => inEnd && r.hero ? ss(CUE.light[r.hero], CUE.light[r.hero] + 0.55, t) : 0, anyLit = inEnd ? ss(L0 - 0.1, L0 + 0.4, t) : 0;
  const route = (r, pass) => {
    let f = fill(r, s), sc = 1, zs = 1, org = r.O, rot = r.rot, on = [0, f], many = r.layers > 2, past = s - r.S1, ahead = r.S1 - s, soften = 0; const other = c.hero && c.hero !== r ? 1 - 0.93 * hk : 1;
    let d1 = other, d2 = other, w = 0.02, wo = many ? 0.004 : 0.011, po = many ? 5 : 11, pf = many ? 1.8 : 2.4;
    if (!r.hero || t > r.c.out) { d1 *= 1 - (r.hero ? ss(r.c.out, r.c.out + 0.5, t) : (r.pose === 'gate' ? ss(5, 10, past) : ss(7, 15, past))); soften = r.hero ? (t > r.c.out ? Math.max(0.01, ss(r.c.out, r.c.out + 0.3, t)) : 0) : past > 0 ? ss(0, 3, past) : 0; }
    if (c.hero === r && hk > 0) { d1 = d2 = t > r.c.out ? d1 : 1; d2 = mix(1, 0.55, hk); po = r.layers > 1 ? 2.5 : 15; pf = r.layers > 1 ? 1.3 : 2.2; }
    if (inEnd) { const k = outE((t - CUE.gather - r.gd) / 1.5), q = add(add(BALL, mul(r.from, 1 - k)), r.gj, k); const tw = (1 - k) * 1.6, X = spin(r.gX, r.gZ, tw), Y = spin(r.gY, r.gZ, tw); soften = 0; sc = r.gs; zs = r.layers > 1 ? (r.hero ? 0.8 : 0.12) : 1; rot = new Float32Array([...X, ...Y, ...r.gZ]); org = r.hero ? add(q, endDir, -5.5) : q; const L = lit(r); on = [0, L]; w = 0.02; po = r.hero && r.layers > 1 ? 3 : 14; pf = 1.8; wo = 0; { const nx = r.next && CUE.light[r.next.hero]; d1 = nx ? 1 - 0.5 * ss(nx - 0.1, nx + 0.4, t) : 1; } d2 = cl((t - CUE.gather + 0.35) / 0.35) * mix(0.95, 0.6, anyLit); }
    else { const z = dot(sub(org, c.p), c.cz); if (z < -9 || z > 330 || d1 + d2 < 0.01) return; pf = mix(pf, 1.3, ss(14, 60, z)); wo *= (many ? 1.6 : 2.3) * (1 - ss(24, 70, z)); w = 0.055; }
    gl.uniformMatrix3fv(u.rot, false, rot); set3(u.org, org); gl.uniform1f(u.scl, sc); gl.uniform1f(u.zs, zs); gl.uniform1f(u.u0, on[1] > 0 ? -1 : 2); gl.uniform1f(u.u1, on[1]); gl.uniform1f(u.rOn, w); gl.uniform1f(u.rOff, wo); gl.uniform1f(u.pxOn, po); gl.uniform1f(u.pxOff, pf); gl.uniform1f(u.taper, 0); gl.uniform1f(u.dimOn, d1); gl.uniform1f(u.dimOff, d2); gl.uniform1f(u.fogA, inEnd ? (r.hero && lit(r) > 0 ? 60 : mix(60, 12.5, e)) : 9); gl.uniform1f(u.fogB, inEnd ? (r.hero && lit(r) > 0 ? 110 : mix(110, 27, e)) : mix(330, 125, ss(0.6, 3, t))); gl.uniform1i(u.pass, pass); gl.uniform1f(u.soften, soften);
    gl.bindVertexArray(r.tube.vao); gl.drawElements(gl.TRIANGLES, r.tube.c, gl.UNSIGNED_INT, 0);
  };
  const top = r => (inEnd && r.hero && lit(r) > 0) || (!inEnd && c.hero === r && hk > 0.02);
  const drawTrail = pass => { const al = 1 - ss(CUE.gather, CUE.gather + 0.8, t); tr = c.hero && s < c.hero.S1 ? 1 - ss(0.02, 0.3, hk) : 1; if (al * tr <= 0.01) return; gl.uniformMatrix3fv(u.rot, false, new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1])); set3(u.org, [0, 0, 0]); gl.uniform1f(u.scl, 1); gl.uniform1f(u.zs, 1); gl.uniform1f(u.u0, Math.max(s - 34, ...HERO.map(r => s >= r.S1 ? r.S1 : -99))); gl.uniform1f(u.u1, s); gl.uniform1f(u.rOn, 0.036 * (1 - hk)); gl.uniform1f(u.rOff, 0); gl.uniform1f(u.pxOn, c.hero && s < c.hero.S1 ? 13 * (1 - hk) : 13); gl.uniform1f(u.pxOff, 0); gl.uniform1f(u.taper, hk > 0.9 ? 0.01 : 14); gl.uniform1f(u.dimOn, al * tr); gl.uniform1f(u.dimOff, 0); gl.uniform1f(u.fogA, 60); gl.uniform1f(u.fogB, 120); gl.uniform1i(u.pass, pass); gl.uniform1f(u.soften, tr < 1 ? 0.02 : 0); gl.bindVertexArray(trail.vao); const i0 = Math.max(0, Math.floor((s - 36) / DS / 2)), i1 = Math.min(trail.n - 1, Math.ceil(s / DS / 2) + 1); gl.drawElements(gl.TRIANGLES, (i1 - i0) * RING * 6, gl.UNSIGNED_INT, i0 * RING * 24); };
  R.forEach(r => top(r) || route(r, 0));
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); if (!inEnd) R.forEach(r => top(r) || route(r, 1)); gl.depthMask(true); gl.disable(gl.BLEND);
  if (hk > 0.02 || inEnd) gl.clear(gl.DEPTH_BUFFER_BIT);
  (inEnd ? [...RANK].sort((a, b) => (b.layers > 1) - (a.layers > 1)) : R).forEach(r => { if (!top(r)) return; const going = !inEnd && t > r.c.out; if (going) { gl.enable(gl.BLEND); gl.depthMask(false); } route(r, going ? 1 : 0); if (going) { gl.disable(gl.BLEND); gl.depthMask(true); } }); // a record fades without cutting into what is behind it
  drawTrail(0); gl.enable(gl.BLEND); gl.depthMask(false); drawTrail(1); gl.depthMask(true);
}
const ARROW = 0.0205; // the arrow's size on screen
function arrow(t) {
  const c = camera(t);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbM); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  // a small flat arrow, no outline, that turns with the line
  const al = 1 - ss(CUE.gather + 0.55, CUE.gather + 1.05, t); if (al > 0) {
    const h = heading(t), fw = add(mul(c.cx, Math.cos(h)), c.cy, Math.sin(h)), rt = add(mul(c.cx, Math.sin(h)), c.cy, -Math.cos(h)), z = dot(sub(c.a, c.p), c.cz), sz = z * ARROW * (0.4 + 0.6 * al);
    gl.useProgram(flat.p); const q = flat.u; set3(q.cam, c.p); set3(q.cx, c.cx); set3(q.cy, c.cy); set3(q.cz, c.cz); set3(q.ax, rt); set3(q.ay, fw); set3(q.az, mul(c.cz, -1)); set3(q.pos, c.a); gl.uniform3f(q.mulv, 1, 1, 1); gl.uniform1f(q.sz, sz); gl.uniform1f(q.alpha, al); set3(q.col, [1, 1, 1]);
    gl.bindVertexArray(arrowM.vao); gl.drawArrays(gl.TRIANGLES, 0, arrowM.n); }
}
window.FLIGHT.probe = t => { const c = camera(t); return { cz: c.cz, cx: c.cx, a: onScreen(c, c.a), h: heading(t) }; };
window.renderFlight = t => {
  t = cl(t, 0, CUE.end - 1e-3); const n = t > CUE.gather + 2.2 ? 2 : 8, sh = 0.15 / 30;
  gl.bindFramebuffer(gl.FRAMEBUFFER, sum.b); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  for (let i = 0; i < n; i++) {
    scene(cl(t + ((i + 0.5) / n - 0.5) * sh * (n > 1 ? 1 : 0), 0, CUE.end));
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fbM); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, one.b); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sum.b); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(post.p); gl.bindVertexArray(emptyV); gl.bindTexture(gl.TEXTURE_2D, one.t); gl.uniform1f(post.u.k, 1 / n); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(post.p); gl.bindTexture(gl.TEXTURE_2D, sum.t); gl.uniform1f(post.u.k, 1); gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (t < CUE.gather + 1.05) { arrow(t); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fbM); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, one.b); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(over.p); gl.bindVertexArray(emptyV); gl.bindTexture(gl.TEXTURE_2D, one.t); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); }
  gl.finish();
};
})();
