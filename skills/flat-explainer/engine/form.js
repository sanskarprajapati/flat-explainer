// Form, light and scene changes. FX.form is the main shading tool: any Path2D becomes base + shade + rim, all flat.
// light = direction the light comes FROM (screen space). s = width of the shade area in px, r = width of the lit rim in px.
FX.form = (c, path, col, { shade = mix(col, '#1a0b45', .34), rim = null, light = [-.6, -.8], s = 18, r = 7, inside = null } = {}) => {
  const n = Math.hypot(...light), L = light.map(v => v / n), moved = d => { const p = new Path2D(); p.addPath(path, new DOMMatrix([1, 0, 0, 1, L[0] * d, L[1] * d])); return p; }, flood = q => { c.fillStyle = q; c.fillRect(-4000, -4000, 8000, 8000); };
  // painted from the outside in: rim, then shade inside the shape moved away from the light, then base inside the shape moved towards it
  const lit = rim && r; c.save(); c.fillStyle = lit ? rim : s ? shade : col; c.fill(path); c.clip(path); if (lit) { c.clip(moved(-r)); flood(s ? shade : col); } if (s) { c.clip(moved(s)); flood(col); } if (inside) inside(c); c.restore();
};
// Path makers for FX.form
const PATH = {
  oval: (x, y, rx, ry, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, FX.TAU); return p; },
  rr: (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; },
  poly: pts => { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(...q) : p.moveTo(...q)); p.closePath(); return p; },
  blob: (pts, k = .167) => { const n = pts.length, p = new Path2D(); p.moveTo(...pts[0]); for (let i = 0; i < n; i++) { const a = pts[(i + n - 1) % n], b = pts[i], d = pts[(i + 1) % n], e = pts[(i + 2) % n]; p.bezierCurveTo(b[0] + (d[0] - a[0]) * k, b[1] + (d[1] - a[1]) * k, d[0] - (e[0] - b[0]) * k, d[1] - (e[1] - b[1]) * k, d[0], d[1]); } p.closePath(); return p; },
  // rows of round-ended bars merged into one shape: clouds, dust, foam, land. rows = [[x, y, length, height], ...]
  bars: rows => { const p = new Path2D(); rows.forEach(([x, y, l, h]) => p.roundRect(x - l / 2, y - h / 2, l, h, h / 2)); return p; },
  land: (f, y1 = 1300, step = 40) => { const p = new Path2D(); p.moveTo(-160, y1); for (let x = -160; x <= FX.W + 160; x += step) p.lineTo(x, f(x)); p.lineTo(FX.W + 160, y1); p.closePath(); return p; },
};
// A flat cloud: stacked bars, one shade step. seed picks the shape.
FX.puff = (c, x, y, w, col, { seed = 1, shade, rows = 4, a = 1, rim = null } = {}) => { const r = rng(seed), h = w * .19, L = Array.from({ length: rows }, (_, i) => { const k = Math.sin((i + .8) / (rows + .4) * Math.PI) * .5 + .5; return [(r() - .5) * w * .34, (i - (rows - 1) / 2) * h * .82, w * k * (.62 + r() * .3), h]; }); c.save(); c.globalAlpha *= a; c.translate(x, y); FX.form(c, PATH.bars(L), col, { shade: shade || mix(col, '#5a3fc0', .22), light: [-.35, -1], s: h * .42, r: 5, rim }); c.restore(); };
// Tinted pin with a picture inside. (x, tip) is the point it marks.
FX.pin = (c, x, tip, s, fn, { col = '#ffffff', inside = '#160a3c', w = 10 } = {}) => { if (s <= .02) return; FX.at(c, x, tip, 0, s, s, () => { const p = new Path2D('M0 0 C-14 0 -20 -8 -26 -18 L-72 -100 C-108 -170 -66 -234 0 -234 C66 -234 108 -170 72 -100 L26 -18 C20 -8 14 0 0 0 Z'); c.fillStyle = inside; c.fill(p); c.save(); c.beginPath(); c.arc(0, -152, 74, 0, FX.TAU); c.clip(); fn(c); c.restore(); c.lineWidth = w; c.strokeStyle = col; c.stroke(p); }); };
// Two faded copies behind a small fast object. pose(q) draws it at time q.
FX.ghosts = (t, pose, { n = 2, gap = .05, a = .3 } = {}) => { for (let i = n; i > 0; i--) pose(t - i * gap, a / i); pose(t, 1); };
// White zigzag shake marks beside something that rattles
FX.rattle = (c, x, y, s, t, col = '#ffffff') => { const k = Math.floor(t * 12) % 2 ? 1 : -1; FX.line(c, [0, 1, 2, 3, 4].map(i => [x + i * 15 * s, y + (i % 2 ? 9 : -9) * s * k]), 7 * s, col); };

