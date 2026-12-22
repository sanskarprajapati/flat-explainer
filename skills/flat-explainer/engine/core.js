// Core helpers: easing, colour, shapes, glow, stars, type, transitions. Everything is a pure function of time.
const FX = {};
FX.W = 1920; FX.H = 1080; FX.TAU = Math.PI * 2;
FX.PAL = {
  ink: '#140a35', deep: '#0c0628', indigo: '#23156b', violet: '#4a2bc2', orchid: '#8a4bff',
  cyan: '#3fe3ff', mint: '#4ff0b0', coral: '#ff5c74', amber: '#ffb73a', pink: '#ff74d4', cream: '#fff2dc', white: '#ffffff',
};
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const ease = {
  out: k => 1 - Math.pow(1 - clamp(k), 3), out5: k => 1 - Math.pow(1 - clamp(k), 5), in: k => Math.pow(clamp(k), 3),
  io: k => { k = clamp(k); return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; },
  back: k => { k = clamp(k); if (!k) return 0; const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); },
};
const rng = seed => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, k) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], clamp(k))).toString(16).padStart(2, '0')).join(''); };
const rgba = (h, a) => { const c = hex(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };

FX.at = (c, x, y, rot, sx, sy, fn) => { c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(sx, sy === undefined ? sx : sy); fn(c); c.restore(); };
FX.circle = (c, x, y, r, fill) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, FX.TAU); c.fillStyle = fill; c.fill(); };
FX.oval = (c, x, y, rx, ry, fill, rot = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, FX.TAU); c.fillStyle = fill; c.fill(); };
FX.rr = (c, x, y, w, h, r, fill) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); };
FX.poly = (c, pts, fill) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fillStyle = fill; c.fill(); };
FX.line = (c, pts, w, col) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = col; c.stroke(); };
FX.vgrad = (c, y0, y1, stops) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach(([k, col]) => g.addColorStop(k, col)); return g; };
FX.hgrad = (c, x0, x1, stops) => { const g = c.createLinearGradient(x0, 0, x1, 0); stops.forEach(([k, col]) => g.addColorStop(k, col)); return g; };
FX.bg = (c, stops) => { c.fillStyle = FX.vgrad(c, 0, FX.H, stops); c.fillRect(-200, -200, FX.W + 400, FX.H + 400); };
FX.glow = (c, x, y, r, col, a = .6) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(.35, rgba(col, a * .45)); g.addColorStop(1, rgba(col, 0));
  c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore();
};
// A soft smooth path through points (closed or open to a floor)
FX.smooth = (c, pts) => { c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) { const m = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]; c.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); } const l = pts[pts.length - 1]; c.lineTo(l[0], l[1]); };
FX.sparkle = (c, x, y, r, col, a = 1) => { c.save(); c.globalAlpha *= a; c.beginPath(); for (let i = 0; i < 8; i++) { const R = i % 2 ? r * .2 : r, th = i * Math.PI / 4 - Math.PI / 2; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(th) * R, y + Math.sin(th) * R); } c.closePath(); c.fillStyle = col; c.fill(); c.restore(); };

const STAR = (() => { const r = rng(7); return Array.from({ length: 330 }, () => ({ x: r(), y: r(), z: r(), k: r(), p: r() * 6.28 })); })();
FX.stars = (c, t, { dx = 0, dy = 0, a = 1, maxY = 1 } = {}) => {
  const cols = [FX.PAL.cyan, FX.PAL.pink, FX.PAL.white, '#8f7bff'];
  for (const s of STAR) {
    if (s.y > maxY) continue;
    const d = lerp(.15, 1, s.z), W = FX.W + 80;
    const x = ((s.x * W + dx * d) % W + W) % W - 40, y = s.y * FX.H + dy * d;
    const tw = .55 + .45 * Math.sin(t * (1 + s.k * 2) + s.p), col = cols[Math.floor(s.k * 4)];
    c.globalAlpha = a * tw * lerp(.35, 1, s.z);
    if (s.k > .93) { FX.sparkle(c, x, y, 12 + 10 * s.z, col); } else FX.circle(c, x, y, lerp(1.1, 3.4, s.z * s.z), col);
  }
  c.globalAlpha = 1;
};
FX.nebula = (c, t, list) => list.forEach(([x, y, r, col, a], i) => FX.glow(c, x + Math.sin(t * .15 + i * 2) * 40, y + Math.cos(t * .12 + i) * 30, r, col, a));

