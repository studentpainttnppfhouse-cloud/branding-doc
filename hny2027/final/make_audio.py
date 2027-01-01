"""Synthesises audio.wav (17.0 s, 48 kHz stereo 16-bit) with numpy only. Original tune, no samples.

F major, 132 BPM, light swing, bar 1 on the sunrise lift (4.5 s). Title and sticker hits fall on
beats 4, 5, 7 and 8 (6.333, 6.80, 7.71, 8.083; within 30 ms). Lead: ranat-like
mallet doubled by whistle and glockenspiel. The chord on beat 14 (10.86 s) carries into a 5 s
order-screen ending: upward whoosh, phone rings, UI taps, and a V-I close at 16.20 s.
"""
import os
import subprocess
import wave

import numpy as np

SR, DUR = 48000, 17.0
N = int(SR * DUR)
BPM = 132.0
BEAT = 60 / BPM
LIFT = 4.5
SWING = 0.56                      # position of the off-beat eighth inside the beat
MAP_B = [0, 4, 5, 7, 8, 14]
MAP_T = [LIFT, 6.333, 6.795, 7.705, 8.11, LIFT + 14 * BEAT]
rng = np.random.default_rng(5271)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "audio.wav")

BUSES = ("lead", "band", "fx", "ring")
dry = {b: np.zeros((N, 2)) for b in BUSES}
send = {b: np.zeros((N, 2)) for b in BUSES}

NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"]


def midi(name):
    return NAMES.index(name[:-1]) + 12 * (int(name[-1]) + 1)


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def tt(d):
    return np.arange(int(d * SR)) / SR


def bt(b):
    """Beat number (0 = lift) to seconds, with swung off-beats. The tempo breathes slightly
    through bar 2 so that the whole band lands on the title and sticker hits."""
    i = np.floor(b + 1e-9)
    f = b - i
    if abs(f - 0.5) < 1e-6:
        f = SWING
    x = i + f
    if x < 0:
        return LIFT + x * BEAT
    if x > 14:
        return MAP_T[-1] + (x - 14) * BEAT
    return float(np.interp(x, MAP_B, MAP_T))


def human(t, ms=6):
    return max(0.0, t + rng.normal(0, ms / 2000))


def place(bus, sig, t, gain=1.0, pan=0.0, verb=0.12):
    i = int(round(t * SR))
    if i >= N:
        return
    s = sig[: N - i].copy()
    f = min(len(s), int(0.006 * SR))
    s[-f:] *= np.linspace(1, 0, f)
    a = (pan + 1) * np.pi / 4
    st = np.stack([s * np.cos(a), s * np.sin(a)], 1) * gain * 1.414
    dry[bus][i:i + len(s)] += st
    send[bus][i:i + len(s)] += st * verb


def attack(x, a=0.003):
    return x * np.minimum(1, np.arange(len(x)) / (a * SR))


def noise(d, lo=20, hi=20000):
    n = int(d * SR)
    X = np.fft.rfft(rng.standard_normal(n))
    f = np.fft.rfftfreq(n, 1 / SR)
    X *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
    y = np.fft.irfft(X, n)
    return y / (np.abs(y).max() + 1e-9)


# ---------- instruments ----------
def modal(m, d, modes, click=0.0):
    t, f = tt(d), hz(m)
    x = np.zeros_like(t)
    for ratio, amp, decay in modes:
        if f * ratio < 5600:                      # nothing ringing up in the harsh region
            x += amp * np.sin(2 * np.pi * f * ratio * t) * np.exp(-t * decay)
    if click:
        x += click * noise(d, 800, 3500) * np.exp(-t * 300)
    return attack(x, 0.0025)


def mallet(m, d=0.8, vel=1.0):
    """Soft wooden bar (ranat / marimba): harder strikes bring up the upper modes."""
    return modal(m, d, [(1, 1, 5.5), (2.0, 0.07, 11), (3.93, 0.28 * vel, 20),
                        (9.6, 0.07 * vel, 55)], click=0.10 * vel)


def glock(m, d=1.2):
    return modal(m, d, [(1, 1, 4.2), (2.76, 0.22, 11), (5.4, 0.08, 22)])


def ching(d=0.7):
    t = tt(d)
    x = sum(a * np.sin(2 * np.pi * f * t + p) * np.exp(-t * k) for f, a, k, p in
            [(2637, 1, 8, 0), (2651, .8, 8, 1), (3920, .55, 11, 2), (5274, .3, 16, 3)])
    return attack(x, 0.001) / 2.2


