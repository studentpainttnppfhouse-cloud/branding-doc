"""Synthesises audio.wav (12.0 s, 48 kHz stereo) with numpy only. Original tune, no samples.
120 BPM, beat = 0.5 s. Key D major: quiet pedal tension, bright entry at 3.0, lift at 4.5,
hits on the title (6.333, 6.708, 7.708) and the branch sticker (8.083), warm last chord."""
import os
import subprocess
import wave

import numpy as np

SR, DUR = 48000, 12.0
N = int(SR * DUR)
dry = np.zeros((N, 2))
send = np.zeros((N, 2))          # reverb send
rng = np.random.default_rng(2027)


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def tt(d):
    return np.arange(int(d * SR)) / SR


def place(sig, t, gain=1.0, pan=0.0, verb=0.15):
    i = int(round(t * SR))
    if i >= N:
        return
    s = sig[: N - i].copy()
    f = min(len(s), int(0.004 * SR))
    s[-f:] *= np.linspace(1, 0, f)
    a = (pan + 1) * np.pi / 4
    st = np.stack([s * np.cos(a), s * np.sin(a)], 1) * gain * 1.414
    dry[i:i + len(s)] += st
    send[i:i + len(s)] += st * verb


def attack(x, a=0.003):
    return x * np.minimum(1, tt(len(x) / SR)[: len(x)] / a)


def marimba(m, d=0.9):
    t, f = tt(d), hz(m)
    x = (np.sin(2 * np.pi * f * t) * np.exp(-t * 6.5)
         + 0.32 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 22)
         + 0.08 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 60)
         + 0.18 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 11))
    return attack(x)


def uke(m, d=0.9):
    """Karplus-Strong plucked string."""
    f = hz(m)
    p = int(SR / f)
    n = int(d * SR)
    y = np.zeros(n + p)
    burst = rng.uniform(-1, 1, p)
    burst = np.convolve(burst, np.ones(5) / 5, "same")
    y[:p] = burst - burst.mean()
    for i in range(p, n, p):
        prev = y[i - p:i]
        y[i:i + p] = 0.992 * (0.5 * prev + 0.5 * np.roll(prev, 1))
    return attack(y[:n] * np.exp(-tt(d)[:n] * 2.2), 0.002) * 1.6


def bell(m, d=1.6):
    t, f = tt(d), hz(m)
    x = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * k)
            for r, a, k in [(1, 1, 3.2), (2.0, .45, 5), (3.01, .2, 8), (4.2, .12, 12)])
    return attack(x, 0.002)


def pad(notes, d, a=0.25, r=0.4):
    t = tt(d)
    x = 0
    for m in notes:
        f = hz(m)
        for det in (-0.25, 0.25):
            x = x + np.sin(2 * np.pi * (f + det) * t) + 0.18 * np.sin(2 * np.pi * 2 * (f + det) * t)
    env = np.minimum(1, t / a) * np.minimum(1, (d - t) / r)
    return x * env / (len(notes) * 2)


def bass(m, d=0.45):
    t, f = tt(d), hz(m)
    return attack((np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 5), 0.005)


def noise(d, lo=20, hi=20000):
    n = int(d * SR)
    X = np.fft.rfft(rng.standard_normal(n))
    f = np.fft.rfftfreq(n, 1 / SR)
    X *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
    y = np.fft.irfft(X, n)
    return y / (np.abs(y).max() + 1e-9)


def kick(d=0.25, f0=130, f1=48):
    t = tt(d)
    ph = 2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t * 30)) / SR
    return attack(np.sin(ph) * np.exp(-t * 16), 0.002)


def shaker():
    t = tt(0.09)
    return noise(0.09, 5500, 11000) * np.minimum(1, t / 0.012) * np.exp(-t * 45)


def clap():
    t = tt(0.16)
    env = sum(np.exp(-np.maximum(t - o, 0) * 55) * (t >= o) for o in (0, 0.011, 0.023))
    return noise(0.16, 900, 5000) * env * 0.6


