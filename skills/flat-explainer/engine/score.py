"""Compose the score and effects in code, duck them under the voice, and mux the film.

Usage: python score.py <film_dir> --picture picture.mp4 --out film.mp4
film.json: music {bpm, sections[{from: <line id|"start">, mood: wonder|danger}]}, sfx [{at:[line id, offset] or [line id, "word", offset], kind, dur?, gain?}]
"""
import argparse, json, subprocess, wave
from pathlib import Path
import numpy as np

SR = 48000
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
CHORDS = {"wonder": [[57, 64, 69, 73], [54, 61, 66, 69], [50, 57, 62, 66], [52, 59, 64, 68]], "danger": [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 58], [40, 47, 52, 56]]}
rand = np.random.default_rng(11)

def env(n, a, r):
    e = np.ones(n); A, B = max(1, int(a * SR)), max(1, int(r * SR))
    e[:min(A, n)] = np.linspace(0, 1, A)[:min(A, n)]; k = min(B, n); e[n - k:] *= np.linspace(1, 0, k) ** 1.6
    return e
def add(buf, t, x, pan=0.0, g=1.0):
    s = int(t * SR); e = min(len(buf), s + len(x))
    if s < 0 or e <= s: return
    buf[s:e, 0] += x[: e - s] * g * np.cos((pan + 1) * np.pi / 4); buf[s:e, 1] += x[: e - s] * g * np.sin((pan + 1) * np.pi / 4)
def lowpass(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X / (1 + (f / fc) ** 4), len(x))
def bandnoise(n, f0, f1):
    X = np.fft.rfft(rand.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR); X[(f < f0) | (f > f1)] = 0
    x = np.fft.irfft(X, n); return x / (np.abs(x).max() + 1e-9)
def pad(m, d):
    n = int(d * SR); t = np.arange(n) / SR; x = sum(np.sin(2 * np.pi * hz(m) * r * t + p) / k for r, p, k in [(1, 0, 1), (1.004, 1, 1), (.996, 2, 1), (2, 0, 4), (3, 1, 9)]); return x * env(n, .5, .9) / 3
def bell(m, d=1.3):
    n = int(d * SR); t = np.arange(n) / SR; f = hz(m); return (np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * f * 3.98 * t) * np.exp(-t * 14)) * np.exp(-t * 4.2) * env(n, .003, .1)
def bass(m, d):
    n = int(d * SR); t = np.arange(n) / SR; f = hz(m); return np.tanh(1.6 * np.sin(2 * np.pi * f * t) + .4 * np.sin(4 * np.pi * f * t)) * env(n, .01, .12)
def kick(d=.35):
    n = int(d * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * (48 * t + 5.5 * (1 - np.exp(-t * 26)))) * np.exp(-t * 11)
def music(total, plan, bpm):
    out = np.zeros((int(total * SR) + SR, 2)); beat = 60 / bpm; bar = 4 * beat; i = 0
    while i * bar < total:
        t = i * bar; mood = [m for s, m in plan if s <= t + bar * .5][-1]; ch = CHORDS[mood][i % 4]
        for j, m in enumerate(ch): add(out, t, pad(m, bar + .6), (j - 1.5) * .35, .20)
        if mood == "wonder":
            for s in range(8): add(out, t + s * beat / 2, bell(ch[[0, 2, 3, 1, 2, 3, 2, 1][s]] + 12), .5 if s % 2 else -.5, .17)
            add(out, t, bass(ch[0] - 12, beat * 1.8), 0, .20)
        else:
            for s in range(8): add(out, t + s * beat / 2, bass(ch[0] - (0 if s % 2 else 12) + (12 if ch[0] < 43 else 0), beat * .42), 0, .20); add(out, t + s * beat / 2, lowpass(bandnoise(int(.06 * SR), 4000, 12000) * np.linspace(1, 0, int(.06 * SR)) ** 2, 12000), .3, .05)
            for s in range(4): add(out, t + s * beat, kick(), 0, .5)
        i += 1
    return out[: int(total * SR)]
