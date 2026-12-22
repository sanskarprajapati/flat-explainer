// Render a film folder (film.json, timeline.json, scenes.js) to stills or MP4.
// node render.mjs <film_dir> --still 1.5,4,9            -> stills/*.jpg + stills/sheet.jpg
// node render.mjs <film_dir> --out film.mp4 [--workers 5] [--from 0 --to 5]
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const [film, ...rest] = process.argv.slice(2);
if (!film) { console.error('film folder missing'); process.exit(1); }
const opt = Object.fromEntries(rest.map((a, i) => a.startsWith('--') ? [a.slice(2), rest[i + 1]] : null).filter(Boolean));
const loadPlaywright = () => {
  for (const base of [here, process.env.PLAYWRIGHT_DIR].filter(Boolean)) for (const m of ['playwright-core', 'playwright']) { try { return createRequire(path.join(base, 'x.js'))(m); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; } }
  console.error('Playwright not found: run "npm install" in the engine folder, or set PLAYWRIGHT_DIR'); process.exit(1);
};
const { chromium } = loadPlaywright();
const readJson = f => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : {};
const FPS = +opt.fps || readJson(path.join(film, 'film.json')).fps || 30, SHUTTER = .5 / FPS; // 180 degree shutter
const timeline = JSON.parse(fs.readFileSync(path.join(film, 'timeline.json')));
const font = fs.readFileSync(path.join(here, '../assets/Outfit.ttf')).toString('base64');
// film/parts/*.js load in name order before scenes.js, so long films can be split into small files
const partsDir = path.join(film, 'parts'), parts = fs.existsSync(partsDir) ? fs.readdirSync(partsDir).filter(f => f.endsWith('.js')).sort().map(f => path.join(partsDir, f)) : [];
const js = [...['core.js', 'kit.js', 'form.js', 'earth.js', 'props.js', 'cast.js'].map(f => path.join(here, f)), ...parts, path.join(film, 'scenes.js')].map(f => fs.readFileSync(f, 'utf8')).join('\n;\n');
const html = `<!doctype html><style>@font-face{font-family:Outfit;font-weight:100 900;src:url(data:font/ttf;base64,${font})}body{margin:0}</style><canvas id=c width=1920 height=1080></canvas><script>const TL=${JSON.stringify(timeline)};const L=id=>{const l=TL.lines.find(l=>l.id===id);if(!l)throw new Error('no line '+id);return l};\n${js}\nconst cv=document.getElementById('c'),cx=cv.getContext('2d');const one=(k,t)=>{k.setTransform(1,0,0,1,0,0);k.globalAlpha=1;k.globalCompositeOperation='source-over';k.filter='none';draw(k,t)};const ac=document.createElement('canvas');ac.width=1920;ac.height=1080;const ax=ac.getContext('2d');
// motion blur: const BLUR=[[from,to,samples],...] in the film averages several moments of the open shutter
window.shot=(t,q)=>{const b=typeof BLUR==='undefined'?null:BLUR.find(b=>t>=b[0]&&t<b[1]),n=b?b[2]:1;one(cx,t);if(n>1){ax.globalAlpha=1;ax.drawImage(cv,0,0);for(let i=1;i<n;i++){one(cx,t+${SHUTTER}*i/(n-1));ax.globalAlpha=1/(i+1);ax.drawImage(cv,0,0)}return ac.toDataURL('image/jpeg',q).slice(23)}return cv.toDataURL('image/jpeg',q).slice(23)};window.ready=Promise.all([400,500,600,700,800].map(w=>document.fonts.load(w+' 40px Outfit'))).then(()=>true);</script>`;
const open = async b => { const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); p.on('pageerror', e => { console.error('PAGE ERROR', e.message); process.exitCode = 1; }); await p.setContent(html); await p.evaluate(() => window.ready); return p; };
const grab = async (p, t, q = .94) => Buffer.from(await p.evaluate(([t, q]) => window.shot(t, q), [t, q]), 'base64');
const ff = a => { const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...a]); if (r.status) { console.error(String(r.stderr)); process.exit(1); } };
// The installed Google Chrome is enough; Playwright's own browser is the fallback.
const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch());
if (opt.still) {
  const dir = path.join(film, 'stills'); fs.mkdirSync(dir, { recursive: true });
  const p = await open(browser), ts = opt.still.split(',').map(Number), files = [];
  for (const t of ts) { const f = path.join(dir, `t${t.toFixed(2).padStart(6, '0')}.jpg`); fs.writeFileSync(f, await grab(p, t)); files.push(f); }
  const cols = Math.min(3, files.length), rows = Math.ceil(files.length / cols), W = 640, H = 360;
  const lay = files.map((_, i) => `${(i % cols) * W}_${Math.floor(i / cols) * H}`).join('|');
  if (files.length > 1) ff([...files.flatMap(f => ['-i', f]), '-filter_complex', files.map((_, i) => `[${i}]scale=${W}:${H}[a${i}]`).join(';') + ';' + files.map((_, i) => `[a${i}]`).join('') + `xstack=inputs=${files.length}:layout=${lay}:fill=black`, '-frames:v', '1', '-q:v', '3', path.join(dir, 'sheet.jpg')]);
  console.log(`${files.length} stills, ${cols}x${rows} sheet in ${dir}`);
} else {
  const f0 = Math.round((+opt.from || 0) * FPS), f1 = Math.round((opt.to ? +opt.to : timeline.duration) * FPS), n = +opt.workers || 5, size = Math.ceil((f1 - f0) / n);
  const out = path.resolve(film, opt.out || 'picture.mp4'), t0 = Date.now();
  const segs = await Promise.all(Array.from({ length: n }, async (_, k) => {
    const a = f0 + k * size, b = Math.min(f1, a + size), seg = `${out}.${k}.mp4`; if (a >= b) return null;
    const p = await open(browser), enc = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', FPS, '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-vf', 'scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-r', FPS, seg], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let f = a; f < b; f++) if (!enc.stdin.write(await grab(p, f / FPS))) await once(enc.stdin, 'drain');
    enc.stdin.end(); const [code] = await once(enc, 'close'); if (code) throw new Error('encode failed for part ' + k); return seg;
  }));
  const good = segs.filter(Boolean), list = out + '.txt'; fs.writeFileSync(list, good.map(s => `file '${s}'`).join('\n'));
  ff(['-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', out]); [...good, list].forEach(f => fs.unlinkSync(f));
  console.log(`${f1 - f0} frames in ${((Date.now() - t0) / 1000).toFixed(0)}s -> ${out}`);
}
await browser.close();
