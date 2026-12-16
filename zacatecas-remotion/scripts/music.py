# Synthesizes public/music.wav: a warm 100 bpm track with whooshes on every cut.
import numpy as np, wave, os
SR = 48000; DUR = 44.4; N = int(SR * DUR)
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(11)
BPM = 100; B = 60 / BPM; BAR = 4 * B
def nf(m): return 440 * 2 ** ((m - 69) / 12)
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def m(s): return NOTE[s[0]] + 12 * (int(s[1:]) + 1)
def add(sig, start, gain=1.0, pan=0.0, sigR=None):
    i = int(round(start * SR))
    if i >= N or i < 0: return
    a = sig[:N - i] * gain; b = (sigR if sigR is not None else sig)[:N - i] * gain
    L[i:i + len(a)] += a * np.cos((pan + 1) * np.pi / 4) * 1.414
    R[i:i + len(b)] += b * np.sin((pan + 1) * np.pi / 4) * 1.414
def filt(x, lo=0, hi=24000):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); g = np.ones_like(f)
    if hi < 24000: g *= 1 / np.sqrt(1 + (f / hi) ** 4)
    if lo > 0: g *= 1 / np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** 4)
    return np.fft.irfft(X * g, len(x))
def env(n, a, d):
    t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)
def rhodes(freq, dur, tau=0.9):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * freq * t) + 0.25 * np.sin(2 * np.pi * freq * 2 * t) * np.exp(-t / 0.3) + 0.12 * np.sin(2 * np.pi * freq * 7 * t) * np.exp(-t / 0.05)
    s *= 1 + 0.08 * np.sin(2 * np.pi * 4.5 * t)
    return s * env(n, 0.006, tau) * np.minimum(1, (dur - t) / 0.08)
def pluck(freq, dur=0.5, tau=0.15, bright=5):
    n = int(dur * SR); t = np.arange(n) / SR
    return sum((1 / k ** 1.3) * np.sin(2 * np.pi * freq * k * t) * np.exp(-t * k * bright) for k in range(1, 6)) * env(n, 0.003, tau)
def kick():
    n = int(0.35 * SR); t = np.arange(n) / SR
    f = 45 + 80 * np.exp(-t / 0.03); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.14)
def noise(n_s, lo, hi, tau):
    n = int(n_s * SR); return filt(rng.standard_normal(n), lo, hi) * env(n, 0.002, tau)
def whoosh(at, length=0.5, gain=0.09):
    n = int(length * SR); x = np.linspace(0, 1, n); nz = rng.standard_normal(n)
    s = (filt(nz, 300, 1500) * (1 - x) + filt(nz, 1500, 7000) * x) * x ** 2
    tail = filt(rng.standard_normal(int(0.25 * SR)), 1200, 6000) * np.linspace(1, 0, int(0.25 * SR)) ** 2
    add(s, at - length, gain, -0.2); add(tail, at, gain * 0.8, 0.2)

PROG = [['C3', 'E3', 'G3', 'B3'], ['A2', 'C3', 'E3', 'G3'], ['F2', 'A2', 'C3', 'E3'], ['G2', 'B2', 'D3', 'E3']]
ROOT = ['C2', 'A1', 'F1', 'G1']
ARP = [['G4', 'B4', 'E5', 'B4'], ['E4', 'G4', 'C5', 'G4'], ['E4', 'A4', 'C5', 'A4'], ['D4', 'G4', 'B4', 'G4']]
END_BAR = 16  # bars 0-15 groove (0 - 38.4 s), then the outro
for bar in range(END_BAR):
    t0 = bar * BAR; c = bar % 4
    for k, nn in enumerate(PROG[c]): add(rhodes(nf(m(nn)) * 2, BAR, 1.4), t0 + k * 0.012, 0.045, (-0.3, -0.1, 0.1, 0.3)[k])
    if bar >= 2:
        for o in (0, 1.5, 2.5):
            f = nf(m(ROOT[c])); n = int(0.5 * SR); t = np.arange(n) / SR
            add((np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * env(n, 0.006, 0.28), t0 + o * B, 0.26)
    for k in range(8):
        p = pluck(nf(m(ARP[c][k % 4])), 0.5, 0.14, 5)
        add(p, t0 + k * B / 2, 0.05 if bar < 2 else 0.065, (-0.35, 0.35)[k % 2])
    if bar >= 2:
        for beat in range(4):
            add(kick(), t0 + beat * B, 0.45)
            add(noise(0.05, 6000, 14000, 0.012), t0 + beat * B + B / 2, 0.08, 0.3)
            if beat in (1, 3): add(noise(0.12, 1500, 6000, 0.03), t0 + beat * B, 0.11, -0.15)
        for k in range(16): add(noise(0.03, 5000, 12000, 0.008), t0 + k * B / 4, 0.025 + 0.015 * (k % 2 == 0), 0.45)
# Sidechain-like duck on the music under the kick is skipped: kicks are soft.
for cut in (4.8, 9.6, 16.8, 24.0, 31.2, 38.4): whoosh(cut)
# Stats pops in the building scene, count-up ticks on the tickets.
for at in (4.8 + 50 / 30, 4.8 + 62 / 30, 4.8 + 74 / 30): add(pluck(nf(m('C6')), 0.3, 0.06, 7), at, 0.09, 0.1)
for start in (9.6 + 30 / 30, 9.6 + 76 / 30):
    for k in range(10): add(pluck(nf(m(['E6', 'G6'][k % 2])), 0.06, 0.012, 12), start + k * 0.13, 0.03 + 0.003 * k, (-0.2, 0.2)[k % 2])
for start in (9.6 + 46 / 30 + 0.05, 9.6 + 92 / 30 + 0.05):
    for k, nn in enumerate(['G5', 'C6', 'E6']): add(pluck(nf(m(nn)), 0.9, 0.3, 3), start + k * 0.08, 0.07)
# Bars growing in the yield scene: a rising run.
for k, nn in enumerate(['C5', 'E5', 'G5', 'B5', 'C6', 'E6']): add(pluck(nf(m(nn)), 0.6, 0.2, 4), 31.2 + 1.0 + k * 0.25, 0.07, (-0.3, 0.3)[k % 2])
# Outro: a ringing C major 9 and a chime.
for k, nn in enumerate(['C3', 'G3', 'E4', 'B4', 'D5']): add(rhodes(nf(m(nn)), 6.0, 2.5), 38.4 + k * 0.03, 0.07)
add(np.sin(2 * np.pi * nf(m('C2')) * np.arange(int(3 * SR)) / SR) * env(int(3 * SR), 0.005, 0.8), 38.4, 0.3)
for k, nn in enumerate(['C6', 'E6', 'G6', 'C7']): add(pluck(nf(m(nn)), 1.6, 0.6, 2.5), 38.6 + k * 0.12, 0.06, (-0.3, 0.3)[k % 2])
fo = np.ones(N); fi = int(0.05 * SR); fo[:fi] = np.linspace(0, 1, fi)
i0 = int(41.4 * SR); fo[i0:] = np.linspace(1, 0, N - i0) ** 1.4
mx = np.stack([L * fo, R * fo], 1)
mx = np.tanh(mx * 1.3) / np.tanh(1.3)
mx *= 0.89 / np.max(np.abs(mx))
out = os.path.join(os.path.dirname(__file__), '..', 'public', 'music.wav')
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mx * 32767).astype(np.int16).tobytes())
print('ok', mx.shape)
