// A flat-shaded globe drawn per pixel from a hand-plotted, simplified world map.
const LAND = [
  [[-168,66],[-156,71],[-125,70],[-95,72],[-82,68],[-94,60],[-88,56],[-80,52],[-78,61],[-70,61],[-64,58],[-56,52],[-66,45],[-70,42],[-75,36],[-81,31],[-80,26],[-84,30],[-90,30],[-97,26],[-97,20],[-90,20],[-87,20],[-88,15],[-83,10],[-79,8],[-84,9],[-92,14],[-105,20],[-110,24],[-115,31],[-121,35],[-124,43],[-125,49],[-135,58],[-150,60],[-160,56],[-166,61]],
  [[-55,81],[-28,82],[-20,74],[-38,66],[-45,60],[-52,66],[-58,75]],
  [[-78,8],[-72,12],[-60,9],[-50,1],[-35,-6],[-39,-16],[-48,-27],[-57,-37],[-65,-43],[-68,-53],[-74,-50],[-73,-37],[-70,-20],[-77,-12],[-81,-5],[-78,2]],
  [[-17,15],[-16,22],[-9,32],[0,36],[11,37],[20,32],[32,31],[37,20],[43,12],[51,12],[41,-3],[40,-15],[34,-25],[27,-34],[18,-34],[12,-17],[13,-6],[9,4],[-7,5]],
  [[-9,37],[-9,43],[-1,45],[-4,48],[3,51],[9,55],[6,60],[15,69],[28,71],[42,67],[60,69],[75,73],[105,77],[140,73],[170,70],[179,67],[178,64],[162,58],[156,52],[155,60],[140,56],[135,45],[128,40],[128,35],[122,40],[120,35],[122,30],[117,23],[108,21],[109,12],[104,9],[103,2],[99,8],[97,17],[90,22],[82,16],[78,8],[73,18],[67,25],[57,26],[50,30],[56,25],[59,22],[52,16],[43,13],[35,28],[36,36],[27,37],[23,37],[19,42],[13,45],[17,40],[8,44],[0,40],[-2,37]],
  [[-5,50],[1,52],[-3,58],[-6,56]], [[131,32],[140,36],[142,44],[137,37]], [[44,-24],[50,-16],[47,-25]], [[96,5],[106,-5],[102,-4]],
  [[109,1],[117,6],[116,-3],[110,-2]], [[131,-1],[141,-3],[150,-10],[138,-8]],
  [[114,-22],[122,-17],[131,-12],[136,-12],[140,-17],[142,-11],[147,-19],[153,-27],[150,-37],[140,-38],[130,-32],[116,-35]], [[167,-46],[174,-41],[178,-38],[172,-44]],
];
const PATCH = [ // [lon, lat, rx, ry, tone]
  [10,23,24,7,'sand'],[45,24,9,6,'sand'],[62,42,14,5,'sand'],[133,-25,12,7,'sand'],[-108,36,8,6,'sand'],[-60,-5,11,9,'dark'],[22,0,10,7,'dark'],[-105,56,22,6,'dark'],[90,60,45,6,'dark'],[108,28,9,6,'dark'],[-80,40,7,6,'dark'],[-45,73,9,6,'ice'],[100,74,18,2,'ice'],
];
FX.makeEarth = (tone = {}) => {
  const T = { sea: '#1f7bff', sea2: '#2aa5ff', land: '#3fe08f', dark: '#17b083', sand: '#ffd36b', ice: '#f2fbff', cloud: '#ffffff', ...tone };
  const w = 2048, h = 1024, mk = () => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; };
  const X = lon => (lon + 180) / 360 * w, Y = lat => (90 - lat) / 180 * h;
  const m = mk(), c = m.getContext('2d', { willReadFrequently: true });
  c.fillStyle = T.sea; c.fillRect(0, 0, w, h);
  const r = rng(21);
  for (let i = 0; i < 46; i++) FX.rr(c, r() * w - 60, r() * h, 70 + r() * 220, 12 + r() * 16, 14, T.sea2);
  const land = new Path2D();
  LAND.forEach(p => { p.forEach(([a, b], i) => land[i ? 'lineTo' : 'moveTo'](X(a), Y(b))); land.closePath(); });
  c.lineJoin = 'round'; c.lineWidth = 30; c.strokeStyle = rgba(T.sea2, .9); c.stroke(land);
  c.lineWidth = 11; c.strokeStyle = T.land; c.fillStyle = T.land; c.stroke(land); c.fill(land);
  c.save(); c.clip(land); PATCH.forEach(([a, b, rx, ry, k]) => { const s = 2048 / 360; for (let i = -1; i < 2; i++) FX.rr(c, X(a) - rx * s + i * rx * s * .35, Y(b) - ry * s * .4 + i * ry * s * .75, rx * s * 1.6, ry * s * .72, 30, T[k]); }); c.restore();
  c.fillStyle = T.ice; c.fillRect(0, Y(-73), w, h); for (let i = 0; i < 24; i++) FX.circle(c, i * w / 24, Y(-73), 34 + r() * 26, T.ice); c.fillRect(0, 0, w, Y(83));
  const cm = mk(), d = cm.getContext('2d', { willReadFrequently: true }); d.fillStyle = '#fff';
  for (let i = 0; i < 34; i++) { const x = r() * w, y = h * (.14 + r() * .68), L = 70 + r() * 150, rows = 1 + Math.floor(r() * 3); for (let j = 0; j < rows; j++) { const dx = (r() - .4) * L * .6, len = L * (.45 + r() * .55); for (const o of [-w, 0, w]) FX.rr(d, x + o + dx, y + j * 21, len, 22, 11, '#fff'); } }
  return { w, h, map: c.getImageData(0, 0, w, h).data, cloud: d.getImageData(0, 0, w, h).data, buf: {} };
};
// opts: lon (deg at centre), tilt (rad), light [x,y,z], heat 0..1 tints towards coral, clouds 0..1, ss supersample
FX.earth = (c, E, x, y, R, { lon = 0, tilt = .22, cloudLon = 0, light = [-.62, -.5, .6], heat = 0, clouds = 1, halo = FX.PAL.cyan, ss = 1.35 } = {}) => {
  if (!(R >= 2)) return; // nothing to draw while the globe scales in from zero
  [[1.42, .10], [1.27, .13], [1.13, .20]].forEach(([k, a]) => FX.circle(c, x, y, R * k, rgba(halo, a)));
  const n = Math.round(R * 2 * ss), key = n; let o = E.buf[key];
  if (!o) { const k = document.createElement('canvas'); k.width = k.height = n; o = E.buf[key] = { k, g: k.getContext('2d'), im: new ImageData(n, n) }; }
  const D = o.im.data, ct = Math.cos(tilt), st = Math.sin(tilt), ll = Math.hypot(...light), L = light.map(v => v / ll);
  const night = hex('#1a0f5c'), hot = hex(FX.PAL.coral), lon0 = lon * Math.PI / 180, cl0 = cloudLon * Math.PI / 180;
  for (let j = 0; j < n; j++) {
    const v = (j + .5) / n * 2 - 1;
    for (let i = 0; i < n; i++) {
      const u = (i + .5) / n * 2 - 1, q = u * u + v * v, p = (j * n + i) * 4;
      if (q >= 1) { D[p + 3] = 0; continue; }
      const z = Math.sqrt(1 - q), up = -v, Yy = up * ct + z * st, Zz = z * ct - up * st;
      const lat = Math.asin(clamp(Yy, -1, 1)), lo = Math.atan2(u, Zz) + lon0;
      const ty = Math.min(E.h - 1, ((.5 - lat / Math.PI) * E.h) | 0), wx = a => ((((a / FX.TAU + .5) % 1) + 1) % 1 * E.w) | 0;
      let m = (ty * E.w + wx(lo)) * 4, r = E.map[m], g = E.map[m + 1], b = E.map[m + 2];
      if (clouds > 0) { const a = E.cloud[(ty * E.w + wx(lo + cl0)) * 4 + 3] / 255 * clouds * .92; r += (255 - r) * a; g += (255 - g) * a; b += (255 - b) * a; }
      const d = u * L[0] + v * L[1] + z * L[2];
      let s = 0; for (const e of [-.08, .2, .5]) s += clamp((d - e) / .02 + .5) / 3; // three flat light steps
      const dk = lerp(.78, 0, s); r += (night[0] - r) * dk; g += (night[1] - g) * dk; b += (night[2] - b) * dk;
      if (heat) { const hh = heat * .55; r += (hot[0] - r) * hh; g += (hot[1] - g) * hh; b += (hot[2] - b) * hh; }
      const rim = clamp((q - .86) / .14) * clamp(d + .35) * .55; r += (150 - r) * rim * .6; g += (240 - g) * rim; b += (255 - b) * rim;
      D[p] = r; D[p + 1] = g; D[p + 2] = b; D[p + 3] = 255 * clamp((1 - Math.sqrt(q)) * n / 2);
    }
  }
  o.g.putImageData(o.im, 0, 0); c.imageSmoothingQuality = 'high'; c.drawImage(o.k, x - R, y - R, R * 2, R * 2);
};
