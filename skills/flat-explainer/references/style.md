# Style rules, measured

Measured at 3 frames a second (and frame by frame at the scene changes) on six 1-2 minute stretches of professional flat-vector science films, 60 fps. Numbers are what the frames showed, rounded. Use them as defaults, not as law.

## Rhythm
- Scene length: median 5.6 s, middle half 3.8-8.4 s. Long scenes stay alive because a new visible idea lands every 2-4 s.
- The picture comes on the word or up to .3 s before it. Never after.
- Voice: 134-170 words a minute. Finished loudness -16.5 to -14.5 LUFS.

## Scene changes (66 counted)
| Change | Share | Time | Use it when | Helper |
|---|---|---|---|---|
| Hard cut | 39 % | 0 | new place, or an impact | order in `SHOTS` |
| Circle opening | 9 | .43-.73 s, white ring 12 px or more | the thought continues somewhere else | `FX.iris` |
| Zoom out, or cut to a wider view | 7 | .7-2 s | "and that sits inside this" | `FX.shrink`, one scale value for everything |
| Line wipe | 5 | .42-.52 s | same drawing, new state or palette | `FX.lineWipe` |
| Split panel | 4 | .6 s | compare two views | `FX.split` |
| Camera travel | 4 | 1-2 s | next thing is in the same world | move one camera value |
| Others | 11 | | blink, object fills the frame, flash | `FX.blink` |

## Motion
- Moves and labels: steep ease in and out (`ease.quint`, `ease.sine`), no overshoot. Overshoot belongs to objects that pop in and to value labels: .42-.47 s, 10-31 % too big, then settle (`life`).
- Groups arrive one by one: .06 s apart from the centre outwards, .18 s apart when the voice counts them.
- Labels open from the centre width first, then the words rise inside: .4-.9 s. They close the same way in .35-.4 s (`FX.label`).
- Blink: lids cut the eye flat, .15 s down, .13 s up, every 3-4 s, never in step with another character.
- Walk: .42 s a step, body bobs 7 % of its height. Flying things get two faded copies, .035-.05 s apart (`FX.ghosts`).
- Parallax speeds from front to back: 1, .91, .8, .68, .48.
- A big zoom is one scale value on a logarithmic curve. Never scale parts separately.

## Colour and light
- A scene is one hue family plus one opposite accent. Neighbours change family and brightness: navy, cream, red, orange, sky blue, wine, mint.
- Three flat steps per object: rim, base, shade. The shade is a hard-edged band on the side away from the light, darker and shifted towards purple or blue, not grey.
- Far layers move towards the sky colour, near layers get darker and more saturated. Very dark plants or ground in front frame the picture.
- Heat of a label follows its number: yellow, orange, red as the value climbs.
- The same drawing in a second palette is a strong transition and a cheap second scene (day and night beach in the example).

## Composition
- Hero 25-40 % of the frame height. Presenter in a corner 20-25 %, or cropped at the bottom edge and larger when it reacts.
- Cut-aways, trays, pins, screens and windows let one frame show two scales at once.
- Clouds, land, dust and foam are stacks of round-ended bars merged into one silhouette (`PATH.bars`, `FX.puff`).

## Characters
- People 3.7-4.2 heads tall. Simple bodies, dot eyes, brows, mitten hands.
- A head is a ball and its features are stickers on it, so a look is a turn of the whole face (`yaw`, `pitch`), 15-60 degrees, .3-.5 s.
- Acting beats decoration: half-closed lids for smug, white eyes and small pupils for shock, a glance at the label when it opens.

## Text
- Wide geometric sans, weight 580, capitals only in the first letter, 46-56 px on a 1080 frame. Box = name, pill = value, hex = name in nature, tab from the left edge = chapter.
- A second small line under a label: 30-36 px, weight 400.
