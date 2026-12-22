# Drawing reference

The page is 1920x1080. Files load in this order: engine, `parts/*.js` by name, `scenes.js`, all as classic scripts sharing one scope. Globals: `FX`, `PATH`, `ease`, `TL` (timeline), `L(id)` (a line's `{start, end, words}`), `W(id, word, nth = 1)` (time a word starts). `scenes.js` must define `draw(c, t)`, a pure function of `t` in seconds: no clock, no `Math.random()` (use `rng(seed)`), no state kept between frames. Frames render in parallel and out of order.

## scenes.js skeleton
```js
const CUT = { b: L('two').start - .15, c: L('three').start - .3, end: TL.duration };   // cuts sit .15-.3 s before a line
const SHOTS = [[0, sOne], [CUT.b, sTwo], [CUT.c, sThree]];
function draw(c, t) {
  const late = { 2: .3 };                       // shot 2 opens through a circle, so shot 1 stays underneath a little longer
  const i = SHOTS.reduce((k, s, j) => t >= s[0] + (late[j] || 0) ? j : k, 0), shot = j => k => { k.save(); SHOTS[j][1](k, t); k.restore(); };
  shot(i)(c);
  if (i === 1) FX.iris(c, t, CUT.c - .32, 960, 540, shot(2), { dur: .62 });
}
```
A scene drawn inside a transition must fill the whole frame itself. 
When each change starts hiding the old scene, so nothing important lands after it: `FX.wipe` at cut - `half` (.3 s by default), `FX.blink` at cut - `half` (.2 s), `FX.iris`, `FX.lineWipe`, `FX.split` and `FX.shrink` at their `t0`. If a reveal is the last word of a line, give that line `gap: .8` to `1.0`, or use a hard cut.

## Form: the main tool
`FX.form(c, path, col, {light:[-.6,-.8], s, r, rim, shade, inside})` turns any Path2D into base, shade band (`s` px) and lit rim (`r` px, only if `rim` is set). `light` is where light comes from. `inside(c)` draws details clipped to the shape.
Paths: `PATH.oval(x,y,rx,ry,rot)` `PATH.rr(x,y,w,h,r)` `PATH.poly(pts)` `PATH.blob(pts)` (smooth) `PATH.bars([[x,y,length,height],...])` (one silhouette) `PATH.land(x => y, bottom = 1300)`.

## Helpers
`clamp lerp prog(t,a,b) ease.{io,sine,quint,out,in,back,pop,pull} keys(t,[[time,value,ease],...]) life(t,in,out) rng(seed) mix(hexA,hexB,k) rgba(hex,a)`
- Shapes: `FX.circle(c,x,y,r,fill)` `FX.oval` `FX.rr(c,x,y,w,h,r,fill)` `FX.poly(c,pts,fill)` `FX.line(c,pts,w,col)` `tube(c,pts,w,col)` (2 or 3 points, bends) `FX.at(c,x,y,rot,sx,sy,fn)` (local transform) `FX.ground(c,x => y,col)` (soft land layer; fills down to y = 1200 only, so use `PATH.land(f, bottom)` for tall vertical camera moves) `FX.smooth(c,pts)` (adds a smooth line to the current path) `FX.vgrad(c,y0,y1,stops)` `FX.hgrad(c,x0,x1,stops)` (stops = `[[0,col],...]`; for skies and light, not objects). `INK` is the dark colour for eyes, mouths and wheels; `FX.PAL` holds the bright accents.
- Sky and air: `FX.puff(c,x,y,w,col,{seed,shade,rows})` `FX.streaks(c,t,{n,speed,col,dir,len,y0,y1,a,w,seed})` `FX.stars` `FX.aurora` `FX.glow` `FX.flare` `FX.beam`
- Labels: `FX.label(c,t,t0,str,x,y,{shape:'box'|'pill'|'hex'|'tab',col,ink,size,t1,roll})`. `roll(c,x,y)` draws something live inside, such as `FX.odometer(c,value,x,y,size,col,{digits,unit})`. `FX.type(c,str,x,y,size,col,{weight,align})` is plain type.
- Scene changes: `FX.iris(c,t,t0,x,y,next,{dur})` `FX.lineWipe(c,t,t0,next,{dir})` `FX.split(c,t,t0,next,{at,lean})` `FX.shrink(c,t,t0,x,y,r,old,{from,zoom})` (old scene lands as a small round picture) `FX.blink(c,t,cut,{half})` `FX.wipe(c,t,cut,[3 colours],half)` (slanted colour bands that fully cover the cut; call it after drawing the scenes) (`next`/`old` are `c => draw that scene`)
- Impact: `FX.shake(t,t0,amp,dur)` → `[dx,dy]`, `FX.ring`, `FX.ticks(c,x,y,t,t0,{n,r0,r1,a0,a1})`, `FX.rattle`, `FX.ghosts(t, (time, alpha) => ...)`
- Globes: `const E = FX.makeEarth({sea,land,...})` once at the top, then `FX.earth(c,E,x,y,R,{lon,tilt,cloudLon,heat,halo})`. Lower `lon` over time to spin it the right way. Other planets: `FX.planet`. A pin with a live picture inside: `FX.pin(c,x,tipY,s,fn)`.
- Motion blur for a whip or slam: `const BLUR = [[from, to, 5]]` in `scenes.js`.

## Cast (see cast.jpg)
- `FX.mochi(c,x,y,s,{t,yaw,pitch,roll,look:[x,y],mood,pose,arms,lid,rot,squash,bend,light,rim})`. Origin at the seat; head centre is about 160 units up, ear tips about 262. `squash` 0-.2 flattens it on impact; `seed` keeps two cats from blinking together. `mood`: calm, happy, wide, shock, angry, talk. `pose`: sit or fly (origin at the belly). `arms: {l:[x,y], r:[x,y]}` puts a hand anywhere; draw the held object after the cat at `x + hand * s`. `lid` .3-.5 looks smug.
- `FX.bean(c,x,y,s,{t,yaw,look,mood,col,skin,hair,hairStyle:'cap'|'bun'|'curly'|'long',hands,fly,legs})`. Origin at the hips, feet at y + 90s.
- `yaw` + turns to screen right, `pitch` + looks down. Move them with `keys`, and move `look` (pupils) a little earlier than the head.
- New character: `const B = FX.ball(x,y,R,{yaw,pitch,roll})`, then `B.put(c, az, el, k => ...)` sticks a feature on the ball (on a bare ball `pitch` + looks up, so pass `-pitch` to match the cast); skip features whose depth `z` is under .1.

## Props (origin at the base centre)
`FX.house(…,{wall,roof,ripped})` `FX.tree(…,{col,bend,roots,seed})` `FX.car` `FX.jet` `FX.mug` `FX.palm(…,{t,bend})` `FX.cloud`. Draw anything else with the same recipe. New objects are most of the work, and they are what makes a film look its own.

Fading a many-part object with `globalAlpha` shows its seams. Mix its colours towards the background instead, or draw it on `FX.layer(name, fn)` and fade the layer.

## film.json
- `lines[]`: `{id, say, gap}` (`gap` = silence after the line, default .35 s). `voice` (Kokoro id), `speed`, `lead`, `tail`, `fps` (30 or 60).
- `music`: `{bpm, sections:[{from:"start"|<line id>, mood:"wonder"|"danger"}]}`
- `sfx[]`: `{at:[<line id>, offset] or [<line id>, "word", offset], kind, dur, gain}`. Kinds: `whoosh` (peaks on its time), `riser` (starts on it), `boom`, `pop`, `click`, `rumble`, `wind`, `splash`, `bubble` (`dur` sets their length).