def sfx(kind, d):
    if kind == "boom":
        n = int(1.5 * SR); t = np.arange(n) / SR; return .9 * np.sin(2 * np.pi * (38 * t + 6 * (1 - np.exp(-t * 14)))) * np.exp(-t * 3.4) + .5 * lowpass(bandnoise(n, 40, 3000), 900) * np.exp(-t * 9), 0
    if kind == "whoosh":
        n = int(.7 * SR); k = np.linspace(0, 1, n); return .5 * (bandnoise(n, 300, 1800) * np.sin(np.pi * k) ** 2 + .5 * bandnoise(n, 1800, 6000) * np.sin(np.pi * k) ** 5), .35
    if kind == "riser":
        n = int(d * SR); k = np.linspace(0, 1, n); return .3 * k ** 2 * (np.sin(2 * np.pi * np.cumsum(160 + 520 * k ** 2) / SR) * .6 + bandnoise(n, 800, 5000) * .7) * env(n, .05, .05), 0
    if kind == "rumble":
        n = int(d * SR); return .9 * lowpass(bandnoise(n, 30, 900), 240) * env(n, d * .35, d * .4), 0
    if kind == "pop":
        n = int(.14 * SR); t = np.arange(n) / SR; return .28 * np.sin(2 * np.pi * (520 * t + 900 * t ** 2)) * np.exp(-t * 32) * env(n, .003, .03), 0
    if kind == "click":
        n = int(.05 * SR); t = np.arange(n) / SR; return .5 * bandnoise(n, 900, 7000) * np.exp(-t * 130) + .3 * np.sin(2 * np.pi * 320 * t) * np.exp(-t * 90), 0
    if kind == "splash":
        n = int(d * SR); t = np.arange(n) / SR; return .6 * (bandnoise(n, 500, 7000) * np.exp(-t * 2.6) + .6 * lowpass(bandnoise(n, 60, 1500), 700) * np.exp(-t * 1.8)) * env(n, .06, .3), 0
    if kind == "bubble":
        n = int(d * SR); x = np.zeros(n)
        for s in np.sort(rand.uniform(0, max(.05, d - .15), max(3, int(d * 9)))):
            m = int(rand.uniform(.05, .11) * SR); t = np.arange(m) / SR; f = rand.uniform(320, 900); a = int(s * SR); m = min(m, n - a); x[a:a + m] += (np.sin(2 * np.pi * (f * t + f * 4 * t ** 2)) * np.exp(-t * 38) * env(len(t), .004, .02))[:m]
        return .3 * x, 0
    if kind == "wind":
        n = int(d * SR); t = np.arange(n) / SR; k = .6 + .4 * np.sin(2 * np.pi * .9 * t) * np.sin(2 * np.pi * .37 * t + 1); return .45 * bandnoise(n, 250, 1600) * k * env(n, d * .3, d * .35), 0
    raise ValueError(f"unknown sfx kind: {kind}")
def save(p, x):
    with wave.open(str(p), "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())

def cue(a, at, words):
    """[line, offset] or [line, "word", offset] (first time that word is said in the line) -> seconds"""
    if len(a) == 2: return at[a[0]] + a[1]
    hit = [w[1] for w in words[a[0]] if w[0].lower().strip(",.;:!?") == a[1].lower()]
    if not hit: raise ValueError(f"sfx cue: word {a[1]!r} is not in line {a[0]!r}")
    return hit[0] + a[2]

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("film_dir", type=Path); ap.add_argument("--picture", default="picture.mp4"); ap.add_argument("--out", default="film.mp4"); a = ap.parse_args()
    film, tl = json.loads((a.film_dir / "film.json").read_text()), json.loads((a.film_dir / "timeline.json").read_text())
    at = {"start": 0.0, **{l["id"]: l["start"] for l in tl["lines"]}}; total = tl["duration"]; aud = a.film_dir / "audio"; aud.mkdir(exist_ok=True)
    words = {l["id"]: l.get("words", []) for l in tl["lines"]}
    mu = music(total, [(at[s["from"]], s["mood"]) for s in film["music"]["sections"]], film["music"]["bpm"])
    fade = np.ones(len(mu)); k = int(1.6 * SR); fade[-k:] = np.linspace(1, 0, k); mu *= fade[:, None]; save(aud / "music.wav", mu / np.abs(mu).max() * .7)
    fx = np.zeros((int(total * SR) + 2 * SR, 2))
    for c in film.get("sfx", []): x, lead = sfx(c["kind"], c.get("dur", 1.5)); add(fx, max(0, cue(c["at"], at, words) - lead), x, 0, c.get("gain", 1))
    save(aud / "sfx.wav", fx[: int(total * SR)] * .8)
    graph = ("[1:a]aresample=48000,pan=stereo|c0=c0|c1=c0,loudnorm=I=-16:TP=-2,aresample=48000,asplit[v][k];[2:a]loudnorm=I=-25:TP=-3,aresample=48000[m];[m][k]sidechaincompress=threshold=0.05:ratio=2.5:attack=30:release=350[md];"
             "[3:a]volume=0.55[s];[v][md][s]amix=inputs=3:normalize=0:duration=longest,loudnorm=I=-14:TP=-1.5,aresample=48000[o]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(a.film_dir / a.picture), "-i", str(aud / "voice.wav"), "-i", str(aud / "music.wav"), "-i", str(aud / "sfx.wav"), "-filter_complex", graph, "-map", "0:v", "-map", "[o]", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", "-t", str(total), str(a.film_dir / a.out)], check=True)
    print("wrote", a.film_dir / a.out)
main()
