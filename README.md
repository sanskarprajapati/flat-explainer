# flat-explainer

A Claude Code skill that turns one question into a finished animated explainer video. Claude checks the facts, writes the script, draws every scene in code, and adds a voice, music and sound effects. You get a 1920x1080 MP4.

```
/flat-explainer what if Earth stopped for one second?
```

![Clips from the example film](docs/preview.gif)

![Stills from the example film](docs/stills.jpg)

*From the example film in [`skills/flat-explainer/example`](skills/flat-explainer/example), made with Claude Opus 5.6.*

No image or video generator is involved. The pictures are JavaScript drawing on a canvas, the voice is a free model that runs on your computer, and the music is synthesised.

## Install

**As a plugin.** In Claude Code:

```
/plugin marketplace add sanskarprajapati/flat-explainer
/plugin install flat-explainer@flat-explainer
```

**Or as a plain skill:**

```bash
git clone https://github.com/sanskarprajapati/flat-explainer.git
mkdir -p ~/.claude/skills
cp -R flat-explainer/skills/flat-explainer ~/.claude/skills/
bash ~/.claude/skills/flat-explainer/setup.sh
```

You need:

- [Node 20+](https://nodejs.org)
- Python 3.10 to 3.13 (the voice package does not support 3.14 yet)
- ffmpeg
- [Google Chrome](https://www.google.com/chrome/)

On a Mac with Homebrew: `brew install node python@3.12 ffmpeg`. Setup downloads the voice model once, about 350 MB. With the plugin, Claude runs setup the first time and asks you before the download.

I have only run it on a Mac. Linux should work but is untested. On Windows, try WSL.

## Use it

Open Claude Code in an empty folder and type `/flat-explainer` plus your question. Claude then:

1. Checks the facts online and saves the sources in `facts.md`.
2. Writes a 35 to 50 second script and records the voice.
3. Draws a scene for each line, timed to the spoken words.
4. Looks at still frames and fixes what is off.
5. Renders `film.mp4` with music and sound effects.

Afterwards, ask for changes in plain words: "make the shark scene darker", "swap the last line".

## Good to know

- **Cost:** no video credits. It uses your normal Claude plan or API credits, and drawing ten scenes is a long session.
- **Speed:** the 45 second example (60 fps) renders in about half a minute on the Mac it was made on. Most of the wait is Claude drawing.
- **Results vary.** Watch the film and check the facts yourself before you publish.
- **Word timing is estimated** from the voice file, so a label can land slightly early or late.

## Make it your own

The skill comes with Mochi the cat and a small cast of people, and Claude can draw new characters for your series. Use it for your own stories: don't copy another channel's characters, logo or scripts, and tell viewers the video was made with AI.

## Render the example yourself

```bash
cd ~/.claude/skills/flat-explainer
cp -R example ~/earth-film
./make.sh voice ~/earth-film
./make.sh film ~/earth-film
```

## Licence

MIT for the skill. The films you make are yours. The bundled Outfit font is under the [SIL Open Font License](skills/flat-explainer/assets/Outfit-OFL.txt). Setup installs [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx) and its voice model, which have their own licences.
