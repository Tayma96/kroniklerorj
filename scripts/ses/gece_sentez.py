#!/usr/bin/env python3
"""Gece işi anının iki sesi, kayıt kullanmadan üretilir (numpy): bekci_adim (dar sokakta yaklaşan üç adım), nefes (tutulup bırakılan soluk).
Kullanım: python3 -I scripts/ses/gece_sentez.py <wav klasörü>   sonra scripts/ses/yumusak.py ile kısılıp m4a olur."""
import subprocess, sys
import numpy as np
SR = 44100; rng = np.random.default_rng(13)


def bant(x, a, b, yum=.35):                             # yumuşak kenarlı bant geçiren
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-6
    return np.fft.irfft(F / (1 + (a / f) ** (2 / yum)) ** .5 / (1 + (f / b) ** (2 / yum)) ** .5, len(x))


def zarf(n, cik, in_): t = np.arange(n) / SR; return (1 - np.exp(-t / cik)) * np.exp(-t / in_)


def yaz(x, yol):
    x = x / np.abs(x).max() * .7; subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f64le", "-ar", str(SR), "-ac", "1", "-i", "-", yol], input=x.tobytes(), check=True)


def adim(guc):                                          # topuk, ardından taban; taşta ince kum sürtmesi
    n = int(.42 * SR); t = np.arange(n) / SR; y = np.zeros(n)
    for g0, a, f0 in ((0, 1.0, 96 + rng.uniform(-6, 6)), (.085 + rng.uniform(0, .02), .55, 128)):
        i = int(g0 * SR); m = n - i; z = np.arange(m) / SR; w = rng.normal(size=m)
        y[i:] += a * (1.1 * np.sin(2 * np.pi * (f0 * z - 60 * z * z)) * zarf(m, .0012, .040) + 1.5 * bant(w, 180, 900) * zarf(m, .0010, .022) + .32 * bant(w, 1500, 4200) * zarf(m, .003, .030))
    y += .16 * bant(rng.normal(size=n), 1800, 5200) * np.exp(-((t - .13) / .045) ** 2)
    return y * guc


n = int(2.3 * SR); kuru = np.zeros(n)
for k, (t0, g) in enumerate(((.04, .50), (.66, .72), (1.27, 1.0))): a = adim(g); i = int(t0 * SR); kuru[i:i + len(a)] += a[: n - i]
m = int(.75 * SR); yanki = bant(rng.normal(size=m), 160, 1900) * np.exp(-np.arange(m) / SR / .16); yanki[: int(.012 * SR)] = 0; yanki /= np.sqrt((yanki ** 2).sum())
N = 1 << 18; islak = np.fft.irfft(np.fft.rfft(kuru, N) * np.fft.rfft(yanki, N), N)[:n]
yaz(bant(kuru, 50, 2600) + .85 * islak, sys.argv[1] + "/bekci_adim.wav")

n = int(1.75 * SR); t = np.arange(n) / SR; w = rng.normal(size=n)   # kısa alış, tutuş, uzun ve titrek veriş
al = np.where((t > .02) & (t < .46), np.sin(np.pi * np.clip((t - .02) / .44, 0, 1)) ** 1.6, 0); ver = np.where(t > .70, np.clip((t - .70) / .10, 0, 1) ** 1.5 * np.exp(-np.clip(t - .82, 0, 9) / .30), 0)
tit = 1 + .10 * np.sin(2 * np.pi * 6.1 * t + 1) + .06 * bant(rng.normal(size=n), 2, 14) * 30
agiz = lambda x, F: sum(g * bant(x, f / 1.35, f * 1.35, .25) for f, g in F)
yaz((.55 * agiz(w, ((1250, .8), (2350, 1.0), (3700, .45))) * al + agiz(w, ((520, 1.0), (1080, .8), (2200, .38))) * ver) * tit, sys.argv[1] + "/nefes.wav")