def whistle(m, d, scoop=0.6):
    t = tt(d)
    vib = 0.18 * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - 0.12) / 0.15, 0, 1)
    semis = m - scoop * np.exp(-t * 40) + vib
    ph = 2 * np.pi * np.cumsum(hz(semis)) / SR
    x = np.sin(ph) + 0.06 * np.sin(2 * ph) + 0.035 * noise(d, hz(m) * 0.9, hz(m) * 1.15)
    return x * np.minimum(1, t / 0.028) * np.clip((d - t) / 0.06, 0, 1)


def pluck(m, d=0.9, bright=0.5, decay=2.6):
    """Karplus-Strong string with fractional-delay tuning."""
    period = SR / hz(m)
    p = int(period)
    a = period - p
    n = int(d * SR)
    y = np.zeros(n + 2 * p + 2)
    burst = rng.uniform(-1, 1, p + 1)
    k = 3 + int(8 * (1 - bright))
    burst = np.convolve(burst, np.ones(k) / k, "same")
    y[1:p + 2] = burst - burst.mean()
    for i in range(p + 2, n + p + 2, p):
        y[i:i + p] = 0.996 * ((1 - a) * y[i - p:i] + a * y[i - p - 1:i - 1])
    x = y[1:n + 1]
    x = x / (np.abs(x[: 2 * p]).max() + 1e-9)
    return attack(x * np.exp(-tt(d)[:n] * decay), 0.002)


def bass(m, d=0.5):
    t, f = tt(d), hz(m)
    x = (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) * np.exp(-t * 8)
         + 0.12 * np.sin(6 * np.pi * f * t) * np.exp(-t * 14))
    return attack(x * np.exp(-t * 4.2), 0.008) * np.clip((d - t) / 0.05, 0, 1)


def shaker():
    t = tt(0.085)
    return noise(0.085, 4500, 8500) * np.minimum(1, t / 0.016) * np.exp(-t * 48)


def clap():
    t = tt(0.2)
    env = sum(np.exp(-np.maximum(t - o, 0) * 60) * (t >= o) for o in (0, 0.009, 0.019, 0.028))
    env += 0.5 * np.exp(-t * 22)
    return noise(0.2, 800, 3800) * env * 0.45


def thud(d=0.25, f0=150, f1=70, k=18):
    t = tt(d)
    ph = 2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t * 35)) / SR
    return attack(np.sin(ph) * np.exp(-t * k), 0.002)


# ---------- harmony and melody ----------
CHORDS = {                       # ukulele voicings (low to high), bass root
    "F":    (["C4", "F4", "A4", "C5"], "F2"),
    "Dm":   (["D4", "F4", "A4", "D5"], "D2"),
    "Bb":   (["D4", "F4", "Bb4", "D5"], "Bb1"),
    "C":    (["C4", "E4", "G4", "C5"], "C2"),
    "F6/9": (["C4", "F4", "A4", "D5", "G5"], "F2"),
}
# (start beat, end beat, chord); negative beats are the pick-up before the sunrise
PROG = [(-3, -1, "Bb"), (-1, 0, "C"), (0, 2, "F"), (2, 4, "Dm"), (4, 6, "Bb"), (6, 8, "C"),
        (8, 10, "F"), (10, 12, "Dm"), (12, 13, "Bb"), (13, 14, "C"), (14, 20, "F6/9"),
        (20, 22, "Bb"), (22, 23, "C"), (23, 25, "F"), (25, 25.7, "C"), (25.7, 29, "F6/9")]
# (beat, note, length in beats, velocity, on a picture hit)
CALL = [(0, "C5", .5, .75, None), (.5, "D5", .5, .65, None), (1, "F5", .5, .9, None),
        (1.5, "F5", .5, .6, None), (2, "A5", .5, .95, None), (2.5, "G5", .5, .7, None),
        (3, "F5", .5, .8, None), (3.5, "D5", .5, .65, None),
        (4, "D5", 1, 1.0, True), (5, "F5", .5, 1.0, True), (5.5, "F5", .5, .6, None),
        (6, "G5", .5, .8, None), (6.5, "A5", .5, .7, None), (7, "C6", 1, 1.05, True),
        (8, "A5", 1, 1.1, True)]