def wood(f=900):
    t = tt(0.09)
    return attack(np.sin(2 * np.pi * f * t) * np.exp(-t * 55) + noise(0.09, 1500, 6000) * np.exp(-t * 160) * .25, .001)


def sweep(d, f0, f1, shape):
    """Band-limited noise whose band glides from f0 to f1 (cross-faded bands)."""
    bands = 7
    t = tt(d)
    k = t / d
    out = np.zeros(len(t))
    for i in range(bands):
        fc = f0 * (f1 / f0) ** (i / (bands - 1))
        w = np.clip(1 - np.abs(k * (bands - 1) - i), 0, 1)
        out += noise(d, fc * .7, fc * 1.4)[: len(t)] * w
    return out * shape(k)


# ---------- 0-2 s: quiet plucks, rising tension ----------
place(pad([50, 57], 2.05, a=0.8, r=0.1), 0.0, 0.10, verb=0.5)
for i, (t, m) in enumerate([(0.0, 62), (0.5, 69), (1.0, 62), (1.25, 70), (1.5, 69), (1.75, 72)]):
    place(uke(m, 0.7), t, 0.12 + 0.012 * i, -0.25 if i % 2 else 0.25, 0.35)
for i, t in enumerate(np.arange(1.5, 1.99, 0.125)):
    place(wood(700 + i * 90), t, 0.05 + 0.018 * i, 0.3 if i % 2 else -0.3, 0.2)
place(sweep(0.55, 250, 3500, lambda k: k ** 2.5), 1.45, 0.16, verb=0.2)

# cup hop: lift-off and landing thumps, plus a small squeak of effort before the burst
place(kick(0.22, 170, 70), 1.12, 0.30, verb=0.1)
place(kick(0.3, 130, 45), 1.40, 0.46, verb=0.12)
place(wood(380), 1.40, 0.14)
t = tt(0.26)
place(attack(np.sin(2 * np.pi * np.cumsum(240 + 260 * (t / .26) ** 2) / SR) * (t / .26), .01), 1.72, 0.09)

# ---------- 2.0: lid pop and whoosh ----------
t = tt(0.2)
place(attack(np.sin(2 * np.pi * np.cumsum(180 + 900 * np.exp(-t * -0 - ((t - .045) / .03) ** 2)) / SR) * np.exp(-t * 20), .001), 2.0, 0.55, verb=0.25)
place(noise(0.09, 800, 9000) * np.exp(-tt(0.09) * 55), 2.0, 0.34, verb=0.35)
place(kick(0.45, 150, 42), 2.0, 0.55)
place(sweep(0.95, 4500, 500, lambda k: np.minimum(1, k * 12) * (1 - k) ** 1.5), 2.02, 0.28, -0.3, 0.45)
for i, m in enumerate([74, 78, 81, 86, 90, 93]):
    place(bell(m, 1.1), 2.08 + i * 0.065, 0.055, -0.6 + i * 0.24, 0.6)
place(pad([50, 57, 62, 66], 1.0, a=0.15, r=0.4), 2.05, 0.11, verb=0.5)
# elephant springs out (boing) and lands
t = tt(0.42)
place(attack(np.sin(2 * np.pi * np.cumsum(260 + 420 * (t / .42) ** .5 + 35 * np.sin(2 * np.pi * 17 * t)) / SR) * np.exp(-t * 6), .008), 2.98, 0.14, 0.1, 0.25)

# ---------- from 3.0: the tune ----------
CHORDS = {"D": ([62, 66, 69, 74], 38), "G": ([62, 67, 71, 74], 43), "A": ([61, 64, 69, 76], 45),
          "Bm": ([62, 66, 71, 74], 47), "Em": ([64, 67, 71, 76], 40)}
bars = [(3.0, "D", 1.0), (4.0, "D", .5), (4.5, "G", 1.0), (5.5, "A", .833), (6.333, "D", 1.375),
        (7.708, "G", .375), (8.083, "Bm", .917), (9.0, "Em", .5), (9.5, "A", .5)]
