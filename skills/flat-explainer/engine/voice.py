"""Narration: film.json lines -> audio/voice.wav + timeline.json (line and word times in seconds).

Usage: python voice.py <film_dir> --models <dir with kokoro-v1.0.onnx + voices file>
"""
import argparse, json, sys, wave
from pathlib import Path
import numpy as np

def trim(x, sr, thr=0.012, pad=0.04):
    idx = np.where(np.abs(x) > thr)[0]
    if not len(idx):
        raise ValueError("silent voice line")
    a, b = max(0, idx[0] - int(pad * sr)), min(len(x), idx[-1] + int(pad * 2 * sr))
    return x[a:b]

LONG, VOWEL = set("ː"), set("aeiouæɑɒɔəɛɜɝɚɪʊʌyAIOWYᵊ")
def weight(ph):
    """Rough spoken length of a word from its phonemes."""
    return .35 + sum(1.25 if ch in VOWEL else .5 if ch in LONG else 0 if ch in "ˈˌ,.!?;: " else .8 for ch in ph)

def word_times(x, sr, say, phon):
    """Estimate [word, start, end] inside one line: phoneme lengths between the real pauses at punctuation. Usually within .15 s."""
    words = say.split(); w = np.array([weight(phon(q)) for q in words]); hop = int(.01 * sr); env = np.array([np.abs(x[i:i + hop]).max() for i in range(0, len(x) - hop, hop)]); on = env > max(.015, env.max() * .035)
    a = int(np.argmax(on)); b = len(on) - int(np.argmax(on[::-1])); runs, i = [], a
    while i < b:
        if on[i]: i += 1; continue
        j = i
        while j < b and not on[j]: j += 1
        if j - i >= 6: runs.append((i, j))
        i = j
    marks = [i for i, q in enumerate(words[:-1]) if q[-1] in ",.;:!?"]; cuts, c = [], np.cumsum(w) / w.sum()
    for m in marks:  # the pause nearest to where this mark should fall
        want = a + (b - a) * c[m]; near = [r for r in runs if abs((r[0] + r[1]) / 2 - want) < 45 and (not cuts or r[0] > cuts[-1][1][1])]
        if near: cuts.append((m, max(near, key=lambda r: (r[1] - r[0]) - abs((r[0] + r[1]) / 2 - want) * .3)))
    out, i0, t0 = [], 0, a
    for m, (p, q) in [*cuts, (len(words) - 1, (b, b))]:
        seg = w[i0:m + 1]; e = t0 + np.cumsum(seg) / seg.sum() * (p - t0); s = np.concatenate([[t0], e[:-1]])
        out += [[words[i0 + k], round(float(s[k]) * .01, 3), round(float(e[k]) * .01, 3)] for k in range(len(seg))]; i0, t0 = m + 1, q
    return out

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("film_dir", type=Path)
    ap.add_argument("--models", type=Path, required=True)
    ap.add_argument("--words-only", action="store_true", help="keep voice.wav, only add word times to timeline.json")
    args = ap.parse_args()
    film = json.loads((args.film_dir / "film.json").read_text())
    from kokoro_onnx import Kokoro
    voices = sorted(args.models.glob("voices*"))
    model = args.models / "kokoro-v1.0.onnx"
    if not model.exists() or not voices:
        sys.exit(f"Kokoro model or voices file missing in {args.models}")
    tts = Kokoro(str(model), str(voices[0]))
    phon = lambda q: tts.tokenizer.phonemize(q)
    if args.words_only:
        tl = json.loads((args.film_dir / "timeline.json").read_text())
        with wave.open(str(args.film_dir / "audio/voice.wav")) as w: sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16) / 32768
        tl["lines"] = [{**l, "words": [[q, round(l["start"] + a, 3), round(l["start"] + b, 3)] for q, a, b in word_times(x[int(l["start"] * sr):int(l["end"] * sr)], sr, l["say"], phon)]} for l in tl["lines"]]
        (args.film_dir / "timeline.json").write_text(json.dumps(tl, indent=1)); print("word times added"); return
    lead, tail = film.get("lead", 0.5), film.get("tail", 1.8)
    parts, lines, t, sr = [], [], lead, 24000
    for ln in film["lines"]:
        x, sr = tts.create(ln["say"], voice=film.get("voice", "af_heart"), speed=film.get("speed", 1.0), lang="en-us")
        x = trim(np.asarray(x, dtype=np.float32), sr)
        dur = len(x) / sr
        lines.append({"id": ln["id"], "start": round(t, 3), "end": round(t + dur, 3), "say": ln["say"],
                      "words": [[q, round(t + a, 3), round(t + b, 3)] for q, a, b in word_times(x, sr, ln["say"], phon)]})
        parts.append((int(t * sr), x))
        t += dur + ln.get("gap", 0.35)
    total = lines[-1]["end"] + tail
    out = np.zeros(int(total * sr) + sr, dtype=np.float32)
    for s, x in parts:
        out[s:s + len(x)] += x
    out = out[: int(total * sr)] / max(1e-6, np.abs(out).max()) * 0.85
    (args.film_dir / "audio").mkdir(exist_ok=True)
    with wave.open(str(args.film_dir / "audio/voice.wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((out * 32767).astype(np.int16).tobytes())
    (args.film_dir / "timeline.json").write_text(json.dumps({"duration": round(total, 3), "lines": lines}, indent=1))
    for l in lines:
        print(f'{l["start"]:6.2f} {l["end"]:6.2f} {l["id"]:8}', " ".join(f"{w}@{a:.2f}" for w, a, _ in l["words"]))
    print("total", round(total, 2))

main()