ANSWER = [(9, "C6", .5, .9, None), (9.5, "A5", .5, .7, None), (10, "F5", .5, .85, None),
          (10.5, "G5", .5, .65, None), (11, "A5", 1, .9, None), (12, "D5", .5, .8, None),
          (12.5, "F5", .5, .7, None), (13, "G5", .5, .9, None), (13.5, "A5", .5, .7, None),
          (14, "F5", 2.4, .95, None)]


# order screen: a fresh answer to the hook, sparse under the phone rings
OUTRO = [(16, "C5", .5, .6, None), (17, "F5", 1, .7, None),
         (18, "A5", 1.5, .65, None), (20, "D5", .5, .8, None), (20.5, "F5", .5, .7, None),
         (21, "F5", .5, .8, None), (21.5, "G5", .5, .7, None), (22, "G5", .5, .9, None),
         (22.5, "A5", .5, .75, None), (23, "C6", 1, .7, None), (24, "A5", .5, .65, None),
         (24.5, "F5", .5, .65, None), (25, "G5", .5, .85, None)]


def chord_at(b):
    return next(c for s, e, c in PROG if s <= b < e)


def check_harmony():
    bad = []
    for b, n, ln, _, _ in CALL + ANSWER + OUTRO:
        if abs(b - round(b)) < 1e-6:
            c = chord_at(b)
            tones = {midi(x) % 12 for x in CHORDS[c][0]} | {midi(CHORDS[c][1]) % 12}
            if midi(n) % 12 not in tones:
                bad.append((b, n, c))
    assert not bad, f"melody clashes on strong beats: {bad}"


check_harmony()

# ---------- night: sparse, curious mallet ----------
for t, n, v in [(0.12, "C5", .6), (0.55, "A4", .45), (0.80, "D5", .5), (1.62, "G5", .55), (1.80, "A5", .4)]:
    place("lead", mallet(midi(n), 1.1, v * .8), t, 0.15 * v + 0.05, rng.uniform(-.35, .35), 0.35)
for n, pan in (("F3", -.4), ("C4", .4)):                     # soft night bed
    t = tt(2.6)
    f = hz(midi(n))
    x = (np.sin(2 * np.pi * f * t) + np.sin(2 * np.pi * (f + .7) * t)) * np.minimum(1, t / .7) * np.clip((2.6 - t) / .8, 0, 1)
    place("band", x, 0.0, 0.012, pan, 0.3)
for i, n in enumerate(["C5", "D5", "F5", "G5", "A5"]):       # little climb after the lid pop
    place("lead", mallet(midi(n), .6, .5), 2.28 + i * 0.135, 0.07 + 0.012 * i, -.3 + .15 * i, 0.3)

# ---------- bird entry at 3.0 ----------
for i, n in enumerate(["F5", "A5", "C6", "F6"]):
    place("lead", glock(midi(n), 1.2), 3.0 + i * 0.045, 0.10, -.3 + .2 * i, 0.3)
    place("lead", mallet(midi(n) - 12, .8, .9), 3.0 + i * 0.045, 0.12, -.2 + .12 * i, 0.2)
for t, n, d in [(3.17, "C6", .2), (3.38, "D6", .14), (bt(-2), "F6", .36)]:
    place("lead", whistle(midi(n), d, 1.5), t, 0.06, .18, 0.25)
for b, n in [(-1.5, "C5"), (-1, "E5"), (-.5, "G5")]:         # lead-in to the lift
    place("lead", mallet(midi(n), .6, .7), human(bt(b)), 0.17, 0, 0.2)


# ---------- ukulele ----------
def strum(b, name, vel, down=True, d=0.7, t=None):
    notes = CHORDS[name][0] if down else CHORDS[name][0][::-1]
    t0 = human(bt(b) if t is None else t, 7)
    for j, n in enumerate(notes):
        place("band", pluck(midi(n), d, 0.35 + 0.25 * vel, 3.4 if d < 1 else 1.9),
              t0 + j * (0.011 if down else 0.007), 0.085 * vel * rng.uniform(.9, 1.1),
              -0.5 + 0.08 * j, 0.14)


for b in (-3, -2, -1):
    strum(b, chord_at(b), 0.6 + 0.08 * (b + 3))
for bar in range(3):                                         # island strum: D . D U . U D U
    for off, down, v in [(0, True, 1.0), (1, True, .8), (1.5, False, .6), (2.5, False, .65),
                         (3, True, .85), (3.5, False, .6)]:
        b = bar * 4 + off
        strum(b, chord_at(b), v, down, 0.6)
    strum(bar * 4 + 2, chord_at(bar * 4 + 2), 0.75)          # make each chord change clear
