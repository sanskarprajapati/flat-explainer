// Motion and layout kit: keyframes, measured easings, labels, circle wipes, split panels, turning heads, planets.
// Timings are measured from 60 fps footage of big flat-vector science films, then rounded.
const table = pts => k => { k = clamp(k); let i = 1; while (i < pts.length - 1 && k > pts[i][0]) i++; const [a, va] = pts[i - 1], [b, vb] = pts[i], q = (k - a) / (b - a), s = q * q * (3 - 2 * q); return va + (vb - va) * lerp(q, s, .5); };
ease.sine = k => .5 - .5 * Math.cos(Math.PI * clamp(k));
ease.quint = k => { k = clamp(k); return k < .5 ? 16 * k ** 5 : 1 - Math.pow(-2 * k + 2, 5) / 2; };
// pop: soft start, 10% overshoot at half time, settles. Run it over .75 s for props, .55 s for labels.
ease.pop = table([[0, 0], [.09, .04], [.18, .16], [.27, .36], [.36, .66], [.45, .97], [.54, 1.1], [.63, 1.1], [.72, 1.07], [.82, 1.03], [1, 1]]);
// pull: the reverse, a small swell before it shrinks away. Run it over .4 s.
ease.pull = table([[0, 1], [.25, 1.12], [.45, 1.1], [.7, .5], [.88, .1], [1, 0]]);
// keys(t, [[time, value, easeName?], ...]) - value may be a number or an array of numbers
const keys = (t, ks) => {
  if (t <= ks[0][0]) return ks[0][1]; const n = ks.length; if (t >= ks[n - 1][0]) return ks[n - 1][1];
  let i = 1; while (t > ks[i][0]) i++; const [a, va] = ks[i - 1], [b, vb, e = 'sine'] = ks[i], k = ease[e] ? ease[e]((t - a) / (b - a)) : (t - a) / (b - a);
  return Array.isArray(va) ? va.map((v, j) => lerp(v, vb[j], k)) : lerp(va, vb, k);
};
ease.lin = k => clamp(k);
// life(t, in, out): 0..1 presence of a popped object, with overshoot in and a swell before it leaves
const life = (t, a, b = 1e9, dIn = .75, dOut = .4) => t < a ? 0 : t < b ? ease.pop((t - a) / dIn) : ease.pull((t - b) / dOut);