// ---- Scene changes. next(c) draws the new scene.
// Line wipe: a white line sweeps over and leaves the new picture behind it. dir: 'right' 'left' 'down' 'up'. Best for the same drawing in a new palette.
FX.lineWipe = (c, t, t0, next, { dur = .5, dir = 'down', ring = 12, col = '#ffffff' } = {}) => {
  const k = ease.quint(prog(t, t0, t0 + dur)); if (k <= 0) return; if (k >= 1) { next(c); return; } const V = dir === 'down' || dir === 'up', S = V ? FX.H : FX.W, p = lerp(-ring, S + ring, dir === 'down' || dir === 'right' ? k : 1 - k), keep = dir === 'down' || dir === 'right';
  c.save(); c.beginPath(); const a = keep ? -40 : p, b = keep ? p : S + 40; V ? c.rect(-40, a, FX.W + 80, b - a) : c.rect(a, -40, b - a, FX.H + 80); c.clip(); next(c); c.restore(); c.fillStyle = col; V ? c.fillRect(-40, p - ring / 2, FX.W + 80, ring) : c.fillRect(p - ring / 2, -40, ring, FX.H + 80);
};
// Blink: the frame closes and opens like an eye. Call it after drawing: before tc the old scene, after tc the new one.
FX.blink = (c, t, tc, { half = .2, col = '#05010f' } = {}) => { const k = 1 - prog(Math.abs(t - tc), 0, half); if (k <= 0) return; const h = (FX.H * .5 + 420) * (1 - ease.sine(k)); c.beginPath(); c.rect(-40, -40, FX.W + 80, FX.H + 80); c.ellipse(960, 540, 1500 - 420 * k, Math.max(.1, h), 0, 0, FX.TAU, true); c.fillStyle = col; c.fill('evenodd'); };
// Shrink: the old scene closes into a circle at (x,y) and lands with radius r1, so it can become a picture inside the next scene. Draw the next scene first.
FX.shrink = (c, t, t0, x, y, r1, old, { dur = .7, ring = 14, col = '#ffffff', from = [960, 540], zoom = 1 } = {}) => {
  const k = ease.io(prog(t, t0, t0 + dur)); if (k >= 1) return false; const R = Math.exp(lerp(Math.log(1180), Math.log(r1), k)), X = lerp(from[0], x, k), Y = lerp(from[1], y, k), z = lerp(1, zoom, k);
  c.save(); c.beginPath(); c.arc(X, Y, R, 0, FX.TAU); c.clip(); c.translate(X, Y); c.scale(z, z); c.translate(-from[0], -from[1]); old(c); c.restore(); if (k > 0) { c.beginPath(); c.arc(X, Y, R, 0, FX.TAU); c.lineWidth = Math.min(ring, 2 + R * .2); c.strokeStyle = col; c.stroke(); } return true;
};
// Time of a spoken word: W('feel', 'ocean') or W('feel', 'the', 2) for the second one. Needs words in timeline.json (voice.py writes them).
const W = (id, word, nth = 1) => { const l = L(id), k = word.toLowerCase().replace(/[^a-z0-9']/g, ''), hit = (l.words || []).filter(w => w[0].toLowerCase().replace(/[^a-z0-9']/g, '') === k)[nth - 1]; if (!hit) throw new Error(`word "${word}" (${nth}) not in line "${id}"`); return hit[1]; };