strum(12, "Bb", 1.0)
strum(13, "C", 0.9)
strum(13.5, "C", 0.6, False, 0.3)
strum(14, "F6/9", 1.25, d=1.15)

# ---------- bass ----------
for s, e, c in PROG:
    if 0 <= s < 14:
        root = midi(CHORDS[c][1])
        root += 12 if root < midi("C2") else 0
        place("band", bass(root, BEAT * 1.2), human(bt(s), 4), 0.23, 0, 0.02)
        if e - s == 2:
            place("band", bass(root + 7, BEAT * .45), human(bt(s + 1.5), 4), 0.14, 0, 0.02)
place("band", bass(midi("F2"), 1.1), bt(14), 0.24, 0, 0.05)
place("band", thud(0.35, 120, 55, 12), bt(14), 0.16, 0, 0.1)

# ---------- shaker, claps, soft pulse, ching ----------
for i in range(-4, 28):                                      # eighths, building into the lift
    b = i / 2
    g = 0.022 if b < 0 else (0.045 if i % 2 else 0.03)
    place("band", shaker(), human(bt(b), 5), g * rng.uniform(.8, 1.15), 0.42, 0.08)
for b in range(0, 14):
    if b % 2:
        place("band", clap(), human(bt(b), 6), 0.085 * rng.uniform(.85, 1.1), -0.18, 0.22)
    else:
        place("band", thud(0.2, 110, 58, 20), bt(b), 0.13, 0, 0.03)
for b in (0, 2, 10, 12):
    place("band", ching(0.5), human(bt(b)), 0.022, 0.5, 0.3)

# ---------- hook ----------
for phrase, is_answer in ((CALL, False), (ANSWER, True)):
    for b, n, ln, v, cue in phrase:
        t = bt(b) if cue else human(bt(b), 8)
        m, v2 = midi(n), v * rng.uniform(.93, 1.07)
        place("lead", mallet(m, 1.4 if b == 14 else 0.75, v2), t, 0.25 * v2, -0.12, 0.16)
        if ln >= 1 and b < 14:                               # ranat roll on held notes
            for k in (1, 2, 3):
                place("lead", mallet(m, .4, .4), t + k * BEAT / 4, 0.075 - .012 * k, -0.12, 0.16)
        # whistle sings the hook: long notes alone, short runs joined
        place("lead", whistle(m, min(ln * BEAT * 0.92, 1.15), 0.6 if ln >= 1 else 0.3), t + 0.006,
              0.052 * v2 * (1.15 if is_answer else 1.0), 0.16, 0.2)
for t, n in [(6.333, "D6"), (6.80, "F6"), (7.71, "C6"), (8.095, "A6")]:      # picture accents
    place("lead", glock(midi(n), 1.0), t, 0.075, 0.28, 0.3)
    place("band", clap(), t, 0.065, 0.1, 0.25)
    place("band", ching(0.6), t, 0.032 if t < 8 else 0.055, -0.35, 0.3)

# ---------- final chord sparkle ----------
END = bt(14)
for j, n in enumerate(["F4", "A4", "C5", "F5"]):
    place("lead", mallet(midi(n), 1.15, .6), END + 0.05 * j, 0.09, -.35 + .22 * j, 0.25)
for j, n in enumerate(["F6", "G6", "A6", "C7", "F7"]):
    place("lead", glock(midi(n), 0.9), END + 0.03 + 0.075 * j, 0.052 - 0.005 * j, -.5 + .25 * j, 0.4)
place("band", ching(1.0), END, 0.06, 0.25, 0.4)
place("band", ching(0.7), 11.22, 0.022, -0.35, 0.4)

# ---------- effects, under the music ----------
for t, f in ((1.12, 150), (1.40, 135)):                      # cup thumps
    place("fx", thud(0.25, f * 1.4, f * .55, 22), t, 0.18, -.1, 0.12)
    place("fx", noise(0.06, 300, 1800) * np.exp(-tt(0.06) * 90), t, 0.07, -.1, 0.12)

t = tt(0.16)                                                 # lid pop + whoosh
place("fx", attack(np.sin(2 * np.pi * np.cumsum(320 + 900 * (1 - np.exp(-t * 45))) / SR) * np.exp(-t * 32), .001),
      2.0, 0.20, 0, 0.25)