FX.text = (c, s, x, y, size, col, { align = 'center', a = 1, track = 0, shadow = true } = {}) => {
  c.save(); c.globalAlpha *= a; c.font = `700 ${size}px Outfit`; c.textAlign = align; c.textBaseline = 'middle'; c.letterSpacing = track + 'px';
  if (shadow) { c.fillStyle = rgba(FX.PAL.ink, .45); c.fillText(s, x, y + size * .07); }
  c.fillStyle = col; c.fillText(s, x, y); c.restore();
};
// Label pill that pops in at t0 and stays
FX.pill = (c, t, t0, s, x, y, size, col, dark = FX.PAL.ink) => {
  const k = ease.back(prog(t, t0, t0 + .35)); if (k <= 0) return;
  FX.at(c, x, y, 0, k, k, () => { c.font = `700 ${size}px Outfit`; c.letterSpacing = '2px'; const w = c.measureText(s).width + size * 1.5; FX.rr(c, -w / 2, -size * .85, w, size * 1.7, size * .85, col); c.letterSpacing = '0px'; FX.text(c, s, 1, size * .04, size, dark, { track: 2, shadow: false }); });
};
FX.shake = (t, t0, amp, dur = .6) => { const k = 1 - prog(t, t0, t0 + dur); return t < t0 ? [0, 0] : [Math.sin(t * 71) * amp * k * k, Math.cos(t * 83) * amp * k * k]; };
FX.ring = (c, x, y, t, t0, r1, col, w = 26, dur = .9) => { const k = prog(t, t0, t0 + dur); if (k <= 0 || k >= 1) return; c.beginPath(); c.arc(x, y, r1 * ease.out(k), 0, FX.TAU); c.lineWidth = w * (1 - k) + .5; c.strokeStyle = rgba(col, 1 - k); c.stroke(); };
FX.vignette = c => { const g = c.createRadialGradient(960, 520, 520, 960, 540, 1180); g.addColorStop(0, 'rgba(6,2,28,0)'); g.addColorStop(1, 'rgba(6,2,28,.55)'); c.fillStyle = g; c.fillRect(0, 0, FX.W, FX.H); };
// Aurora curtain: stacked translucent sheets, no seams at any zoom
FX.aurora = (c, t, y0, col, { h = 210, a = .035, seed = 0, n = 11 } = {}) => {
  const base = x => y0 + Math.sin(x * .004 + t * .5 + seed) * 70, up = x => h * (.75 + .3 * Math.sin(x * .013 + t * .9 + seed * 2));
  for (let k = 0; k < n; k++) { c.beginPath(); for (let x = -80; x <= FX.W + 80; x += 20) c[x === -80 ? 'moveTo' : 'lineTo'](x, base(x)); for (let x = FX.W + 80; x >= -80; x -= 20) c.lineTo(x, base(x) - up(x) * (1 - k / n)); c.closePath(); c.fillStyle = rgba(col, a); c.fill(); }
};
// Slanted colour bands that hide the cut at time tc (covers fully at tc)
FX.wipe = (c, t, tc, cols, half = .3) => {
  if (t < tc - half || t > tc + half) return;
  const skew = 260, span = FX.W + skew * 2;
  cols.forEach((col, i) => {
    const d = i * .045, inn = ease.io(prog(t, tc - half + d, tc - .02)), out = ease.io(prog(t, tc + .02, tc + half - (cols.length - 1 - i) * .045));
    const x0 = -skew + span * out, x1 = -skew + span * inn; if (x1 <= x0) return;
    FX.poly(c, [[x0 + skew, -10], [x1 + skew, -10], [x1 - 0, FX.H + 10], [x0 - 0, FX.H + 10]].map(([x, y]) => [x - (y > 0 ? skew : 0), y]), col);
  });
};