// ---- Type. Outfit is stretched 8% wide by default so it reads like a wide geometric sans.
FX.type = (c, s, x, y, size, col, { align = 'center', w = 1.09, weight = 580, a = 1, track = 0 } = {}) => {
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(w, 1); c.font = `${weight} ${size}px Outfit`; c.textAlign = align; c.textBaseline = 'alphabetic'; c.letterSpacing = track + 'px';
  c.fillStyle = col; c.fillText(s, 0, size * .35); c.restore();
};
FX.typeW = (c, s, size, w = 1.09, weight = 580) => { c.save(); c.font = `${weight} ${size}px Outfit`; c.letterSpacing = '0px'; const m = c.measureText(s).width * w; c.restore(); return m; };
// Label. shape: 'box' (square corners, names a thing), 'pill' (a value), 'hex' (pointed ends, a name in nature scenes), 'tab' (slides in from the left edge, x = 0).
// It opens width-first from its centre, then the words rise from below inside the box. Leaves the same way backwards.
FX.label = (c, t, t0, str, x, y, { col = '#4fe07f', ink = '#ffffff', size = 42, shape = 'box', t1 = 1e9, dur = .5, padX = .62, h = 1.72, roll = null } = {}) => {
  const k = t < t1 ? prog(t, t0, t0 + dur) : 1 - prog(t, t1, t1 + dur * .8); if (k <= 0) return;
  const W = FX.typeW(c, str, size) + size * padX * 2, H = size * h, open = 1 - Math.pow(1 - k, 2.4), rise = 1 - ease.out(prog(k, .22, .9));
  if (shape === 'tab') { const w = W * ease.sine(k); c.save(); c.beginPath(); c.rect(0, y - H / 2, w, H); c.clip(); c.fillStyle = col; c.fillRect(0, y - H / 2, w, H); FX.type(c, str, size * .85, y, size, ink, { align: 'left' }); c.restore(); return W; }
  const w = Math.max(2, W * open); c.save(); c.beginPath();
  if (shape === 'hex') { const e = Math.min(H * .5, w / 2); [[-w / 2, 0], [-w / 2 + e, -H / 2], [w / 2 - e, -H / 2], [w / 2, 0], [w / 2 - e, H / 2], [-w / 2 + e, H / 2]].forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](x + a, y + b)); c.closePath(); } else c.roundRect(x - w / 2, y - H / 2, w, H, shape === 'pill' ? Math.min(H, w) / 2 : 0);
  c.fillStyle = col; c.fill(); c.clip(); if (roll) roll(c, x, y + rise * H * .95); else FX.type(c, str, x, y + rise * H * .95, size, ink); c.restore(); return W;
};
// Rolling counter drawn digit by digit (each column scrolls). v is a float; digits = fixed number of places.
FX.odometer = (c, v, x, y, size, col, { digits = 6, w = 1.08, unit = '' } = {}) => {
  const dw = size * .66 * w, cw = size * .3; let X = x; const cells = [];
  for (let i = digits - 1; i >= 0; i--) { const p = v / 10 ** i, d = Math.floor(p) % 10, f = p % 1, roll = i ? clamp((f - (1 - 1 / 10 ** Math.min(i, 2) * 1.0)) * 10 ** Math.min(i, 2)) : f; const on = !i || v >= 10 ** i - 1; cells.push([d, roll, on, v >= 10 ** i]); if (i && i % 3 === 0) cells.push(null); }
  const total = cells.reduce((s, q) => s + (q ? dw : cw), 0) + (unit ? FX.typeW(c, unit, size, w) + size * .3 : 0); const gone = Array.from({ length: digits - 1 }, (_, i) => (dw + ((i + 1) % 3 ? 0 : cw)) * (1 - prog(v, .9 * 10 ** (i + 1), 10 ** (i + 1)))).reduce((s, q) => s + q, 0); X = x - total / 2 - gone / 2; // stay centred while leading places are empty
  c.save(); c.beginPath(); c.rect(X - 4, y - size * .62, total + gone + 8, size * 1.24); c.clip();
  let shown = false; cells.forEach(q => { if (!q) { if (shown) FX.type(c, ',', X + cw / 2, y, size, col); X += cw; return; } shown = shown || q[3]; if (q[3]) FX.type(c, q[0], X + dw / 2, y - q[1] * size * 1.2, size, col); if (q[2]) FX.type(c, (q[0] + 1) % 10, X + dw / 2, y + (1 - q[1]) * size * 1.2, size, col); X += dw; });
  c.restore(); if (unit) FX.type(c, unit, X + size * .3, y, size, col, { align: 'left' });
};

// ---- Transitions
// Circle wipe: next(c) is drawn inside a growing disc with a white rim. Use it when the thought continues.
FX.iris = (c, t, t0, x, y, next, { dur = .62, ring = 24, col = '#ffffff', R = 1160 } = {}) => {
  const k = prog(t, t0, t0 + dur); if (k <= 0) return; if (k >= 1) { next(c); return; }
  const r = R * ease.sine(k); c.save(); c.beginPath(); c.arc(x, y, r, 0, FX.TAU); c.clip(); next(c); c.restore();
  c.beginPath(); c.arc(x, y, r, 0, FX.TAU); c.lineWidth = Math.min(ring, r * .6); c.strokeStyle = col; c.stroke();
};
// Split panel: next(c) slides in from the right behind a white broken line. at = resting x of the line (top), lean = px it leans.
FX.split = (c, t, t0, next, { at = 900, lean = -230, dur = .62, ring = 18, col = '#ffffff', notch = 82, notchY = .32 } = {}) => {
  const k = ease.sine(prog(t, t0, t0 + dur)); if (k <= 0) return; const off = (FX.W + 300 - at) * (1 - k), X = y => at + off + lean * (y / FX.H), ny = FX.H * notchY;
  const edge = [[X(-20), -20], [X(ny - 84), ny - 84], [X(ny) - notch, ny], [X(ny) + 4, ny], [X(FX.H + 20), FX.H + 20]];
  c.save(); c.beginPath(); edge.forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](a, b)); c.lineTo(FX.W + 40, FX.H + 20); c.lineTo(FX.W + 40, -20); c.closePath(); c.clip(); c.translate(off, 0); next(c); c.restore();
  c.beginPath(); edge.forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](a, b)); c.lineWidth = ring; c.lineJoin = 'miter'; c.strokeStyle = col; c.stroke();
};