w = tt(0.7)
place("fx", noise(0.7, 500, 3500) * np.minimum(1, w / .09) * np.exp(-w * 5.5), 2.0, 0.09, 0, 0.3)

t = tt(0.55)                                                 # bird boing
fb = 230 + 170 * (1 - np.exp(-t * 14)) + 70 * np.sin(2 * np.pi * 13 * t) * np.exp(-t * 6)
ph = 2 * np.pi * np.cumsum(fb) / SR
place("fx", attack((np.sin(ph) + .25 * np.sin(2 * ph)) * np.exp(-t * 7), .004), 3.0, 0.085, .15, 0.15)

place("fx", thud(0.22, 120, 62, 20), 4.46, 0.17, 0, 0.1)     # soft landing
place("fx", noise(0.12, 200, 1200) * np.exp(-tt(0.12) * 35), 4.46, 0.07, 0, 0.15)

# pouring: trickle noise plus bubbles whose pitch climbs as the cup fills
P0, P1 = 4.75, 7.60
w = tt(P1 - P0)
env = np.minimum(1, w / .15) * np.clip((P1 - P0 - w) / .2, 0, 1)
u = w / (P1 - P0)
trickle = noise(P1 - P0, 600, 1500) * (1 - u) + noise(P1 - P0, 1400, 3200) * u
place("fx", trickle * env * (0.8 + 0.2 * np.sin(2 * np.pi * 7.3 * w)), P0, 0.031, -.05, 0.1)
for t0 in np.arange(P0, P1 - .06, 0.034):
    u = (t0 - P0) / (P1 - P0)
    f = 380 * 2.9 ** u * rng.uniform(.9, 1.12)
    t = tt(0.05)
    x = np.sin(2 * np.pi * np.cumsum(f * (1 + t * 5)) / SR) * np.sin(np.pi * t / .05) ** 2
    surge = 1.5 if min(abs(t0 - c) for c in (6.333, 6.80)) < .08 else 1.0
    place("fx", x, t0 + rng.uniform(0, .012), 0.02 * surge * rng.uniform(.6, 1.2), rng.uniform(-.25, .15), 0.1)

# whipped cream: soft airy whoosh spiralling upward, small pop at the peak
d = 0.85
w = tt(d)
u = w / d
x = (noise(d, 500, 1600) * (1 - u) + noise(d, 1500, 4200) * u) * np.sin(np.pi * u) ** 0.8
x *= 0.8 + 0.2 * np.sin(2 * np.pi * np.cumsum(5 + 6 * u) / SR)
place("fx", x, 7.65, 0.085, 0, 0.2)
t = tt(0.1)
place("fx", attack(np.sin(2 * np.pi * np.cumsum(500 + 2500 * t) / SR) * np.exp(-t * 40)), 8.50, 0.05, 0, 0.2)

for t0 in np.sort(np.r_[8.60, rng.uniform(8.62, 9.6, 17)]):  # chocolate chips: tiny tinkles
    f = rng.uniform(3000, 5200)
    t = tt(0.06)
    x = attack(np.sin(2 * np.pi * f * t) * np.exp(-t * 110), .001)
    place("fx", x, t0, rng.uniform(.024, .046), rng.uniform(-.4, .4), 0.25)


# ---------- order screen (11.0 - 17.0 s) ----------
# The random state is restored afterwards, so everything before this section is unaffected.
saved_state = rng.bit_generator.state

for b, n, ln, v, _ in OUTRO:
    t, m = human(bt(b), 7), midi(n)
    place("lead", mallet(m, 0.75, v), t, 0.22 * v, -0.12, 0.18)
    place("lead", whistle(m, ln * BEAT * 0.9, 0.5), t + 0.006, 0.042 * v, 0.16, 0.22)

for nn, pan in (("F3", -.5), ("C4", .5), ("A4", -.2), ("D5", .2)):      # the chord carries upward
    t = tt(2.3)
    f = hz(midi(nn))
    x = (np.sin(2 * np.pi * f * t) + np.sin(2 * np.pi * (f + .8) * t))
    x *= np.minimum(1, t / .4) * np.clip((2.3 - t) / 1.1, 0, 1)
    place("band", x, 10.9, 0.011, pan, 0.35)

for b in (16, 17):                                           # groove creeps back
    strum(b, "F6/9", 0.35 + 0.1 * (b - 16))
