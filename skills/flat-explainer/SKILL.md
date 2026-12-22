---
name: flat-explainer
description: Turn one topic or question into a finished animated explainer video (flat, colourful, shaded vector style like the big science channels) with script, narration, acting characters, designed scene changes, music and sound effects, all made in code with no video generator. Use when the user asks for an animated explainer, a "what if" video, or an educational animation from a topic.
---

# Flat explainer

One question in, one finished 1920x1080 MP4 out. Everything on screen is drawn by JavaScript on a canvas. The voice runs locally, and the score and effects are synthesised. Nothing comes from an image or video model, so a film costs nothing beyond the Claude session.

`setup.sh`, `make.sh`, `engine/`, `references/` and `example/` sit next to this file. Below, `./make.sh` means the one in this folder: call it by its full path, and give `<dir>` as a full path too.

First run only, when `.venv` or `models` is missing here: run `setup.sh`. Tell the user first that it downloads a ~350 MB local voice, and get a yes. It needs Node 20+, Python 3.10 to 3.13, ffmpeg and Google Chrome, and says which one is missing.

## Workflow

Do all of it in one go. Only stop to ask if there is no topic.

1. **Folder.** `<cwd>/<slug>/`. All film files go there. Never edit `engine/` for one film.
2. **Facts.** List every number and claim you will say or show. Check each with a web search; drop what is disputed or unconfirmed. Save as `facts.md` with links, noting which pages you opened and which you only saw as search excerpts.
3. **Script → `film.json`.** 8-10 lines, 90-120 words, 35-50 s. Copy the shape of `example/film.json`.
   - Line 1 puts the viewer inside the situation with one concrete number. By line 3 the big question is open.
   - One picture per line; a line may hold two beats. If you cannot draw the line, rewrite it.
   - Escalate, then turn, then end warm or funny.
   - Scene changes cover the end of a line: they start about .3 s before the cut, and the default silence after a line is .35 s. When the reveal is the last word, give that line `"gap": 0.8` to `1.0`.
   - Spell numbers out in `say` so the voice reads them properly. Numbers read slowly: trim words if the total passes 50 s.
4. **Voice.** `./make.sh voice <dir>` writes `audio/voice.wav` and `timeline.json` with the time of every word (estimated, about .15 s off at worst). The voice decides all timing.
5. **Storyboard.** Read `references/style.md`. For each line write one row: palette, subject and its size, what the character does, what changes every 2-4 s, label, how it hands over to the next scene. Fix sameness here, not later.
6. **Scenes.** Read `references/drawing.md`, look at `references/cast.jpg`, skim `example/parts/`. Shared sets go in `parts/10-sets.js`, then one file per 2-3 scenes, then a short `scenes.js` with the shot order. Keep each file under 400 lines. Time events from words: `W('<line id>', 'word') + offset`.
7. **Look.** `./make.sh stills <dir> t1,t2,...`, two times per scene plus the first frame. Open `stills/sheet.jpg`, then open two or three stills full size. Fix against the checklist and repeat until clean.
8. **Sound.** Fill `music` and `sfx` in `film.json`. Effects sit on visible events only, tied to words the same way.
9. **Film.** `./make.sh film <dir>`, then `./make.sh sheet <dir>` and look at every sheet. The film should measure -16.5 to -14 LUFS with peaks at or under -1 dB.
10. Hand over the MP4, its length, and the fact sources.

## Checklist

- Neighbouring scenes differ in palette, in brightness and in staging (wide, close, cut-away, split, globe). Light scenes and dark scenes take turns.
- At least three different scene changes in a 45 s film, and hard cuts for the rest.
- Every subject has a shade side, all from one light. No outlines, no soft gradients on objects.
- The main character does something in every scene it is in: looks at the subject, reacts, holds something. Heads turn; they never just slide.
- A new visible idea every 2-4 s, and something moving in every second.
- The thing on screen arrives on the word that names it, or up to .3 s before.
- Text is at most 4 words, only for a name or a number, and never covers a face.
- Overlapping parts of one object are one path (`PATH.bars`), so no seams, stripes or bubbles show.
- One subject inside the middle 1200 px, so the film also crops to vertical.
- The first frame already has a picture, and the last scene answers the first one.

## Make it your own

Use the style, not somebody's property: no channel logos, no copied characters (no birds in the style of the big channels), no rebuilding of somebody's scene, no re-telling of an existing video's script. The default cast is Mochi the cat and the bean people in `engine/cast.js`; draw new characters for a new series. If the user publishes, suggest they say it is made with AI.