// ---- Depth and light
// Two flat tones with a hard curved edge: shade everything outside a circle that sits off to the lit side.
// dark: true turns it round: the shade itself is a disc set off away from the light, which leaves a thin lit crescent.
FX.shadeBall = (c, x, y, r, col, { dx = -.38, dy = -.12, k = 1.02, dark = false } = {}) => { c.save(); c.beginPath(); c.arc(x, y, r + 1, 0, FX.TAU); c.clip(); if (dark) { FX.circle(c, x - dx * r, y - dy * r, r * k, col); c.restore(); return; } c.beginPath(); c.rect(x - r * 2, y - r * 2, r * 4, r * 4); c.arc(x + dx * r, y + dy * r, r * k, 0, FX.TAU, true); c.fillStyle = col; c.fill('evenodd'); c.restore(); };
// Fade any drawing by a mask gradient: draws fn to a scratch layer, then keeps it where the gradient is opaque.
const LAYERS = {};
FX.layer = (name, fn) => { const k = LAYERS[name] || (LAYERS[name] = Object.assign(document.createElement('canvas'), { width: FX.W, height: FX.H })), g = k.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, FX.W, FX.H); fn(g); return k; };
// Tapered light trail from (x0,y0) to (x1,y1), wide at the start, gone at the end.
FX.beam = (c, x0, y0, x1, y1, w0, col, a = .7, w1 = 0) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); const n = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, u = [Math.cos(n), Math.sin(n)]; FX.poly(c, [[x0 + u[0] * w0 / 2, y0 + u[1] * w0 / 2], [x1 + u[0] * w1 / 2, y1 + u[1] * w1 / 2], [x1 - u[0] * w1 / 2, y1 - u[1] * w1 / 2], [x0 - u[0] * w0 / 2, y0 - u[1] * w0 / 2]], g); };
FX.flare = (c, x, y, s, col, core = '#ffffff') => { FX.glow(c, x, y, 130 * s, col, .4); FX.circle(c, x, y, 41 * s, rgba(col, .16)); c.beginPath(); c.arc(x, y, 38 * s, 0, FX.TAU); c.lineWidth = 5 * s; c.strokeStyle = rgba(col, .45); c.stroke(); FX.circle(c, x, y, 24 * s, rgba(col, .5)); for (const [L, a] of [[200, Math.PI / 2], [118, 0]]) for (const d of [0, Math.PI]) FX.beam(c, x, y, x + Math.cos(a + d) * L * s, y + Math.sin(a + d) * L * s, 9 * s, col, .8, 5 * s); FX.circle(c, x, y, 11 * s, core); };