for b in (18, 19, 20, 21, 22, 23, 24, 25):
    strum(b, chord_at(b), 0.6, True, 0.6)
    strum(b + .5, chord_at(b), 0.4, False, 0.4)
for i in range(32, 51):
    b = i / 2
    place("band", shaker(), human(bt(b), 5), (0.022 if i % 2 else 0.015) + (0.01 if b >= 18 else 0), 0.42, 0.08)
for b in range(18, 26):
    if b % 2:
        place("band", clap(), human(bt(b), 6), 0.05, -0.18, 0.22)
    else:
        place("band", thud(0.2, 110, 58, 20), bt(b), 0.10, 0, 0.03)
for s0, e, root in [(18, 20, "F2"), (20, 22, "Bb1"), (22, 23, "C2"), (23, 25, "F2"), (25, 25.7, "C2")]:
    r = midi(root) + (12 if midi(root) < midi("C2") else 0)
    place("band", bass(r, BEAT * 1.2), bt(s0), 0.19, 0, 0.02)
    if e - s0 == 2:
        place("band", bass(r + 7, BEAT * .45), bt(s0 + 1.5), 0.11, 0, 0.02)

# floating up to the sky: airy whoosh whose colour rises
d = 1.05
w = tt(d)
u = w / d
x = (noise(d, 350, 900) * np.clip(1 - 2 * u, 0, 1) + noise(d, 900, 2400) * (1 - np.abs(2 * u - 1))
     + noise(d, 2400, 6000) * np.clip(2 * u - 1, 0, 1))
x *= np.sin(np.pi * u ** 0.8) ** 1.5
place("fx", x, 11.0, 0.10, 0, 0.35)


def pop(t0, f0, f1, gain, pan=0.0):
    t = tt(0.16)
    ph = 2 * np.pi * np.cumsum(f0 + (f1 - f0) * (1 - np.exp(-t * 50))) / SR
    place("fx", attack(np.sin(ph) * np.exp(-t * 34), .001), t0, gain, pan, 0.2)


def tap(t0, note, gain=1.0, pan=0.0):
    """Crisp, soft tab-bar click: a tiny tick over a short pitched body."""
    t = tt(0.09)
    x = np.sin(2 * np.pi * hz(midi(note)) * t) * np.exp(-t * 75) + 0.7 * noise(0.09, 1800, 4800) * np.exp(-t * 420)
    place("fx", attack(x, .0008), t0, 0.13 * gain, pan, 0.07)


def slide(t0, lo, hi, pan):
    t = tt(0.14)
    u = t / 0.14
    x = (noise(0.14, lo, lo * 2) * (1 - u) + noise(0.14, hi, hi * 1.8) * u) * np.sin(np.pi * u) ** 1.5
    place("fx", x, t0, 0.055, pan, 0.1)


pop(12.10, 260, 900, 0.26)                                   # headline
pop(12.45, 420, 1400, 0.19, -0.2)                            # phone appears


def ringer(d=0.30):
    """Telephone trill: A5 and C6 (both in the F chord) alternating 22 times a second."""
    t = tt(d)
    sw = 0.5 + 0.5 * np.tanh(4 * np.sin(2 * np.pi * 22 * t))
    ph = 2 * np.pi * np.cumsum(hz(midi("A5")) * (1 - sw) + hz(midi("C6")) * sw) / SR
    x = np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.18 * np.sin(3 * ph)
    return x * np.minimum(1, t / .006) * np.clip((d - t) / .03, 0, 1)


RINGS = ((12.60, 13.35), (14.95, 15.70))
for a, _ in RINGS:
    for off in (0.0, 0.45):                                  # "ring - ring"
        place("ring", ringer(), a + off, 0.095, 0.05, 0.1)

for t0, note, pan in ((13.50, "C6", -.25), (13.95, "F6", .25)):      # number bars
    slide(t0 - 0.12, 600 if note == "C6" else 900, 2000 if note == "C6" else 3000, pan)
    tap(t0, note, 1.0, pan)

slide(14.38, 900, 3200, 0.0)                                 # ribbon swish + ding
for nn, g, pan in (("G6", 0.085, -.15), ("C7", 0.065, .2)):
    place("fx", glock(midi(nn), 1.0), 14.50, g, pan, 0.3)