for start, name, length in bars:
    chord, root = CHORDS[name]
    place(pad(chord, length + 0.15, a=0.06, r=0.2), start, 0.085 if start < 4.5 else 0.105, verb=0.4)
    place(bass(root, 0.6), start, 0.24, verb=0.03)

# strummed off-beats and percussion, 120 BPM
for i in range(28):
    t = 3.0 + i * 0.25
    if t >= 10.0:
        break
    name = [n for s, n, _ in bars if s <= t + 0.01][-1]
    chord, root = CHORDS[name]
    if i % 2 == 1:                                   # ukulele chick on the off-beat
        for j, m in enumerate(chord[:3]):
            place(uke(m, 0.35), t + j * 0.012, 0.07, 0.35, 0.15)
    if i % 2 == 0:
        place(kick(), t, 0.30 if i % 4 == 0 else 0.20)
        if i % 4 == 2:
            place(bass(root + 7), t, 0.14)
    if i % 4 == 2 and t >= 4.5:
        place(clap(), t, 0.16, -0.1, 0.25)
    if t >= 4.5:
        place(shaker(), t + 0.125, 0.07, -0.4, 0.1)
    place(shaker(), t, 0.045 if i % 2 else 0.028, -0.4, 0.1)

# melody (time, midi note, level)
MEL = [(3.0, 74, 1), (3.25, 78, .8), (3.5, 81, 1), (3.875, 78, .7), (4.0, 79, .8), (4.25, 81, .8),
       (4.5, 83, 1.1), (4.75, 81, .8), (5.0, 79, .9), (5.25, 83, .9), (5.5, 85, 1), (5.75, 81, .8),
       (6.0, 83, .8), (6.167, 85, .7),
       (6.333, 86, 1.2), (6.708, 81, 1.2), (7.0, 78, .7), (7.25, 81, .8), (7.5, 85, .8),
       (7.708, 83, 1.2), (8.083, 86, 1.2), (8.5, 85, .8), (8.75, 83, .8),
       (9.0, 79, .9), (9.25, 83, .9), (9.5, 81, .9), (9.75, 85, .9)]
for t, m, v in MEL:
    place(marimba(m), t, 0.23 * v, 0.12 * np.sin(t * 5), 0.25)
    if t >= 4.5:
        place(marimba(m - 12, 0.6), t + 0.006, 0.07 * v, -0.2, 0.2)

# lift at 4.5: rising air with the sunrise
place(sweep(0.9, 400, 7000, lambda k: np.sin(np.pi * k) ** 2), 4.42, 0.13, verb=0.5)
for i, m in enumerate([67, 71, 74, 79, 83, 86, 91]):
    place(bell(m, 1.0), 4.5 + i * 0.09, 0.045, -0.5 + i * 0.16, 0.6)
# stall lands, bulbs tick on one by one
place(kick(0.3, 110, 45), 5.5, 0.22)
for i in range(14):
    place(bell(93 + [0, 2, 4, 7, 9][i % 5], 0.22), 5.58 + i * 0.07, 0.012, -0.7 + i * 0.108, 0.5)


def hit(t, notes, strength=1.0):
    place(kick(0.35, 160, 50), t, 0.36 * strength)
    place(clap(), t, 0.17 * strength, 0.05, 0.4)
    place(noise(0.7, 5000, 12000) * np.exp(-tt(0.7) * 7), t, 0.07 * strength, 0.15, 0.5)
    for j, m in enumerate(notes):
        place(bell(m, 1.3), t, 0.085 * strength, -0.4 + j * 0.4, 0.45)


hit(6.333, [74, 81, 86])          # Happy
hit(6.708, [78, 81, 90])          # New Year
hit(7.708, [79, 86, 91], 1.05)    # 2027
hit(8.083, [83, 86, 95], 1.1)     # branch sticker
t = tt(0.12)
place(attack(np.sin(2 * np.pi * np.cumsum(420 + 700 * t / .12) / SR) * np.exp(-t * 22), .002), 7.875, 0.22, verb=0.3)

