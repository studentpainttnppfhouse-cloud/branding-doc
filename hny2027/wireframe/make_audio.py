#!/usr/bin/env python3
"""Scratch sound cues synthesised from the page's TIMING (JSON on argv[1]); writes argv[2]."""
import json, sys, wave
import numpy as np

T = json.loads(sys.argv[1]); out = sys.argv[2]
SR = 48000
mix = np.zeros(int(SR * T["duration"]))
rs = np.random.RandomState(2027)

def add(at, sig, gain):
    i = int(at * SR); n = min(len(sig), len(mix) - i)
    if n > 0: mix[i:i+n] += sig[:n] * gain

def tt(d): return np.arange(int(d * SR)) / SR
def env(x, a, decay): return np.minimum(x / a, 1) * np.exp(-x * decay)
def sweep(f0, f1, d):
    x = tt(d); f = f0 * (f1 / f0) ** (x / d)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum((d - x) / 0.01, 1)

def thump(f=90, d=0.25): return sweep(f * 1.6, f * 0.6, d) * env(tt(d), 0.005, 16)
def pop(f, d=0.16): return sweep(f * 0.6, f * 1.25, d) * env(tt(d), 0.004, 24)
def whoosh(d=0.6):
    x = tt(d); n = rs.randn(len(x))
    k = np.linspace(0.02, 0.35, len(x)); y = np.empty_like(n); s = 0.0
    for i in range(len(n)):
        s += k[i] * (n[i] - s); y[i] = s
    return y / np.abs(y).max() * np.sin(np.pi * x / d) ** 2
def chime():
    x = tt(1.4)
    y = sum(np.sin(2*np.pi*f*x) * env(np.maximum(x - d, 0), 0.004, 4) * (x >= d)
            for f, d in ((1046.5, 0), (1318.5, 0.07), (1568, 0.14), (2093, 0.21)))
    return y / 3

h = T["hop"]
add(h["jump"], thump(110), 0.28)
add(h["land"], thump(80), 0.45)
add(T["squash"]["start"], sweep(240, 120, 0.22) * env(tt(0.22), 0.05, 8), 0.18)
b = T["burst"]["pop"]
add(b - 0.18, whoosh(0.75), 0.42)
add(b, pop(420, 0.22), 0.45)
add(b, thump(70, 0.4), 0.4)
add(T["hero"]["pop"], pop(620, 0.22), 0.40)
add(T["hero"]["land"], thump(85), 0.35)
add(T["reveal"]["wipe"], whoosh(0.7), 0.2)
fps = T["fps"]
for key, f in (("Happy", 520), ("New", 660), ("20", 880)):
    keys = T["title"][key]
    add(keys[1][0] / fps - 0.08, pop(f, 0.2), 0.40)
add(T["branch"]["pop"], chime(), 0.30)

mix *= 0.5 / np.abs(mix).max()          # peak about -6 dBFS
pcm = (mix * 32767).astype("<i2")
with wave.open(out, "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