tap(15.85, "G5", 1.2)                                        # call button
place("fx", glock(midi("G6"), 0.25), 15.90, 0.06, 0, 0.15)
place("fx", glock(midi("C7"), 0.45), 15.99, 0.07, 0, 0.2)

LAST = 16.20                                                 # warm last chord and sparkle
for j, nn in enumerate(["F4", "A4", "C5", "D5", "G5"]):
    place("band", pluck(midi(nn), 0.8, 0.6, 2.6), LAST + 0.012 * j, 0.09, -.4 + .2 * j, 0.25)
for j, nn in enumerate(["F5", "A5", "C6"]):
    place("lead", mallet(midi(nn), 0.8, .7), LAST + 0.02 * j, 0.14, -.25 + .25 * j, 0.25)
for j, nn in enumerate(["F6", "A6", "C7", "F7"]):
    place("lead", glock(midi(nn), 0.6), LAST + 0.05 + 0.065 * j, 0.05 - .006 * j, -.45 + .3 * j, 0.4)
place("band", bass(midi("F2"), 0.75), LAST, 0.22, 0, 0.05)
place("band", thud(0.35, 120, 55, 12), LAST, 0.14, 0, 0.1)
place("band", ching(0.75), LAST, 0.05, 0.25, 0.4)

rng.bit_generator.state = saved_state

# ---------- reverb, master ----------
def reverb_ir():
    t = tt(0.9)
    ir = np.stack([noise(0.9, 300, 5000) * np.exp(-t * 7.5) for _ in range(2)], 1)
    ir[: int(0.014 * SR)] = 0
    return ir / np.sqrt((ir ** 2).sum(0))


IR = reverb_ir()
NFFT = 1 << 20
f = np.fft.rfftfreq(NFFT, 1 / SR)
# rumble high-pass and a gentle top-end roll-off
EQ = 1 / (1 + (35 / np.maximum(f, 0.1)) ** 4) / np.sqrt(1 + (f / 13000) ** 4)
IRF = np.fft.rfft(IR, NFFT, axis=0)
fade = np.ones(N)
i0, i1 = int(16.35 * SR), int(16.95 * SR)
fade[i0:i1] = np.cos(np.linspace(0, np.pi / 2, i1 - i0)) ** 2
fade[i1:] = 0
fade[: int(.005 * SR)] *= np.linspace(0, 1, int(.005 * SR))


def render(bus):
    wet = np.fft.irfft(np.fft.rfft(send[bus], NFFT, axis=0) * IRF, NFFT, axis=0)[:N]
    x = dry[bus] + wet * 0.7
    x = np.fft.irfft(np.fft.rfft(x, NFFT, axis=0) * EQ[:, None], NFFT, axis=0)[:N]
    return x * fade[:, None]


STEMS = {b: render(b) for b in BUSES}
duck = np.ones(N)                                            # music dips 4 dB under each ring
tl = np.arange(N) / SR
for a, b in RINGS:
    duck = np.minimum(duck, np.interp(tl, [a - .05, a, b, b + .12], [1, 10 ** (-4 / 20), 10 ** (-4 / 20), 1]))
for k in ("lead", "band"):
    STEMS[k] *= duck[:, None]
mix = sum(STEMS.values())


def limit(x, ceil=0.80):
    """Look-ahead peak limiter."""
    need = np.minimum(1, ceil / np.maximum(np.abs(x).max(1), 1e-9))
    w = int(0.004 * SR)
    held = np.min([np.roll(need, s) for s in range(-w, w + 1, 12)], 0)
    g = np.convolve(held, np.ones(w) / w, "same")
    return np.clip(x * g[:, None], -ceil, ceil)


def write(x):
    d = (rng.random(x.shape) - rng.random(x.shape)) / 32767      # TPDF dither
    d[i1:] = 0
    with wave.open(OUT, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(np.round(np.clip(x + d, -1, 1) * 32767).astype("<i2").tobytes())


def measure():
    r = subprocess.run(["ffmpeg", "-nostats", "-i", OUT, "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    s = r[r.rindex("Summary:"):]
    return float(s.split("I:")[1].split()[0]), float(s.split("Peak:")[1].split()[0])


gain = 0.5 / np.abs(mix).max()
for _ in range(6):
    write(limit(mix * gain))
    I, TP = measure()
    if abs(I + 15) < 0.2:
        break
    gain *= 10 ** ((-15 - I) / 20)
print(f"integrated {I} LUFS, true peak {TP} dBTP")