# fireworks crackle, high left / right
for t0, pan in [(6.02, -.75), (6.36, .75), (6.74, .7), (7.0, -.7), (7.25, -.5), (7.45, .6)]:
    place(noise(0.12, 300, 2500) * np.exp(-tt(0.12) * 35), t0, 0.07, pan, 0.6)
    for _ in range(26):
        place(noise(0.012, 2500, 10000) * np.exp(-tt(0.012) * 350), t0 + 0.04 + rng.random() ** 1.6 * 0.5,
              0.015 + rng.random() * 0.04, float(np.clip(pan + rng.uniform(-.25, .25), -1, 1)), 0.5)

# ---------- warm final chord ----------
END = 10.0
for j, m in enumerate([50, 57, 62, 66, 69, 74]):
    place(uke(m, 1.95), END + j * 0.028, 0.11, -0.45 + j * 0.18, 0.4)
for j, m in enumerate([74, 78, 81, 86]):
    place(marimba(m, 1.6), END + 0.06 + j * 0.07, 0.13, -0.3 + j * 0.2, 0.45)
place(pad([50, 57, 62, 66, 69], 1.95, a=0.08, r=1.2), END, 0.20, verb=0.45)
place(pad([62, 66, 69, 74], 1.95, a=0.02, r=1.0) * np.exp(-tt(1.95) * .55), END, 0.22, verb=0.4)
place(bass(38, 1.5), END, 0.28)
place(kick(0.35, 140, 48), END, 0.32)
place(bell(98, 1.4), 10.5, 0.04, 0.3, 0.7)
place(bell(93, 1.2), 10.75, 0.03, -0.3, 0.7)

# ---------- reverb, master ----------
ir_t = tt(1.1)
ir = np.stack([noise(1.1, 250, 6500) * np.exp(-ir_t * 5.5) for _ in range(2)], 1)
ir[: int(0.012 * SR)] = 0
ir /= np.sqrt((ir ** 2).sum(0))
nfft = 1 << 21
wet = np.stack([np.fft.irfft(np.fft.rfft(send[:, c], nfft) * np.fft.rfft(ir[:, c], nfft), nfft)[:N] for c in range(2)], 1)
mix = dry + wet * 0.75
# remove rumble
f = np.fft.rfftfreq(nfft, 1 / SR)
hp = 1 / (1 + (28 / np.maximum(f, 0.1)) ** 4)
mix = np.stack([np.fft.irfft(np.fft.rfft(mix[:, c], nfft) * hp, nfft)[:N] for c in range(2)], 1)
fade = int(0.55 * SR)
mix[-fade:] *= (np.cos(np.linspace(0, np.pi / 2, fade)) ** 2)[:, None]
mix[: int(.01 * SR)] *= np.linspace(0, 1, int(.01 * SR))[:, None]

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "audio.wav")


def limit(x, ceil=0.80):
    """Look-ahead peak limiter."""
    peak = np.abs(x).max(1)
    need = np.minimum(1, ceil / np.maximum(peak, 1e-9))
    w = int(0.004 * SR)
    held = np.min([np.roll(need, s) for s in range(-w, w + 1, 12)], 0)
    g = np.convolve(held, np.ones(w) / w, "same")
    return np.clip(x * g[:, None], -ceil, ceil)


def write(x):
    d = (rng.random(x.shape) - rng.random(x.shape)) / 32767      # TPDF dither
    with wave.open(OUT, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(x + d, -1, 1) * 32767).astype("<i2").tobytes())


def measure():
    r = subprocess.run(["ffmpeg", "-nostats", "-i", OUT, "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    s = r[r.rindex("Summary:"):]
    return float(s.split("I:")[1].split()[0]), float(s.split("Peak:")[1].split()[0])


gain = 0.5 / np.abs(mix).max()
for _ in range(5):
    write(limit(mix * gain))
    I, TP = measure()
    if abs(I + 15) < 0.25:
        break
    gain *= 10 ** ((-15 - I) / 20)
print(f"integrated {I} LUFS, true peak {TP} dBTP")