// ---- Turning heads: a head is a ball, its features are stickers on it.
// const B = FX.ball(x, y, R, {yaw, pitch, roll, squash}); B.put(c, az, el, fn, lift, min) draws fn in a frame that lies flat on the ball.
// lift > 1 floats the feature off the surface (glasses); min keeps it at least that wide when it turns edge-on.
// az/el in radians (0,0 = face centre, +az = to the character's screen right). Returns depth z: draw z<0 stickers before the head disc.
FX.ball = (x, y, R, { yaw = 0, pitch = 0, roll = 0, squash = 0 } = {}) => {
  const cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll), sx = 1 + squash, sy = 1 - squash;
  const rot = ([a, b, d]) => { const b2 = b * cp + d * sp, d2 = d * cp - b * sp, X = a * sx, Y = -b2 * sy; return [X * cr - Y * sr, X * sr + Y * cr, d2]; };
  const at = (az, el, lift = 1) => { const A = az + yaw, ce = Math.cos(el), p = rot([ce * Math.sin(A), Math.sin(el), ce * Math.cos(A)]); return [x + p[0] * R * lift, y + p[1] * R * lift, p[2]]; };
  const put = (c, az, el, fn, lift = 1, min = 0) => { const A = az + yaw, ce = Math.cos(el), se = Math.sin(el), p = at(az, el, lift), e0 = rot([Math.cos(A), 0, -Math.sin(A)]), m0 = Math.hypot(e0[0], e0[1]), e = m0 < min ? [e0[0] * min / (m0 || 1), e0[1] * min / (m0 || 1)] : e0, n = rot([-se * Math.sin(A), ce, -se * Math.cos(A)]); c.save(); c.transform(e[0], e[1], -n[0], -n[1], p[0], p[1]); fn(c, p[2]); c.restore(); return p[2]; };
  const disc = (c, col) => { c.save(); c.translate(x, y); c.rotate(roll); c.beginPath(); c.ellipse(0, 0, R * sx, R * sy, 0, 0, FX.TAU); c.fillStyle = col; c.fill(); c.restore(); };
  return { x, y, R, at, put, disc };
};
// Blob path: smooth closed curve through points (Catmull-Rom), for hills, clouds, bodies, continents.
FX.blob = (c, pts, fill, tension = .5) => { const n = pts.length; c.beginPath(); c.moveTo(...pts[0]); for (let i = 0; i < n; i++) { const p0 = pts[(i + n - 1) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n], k = tension / 3 * 1; c.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k, p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k, p2[0], p2[1]); } c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } };
// Merged pill rows ("sausage" shapes) used for land, clouds and gas bands: rows = [[dx, dy, len, thick], ...] drawn as one path with soft joints.
FX.pills = (c, rows, col) => { c.beginPath(); rows.forEach(([x, y, l, h]) => { c.roundRect(x - l / 2, y - h / 2, l, h, h / 2); }); c.fillStyle = col; c.fill(); rows.slice(1).forEach(([x, y, l, h], i) => { const [px, py, pl, ph] = rows[i], a = Math.max(x - l / 2, px - pl / 2) + h * .35, b = Math.min(x + l / 2, px + pl / 2) - h * .35; if (b > a && Math.abs(y - py) > (h + ph) / 2 - 1) { c.fillRect(a, Math.min(y, py), b - a, Math.abs(y - py)); } }); };
// A flat planet: pill patches slide across a clipped disc as it turns. patches = [[u, v, col, rows], ...], u in 0..1 round the globe, rows in units of R.
FX.planet = (c, x, y, R, { base, patches, turn = 0, tilt = 0, shade = 'rgba(20,10,60,.45)', lit } = {}) => {
  c.save(); c.translate(x, y); c.beginPath(); c.arc(0, 0, R, 0, FX.TAU); c.clip(); c.fillStyle = base; c.fillRect(-R, -R, R * 2, R * 2); c.save(); c.rotate(tilt);
  for (const [u, v, col, rows] of patches) { let q = ((u - turn) % 1 + 1) % 1; if (q > .75) q -= 1; if (q > .62 || q < -.12) continue; const a = (q - .25) * FX.TAU, cx = Math.sin(clamp(a, -1.9, 1.9)) * R, sq = Math.max(.12, Math.cos(a)); if (Math.cos(a) < -.25) continue; c.save(); c.translate(cx * Math.sqrt(Math.max(.1, 1 - v * v * .7)), v * R); c.scale(R * sq, R); FX.pills(c, rows, col); c.restore(); }
  c.restore(); c.restore(); FX.shadeBall(c, x, y, R, shade, lit);
};
// Impact ticks around a point: short white dashes that fly out and shrink.
FX.ticks = (c, x, y, t, t0, { n = 3, r0 = 60, r1 = 110, a0 = -.6, a1 = .6, col = '#ffffff', w = 8, dur = .5 } = {}) => { const k = prog(t, t0, t0 + dur); if (k <= 0 || k >= 1) return; for (let i = 0; i < n; i++) { const a = lerp(a0, a1, n > 1 ? i / (n - 1) : .5), A = lerp(r0, r1, ease.out(k)), B = lerp(r0, r1, ease.out(clamp(k * 1.6 + .1))); FX.line(c, [[x + Math.cos(a) * A, y + Math.sin(a) * A], [x + Math.cos(a) * B, y + Math.sin(a) * B]], w * (1 - k * .6), col); } };
