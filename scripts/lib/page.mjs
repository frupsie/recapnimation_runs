// Writes the video page. Text positions, colours and moves are the finished design; only words, numbers and times change.
const em = s => [...s].reduce((a, c) => a + (/\d/.test(c) ? .665 : /[.,:' ]/.test(c) ? .3 : /[mwMW]/.test(c) ? .98 : .69), 0);
export function page(P, music) {
  const { cue: C, H, streak: S, sp } = P, stopH = Object.entries(C.stops).map(([id, c]) => ({ id, c, h: H.filter(h => h.id === id).at(-1) })), f = x => +x.toFixed(2), clip = (a, b) => `data-start="${f(a)}" data-duration="${f(b - a)}"`;
  const long = H.some(h => h.row.length > 5 || h.label.length > 6), n = H.length, B = long || n > 3 ? 80 : 100, A = long ? 44 : n > 3 ? 48 : 56, step = n > 3 ? 98 : 112, top0 = n > 3 ? 1196 : [1382, 1326, 1270][n - 1], big = s => f(Math.min(208, 860 / em(s))), kick = s => f(Math.min(76, 850 / em(s)));
  const D = { cue: { ...C, streakIn: sp?.in, streakOut: sp?.out }, weeks: P.weeks, ran: P.ran, streak: S && { from: S.from, n: S.n }, total: P.total, hours: P.hours, climb: P.climb, up: P.up, n: P.n, rows: H.map((h, i) => ({ id: 'row' + i, at: h.at })), stops: stopH.map(({ id, h }) => ({ id, longest: !!h.longest, to: h.longest ? parseFloat(h.big) : Math.floor(h.s), dec: h.big.includes('.') ? 1 : 0, text: h.big, was: h.was ? Math.floor(h.was.s) : 0 })) };
  const recap = `// Shapes are centred and scaled: no coordinates, places or names.\nwindow.CUE=${JSON.stringify(D.cue)};\nwindow.RECAP=${JSON.stringify(D)};\nwindow.ROUTES=${JSON.stringify(P.routes)};\n`;
  const best = stopH.map(({ id, c, h }) => `
  <div id="${id}" class="clip t" ${clip(c.in + .1, c.out + .1)} data-track-index="5">
    <span class="tr halo or">${h.day}</span><span class="num kick or" style="font-size:${kick(h.title)}px">${h.title}</span><span id="${id}n" class="num hero" style="font-size:${big(h.big + (h.longest ? 'mm' : ''))}px">${h.big}</span><span class="num pace">${h.longest ? h.small : h.small.replace(/ (\/\w+)/, ' <small>$1</small>')}</span>${h.was ? `<span class="side">${h.was.year} best: ${h.was.text}</span>` : ''}
  </div>`).join('');
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=1080, height=1920" />
<title>${P.year} running recap</title>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
<style>
  :root { --ground: #262527; --ink: #f5f3ef; --accent: #ff5a1f; }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: 1080px; height: 1920px; overflow: hidden; background: var(--ground); }
  #root { position: relative; width: 100%; height: 100%; overflow: hidden; color: var(--ink); font-family: "Inter", sans-serif; font-weight: 700; font-size: 36px; letter-spacing: -0.01em; line-height: 1; }
  #sky { position: absolute; inset: 0; width: 1080px; height: 1920px; z-index: 1; }
  #roof { position: absolute; left: 0; right: 0; top: 0; height: 440px; z-index: 2; background: linear-gradient(to bottom, var(--ground) 0, var(--ground) 310px, rgba(38,37,39,0) 440px); }
  #floor { position: absolute; left: 0; right: 0; top: 1090px; bottom: 0; z-index: 2; background: linear-gradient(to bottom, rgba(38,37,39,0) 0, var(--ground) 190px); }
  #hushbox { z-index: 2; }
  #hush { position: absolute; left: 0; top: 960px; width: 1080px; height: 330px; opacity: 0; background: linear-gradient(rgba(38,37,39,0), var(--ground) 52%); }
  .clip.t { position: absolute; inset: 0; z-index: 3; }
  .t > * { position: absolute; white-space: nowrap; }
  .num { font-family: "Archivo Black", sans-serif; font-weight: 400; letter-spacing: -0.035em; }
  .tl { left: 88px; top: 270px; } .tr { right: 136px; top: 270px; }
  .halo { -webkit-text-stroke: 12px var(--ground); paint-order: stroke fill; }
  .or { color: var(--accent); }
  .hero { left: 80px; bottom: 444px; font-size: 208px; }
  .d { display: inline-block; text-align: center; }
  .kick { left: 86px; bottom: 688px; font-size: 76px; letter-spacing: -0.02em; }
  .pace { left: 86px; top: 1496px; font-size: 68px; letter-spacing: -0.02em; } .pace small { font-size: 42px; margin-left: 12px; }
  .side { right: 136px; top: 1520px; }
  .row { top: 1552px; } .r1 { left: 88px; } .r2 { left: 0; right: 48px; text-align: center; } .r3 { right: 136px; } /* text ends at x 944, clear of Instagram's buttons */
  #weeks { left: 88px; top: 1484px; width: 856px; height: 28px; display: flex; justify-content: space-between; }
  #weeks i { width: 11px; height: 28px; border-radius: 2px; background: var(--ink); opacity: 0.2; }
  .inrow { top: 1276px; font-size: 76px; line-height: 1.1; letter-spacing: -0.02em; }
  .best { left: 0; right: 0; height: 100px; } .best span { position: absolute; }
  .best .a { left: 86px; bottom: 0; font-size: ${A}px; color: var(--accent); } .best .b { right: 416px; bottom: ${B === 100 ? -4 : -2}px; font-size: ${B}px; } .best .c { right: 136px; bottom: 0; font-size: 42px; letter-spacing: -0.02em; }
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${C.end}" data-width="1080" data-height="1920">
  <canvas id="sky" class="clip" data-layout-allow-overflow width="1080" height="1920" data-start="0" data-duration="${C.end}" data-track-index="0"></canvas>
  <div id="roof" class="clip" ${clip(0, C.gather + .1)} data-track-index="16"></div>
  <div id="floor" class="clip" ${clip(0, C.end)} data-track-index="1"></div>
  <div id="hushbox" class="clip" ${clip(C.lastRun - .2, C.gather + .3)} data-track-index="17"><div id="hush"></div></div>
  <div id="year" class="clip t" ${clip(0, C.end)} data-track-index="2"><span class="tl halo">${P.year}</span></div>

  <div id="hud" class="clip t" ${clip(0, C.gather + .1)} data-track-index="3">
    <span id="month" class="tr halo">Jan</span>
    <span id="km" class="num hero">0</span>
    <span id="sofar" style="left:502px;top:1413px">Total distance</span>
    <span id="total" class="num kick or">Total distance</span>
    <span id="unit" class="num" style="left:${Math.round(82 + 208 * em(P.total))}px;top:1376px;font-size:76px">${P.unit}</span>
    <span id="runs" class="row r1">0 runs</span><span id="hours" class="row r2">0 hours</span><span id="climb" class="row r3">+0 ${P.up}</span>
  </div>
  <div id="bar" class="clip t" ${clip(0, C.gather + .1)} data-track-index="4"><div id="weeks"></div></div>
${S ? `
  <div id="streak" class="clip t" ${clip(sp.in, sp.out)} data-track-index="6">
    <span class="tr halo or">${S.text}</span><span id="wk" class="num hero or">${S.n}</span><span class="num inrow" style="left:${S.n > 9 ? 392 : 252}px"><span id="wkword">weeks</span><br />in a row</span><span class="row r1">at least one run every week</span>
  </div>` : ''}${best}

  <div id="finale" class="clip t" ${clip(C.gather + .4, C.end)} data-track-index="7">
    <span id="sumup" class="tr halo">${P.sum} ${P.unit} · ${P.n} run${P.n === 1 ? '' : 's'}</span>${H.map((h, i) => `
    <div id="row${i}" class="best num" style="top:${top0 + step * i}px"><span class="a">${h.label}</span><span class="b">${h.row}</span><span class="c">${h.small}</span></div>`).join('')}
  </div>
  <audio id="sound" class="clip" src="assets/sound.wav" ${clip(0, C.end)} data-media-start="0" data-volume="1" data-track-index="10"></audio>${music ? `
  <audio id="music" class="clip" src="assets/${music}" ${clip(0, C.end)} data-media-start="0" data-volume="0.55" data-track-index="9" data-fade-in="0.3" data-fade-out="1.5"></audio>` : ''}
</div>
<script src="assets/recap.js"></script>
<script src="assets/flight.js"></script>
<script>
(() => {
  const $ = (q) => document.querySelector(q), C = window.CUE, D = window.RECAP, cl = (x) => Math.max(0, Math.min(1, x));
  const weeks = $("#weeks"), ran = new Set(D.ran), ST = D.streak; for (let i = 0; i < D.weeks; i++) weeks.appendChild(document.createElement("i")); const ticks = [...weeks.children];
  const clock = (s) => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), p = (v) => String(v).padStart(2, "0"); return h ? h + ":" + p(m) + ":" + p(s % 60) : m + ":" + p(s % 60); };
  const digits = (el, s) => { if (el.dataset.v !== s) { el.dataset.v = s; el.innerHTML = [...s].map((c) => (/\\d/.test(c) ? '<span class="d" style="width:.69em">' + c + "</span>" : c)).join(""); } };
  const run = (c, t) => cl((t - c.in - 0.25) / (c.hit - c.in - 0.25)), ease = (x) => 1 - Math.pow(1 - x, 2.2), many = (n, w) => n + " " + w + (n === 1 ? "" : "s");
  const wkAt = ST ? Array.from({ length: ST.n }, (_, i) => C.streakIn + 0.15 + 2.1 * Math.pow(i / (ST.n - 1), 0.72)) : []; // one tick per week, speeding up
  function words(t) {
    const S = window.FLIGHT.stats(t), done = S.done;
    $("#km").textContent = done ? D.total : String(Math.floor(S.km)); $("#unit").style.visibility = done && t > C.lastRun + 0.2 ? "visible" : "hidden";
    $("#sofar").style.left = 92 + 137 * String(Math.floor(S.km)).length + "px";
    $("#runs").textContent = many(done ? D.n : S.runs, "run"); $("#hours").textContent = done ? D.hours + " hours" : many(Math.floor(S.h), "hour"); $("#climb").textContent = "+" + (done ? D.climb : Math.round(S.el).toLocaleString("en-US")) + " " + D.up; $("#month").textContent = S.m;
    const st = ST && t >= C.streakIn && t < C.streakOut, n = wkAt.filter((x) => x <= t).length;
    ticks.forEach((e, w) => { const s = ST && w >= ST.from && w < ST.from + ST.n, on = ran.has(w) && (st ? w < ST.from + (s ? n : 0) : w <= S.w); e.style.opacity = on ? 1 : 0.2; e.style.background = on && s ? "var(--accent)" : "var(--ink)"; });
    if (ST) { $("#wk").textContent = Math.max(1, n); $("#wkword").textContent = n > 1 ? "weeks" : "week"; }
    D.stops.forEach((h) => { const c = C.stops[h.id], k = ease(run(c, t)), el = $("#" + h.id + "n"); if (h.longest) { digits(el, k >= 1 ? h.text : (h.to * k).toFixed(h.dec)); if (!el.querySelector("small")) el.insertAdjacentHTML("beforeend", '<small style="font-size:76px;margin-left:16px">${P.unit}</small>'); } else digits(el, clock(h.was ? h.was - (h.was - h.to) * k : h.to * k)); });
  }
  const tl = gsap.timeline({ paused: true });
  const inn = (q, at, d = 0.18) => tl.fromTo(q, { opacity: 0, filter: "blur(10px)" }, { opacity: 1, filter: "blur(0px)", duration: d, ease: "power4.out", immediateRender: false }, at);
  const out = (q, at) => tl.to(q, { opacity: 0, filter: "blur(8px)", duration: 0.16, ease: "power2.in" }, at);
  const hud = ["#month", "#km", "#runs", "#hours", "#climb"], bar = "#weeks";
  gsap.set([...D.stops.flatMap((h) => ["#" + h.id + " .tr", "#" + h.id + " .kick", "#" + h.id + " .hero", "#" + h.id + " .pace"]), "#sumup", ".best", "#total"], { opacity: 0 }); gsap.set("#sofar", { opacity: 0 });
  tl.to("#roof", { opacity: 0, duration: 0.3, ease: "power1.inOut" }, C.gather - 0.35);
  D.stops.forEach((h) => {
    const c = C.stops[h.id], a = c.in + 0.2, id = "#" + h.id;
    inn(id + " .tr", a); inn(id + " .kick", a + 0.06, 0.22); inn(id + " .hero", a + 0.14, 0.2);
    tl.fromTo(id + " .hero", { scale: 1 }, { scale: h.text.length > 5 ? 1.02 : 1.07, transformOrigin: "0% 60%", duration: 0.05, ease: "power2.out", immediateRender: false }, c.hit); tl.to(id + " .hero", { scale: 1, duration: 0.45, ease: "power4.out" }, c.hit + 0.05);
    tl.fromTo(id + " .pace", { opacity: 0, x: -36 }, { opacity: 1, x: 0, duration: 0.3, ease: "power4.out", immediateRender: false }, c.hit + 0.18);
    if (h.was) { gsap.set(id + " .side", { opacity: 0 }); inn(id + " .side", c.in + 0.4); out(id + " .side", c.out - 0.08); }
    out([id + " .tr", id + " .kick", id + " .hero", id + " .pace"], c.out - 0.08);
  });
  // the running totals show in the flying stretches; the small caption explains them once something has interrupted the count
  const busy = [...D.stops.map((h) => ({ a: C.stops[h.id].in + 0.02, b: C.stops[h.id].out + 0.08, bar: true })), ...(ST ? [{ a: C.streakIn - 0.14, b: C.streakOut, st: true }] : [])].sort((p, q) => p.a - q.a);
  let on = true, from = 0.4; busy.forEach((p, i) => {
    if (on) { out(hud, p.a); out(bar, p.a); if (from !== null && (i || !ST) && p.a - from > 0.8) { inn("#sofar", from); out("#sofar", p.a); } }
    if (p.st) { const stk = ["#streak .tr", "#streak .hero", "#streak .inrow", "#streak .row"]; inn(stk, C.streakIn); inn(bar, C.streakIn); out(stk, C.streakOut - 0.18); }
    const nx = busy[i + 1] ? busy[i + 1].a : C.lastRun + 9; on = nx - p.b > 0.75; from = p.b; if (on) { inn(hud, p.b); if (!p.st) inn(bar, p.b); } else if (p.st) out(bar, p.b);
  });
  if (C.lastRun - 0.26 - from > 0.8) { inn("#sofar", from); out("#sofar", C.lastRun - 0.26); }
  inn("#unit", C.lastRun + 0.2); inn("#total", C.lastRun + 0.26, 0.22);
  tl.to("#hush", { opacity: 1, duration: 0.3, ease: "power1.inOut" }, C.lastRun - 0.05); tl.to("#hush", { opacity: 0, duration: 0.2, ease: "power1.inOut" }, C.gather);
  out([...hud, "#unit", "#total"], C.gather - 0.16); out(bar, C.gather - 0.16); inn("#sumup", C.gather + 0.8);
  D.rows.forEach((r) => tl.fromTo("#" + r.id, { opacity: 0, x: -44, filter: "blur(8px)" }, { opacity: 1, x: 0, filter: "blur(0px)", duration: 0.34, ease: "power4.out", immediateRender: false }, r.at));
  tl.set("#root", { "--end": 1 }, C.end - 0.01);
  const draw = (t) => { window.renderFlight(t); words(t); };
  window.addEventListener("hf-seek", (e) => draw(e.detail.time)); draw(0);
  window.__timelines = window.__timelines || {}; window.__timelines["main"] = tl;
})();
</script>
</body>
</html>
`;
  return { html, recap };
}
export function cover(P, ball) { // the thumbnail: the year, "Running Recap", every route at once
  const Q = [[120, 2000], [210, 1700], [560, 1780], [590, 1440]], B = t => [0, 1].map(k => (1 - t) ** 3 * Q[0][k] + 3 * (1 - t) ** 2 * t * Q[1][k] + 3 * (1 - t) * t * t * Q[2][k] + t ** 3 * Q[3][k]), L = [], R = [], M = []; for (let i = 0; i <= 60; i++) { const t = i / 60, p = B(t), q = B(Math.min(1, t + .01)), o = B(Math.max(0, t - .01)), d = [q[0] - o[0], q[1] - o[1]], l = Math.hypot(...d), n = [-d[1] / l, d[0] / l], h = (70 * (1 - t) ** 1.4 + 30) / 2; L.push([p[0] - n[0] * h, p[1] - n[1] * h]); R.push([p[0] + n[0] * h, p[1] + n[1] * h]); M.push([p[0] + n[0] * h * .35, p[1] + n[1] * h * .35]); }
  const s = a => a.map(p => p.map(v => v.toFixed(1)).join(',')).join(' '), a = B(1), b = B(.97), ang = Math.atan2(a[1] - b[1], a[0] - b[0]) * 180 / Math.PI + 90, rim = [[0, 1.05], [-.74, -.8], [0, -.42], [.74, -.8]].map(([x, y]) => [x * 98, -y * 98]);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Cover</title><script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script><style>*{margin:0;padding:0;box-sizing:border-box}html,body,#root{width:1080px;height:1920px;overflow:hidden;background:#262527;color:#f5f3ef}#root{position:relative}.clip{position:absolute;inset:0}.clip>*{position:absolute;white-space:nowrap}.n{font-family:"Archivo Black",sans-serif;line-height:1;letter-spacing:-.035em}</style></head><body><div id="root" data-composition-id="main" data-start="0" data-duration="1" data-width="1080" data-height="1920"><div id="a" class="clip" data-start="0" data-duration="1"><img src="assets/${ball}" alt="" style="left:0;top:662px;width:1080px"><svg width="1080" height="1920" viewBox="0 0 1080 1920"><polygon points="${s([...L, ...R.slice().reverse()])}" fill="#ff5a1f"/><polygon points="${s([...M, ...R.slice().reverse()])}" fill="#d94612" opacity=".55"/><polygon transform="translate(${a[0]} ${a[1] - 10}) rotate(${ang.toFixed(1)})" points="${s(rim)}" fill="#fff"/></svg><span class="n" style="left:66px;top:272px;font-size:262px">${P.year}</span><span class="n" style="left:72px;top:530px;font-size:106px;letter-spacing:-.03em;color:#ff5a1f">Running Recap</span></div></div><script>window.__timelines=window.__timelines||{};window.__timelines.main=gsap.timeline({paused:true}).to({},{duration:1});</script></body></html>`;
}
