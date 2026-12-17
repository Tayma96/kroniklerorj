#!/usr/bin/env python3
"""Efekti kısa ve yumuşak hâle getirir — yalnız numpy + ffmpeg (Aralık 2026 ses dalgası).

  python3 -I scripts/ses/yumusak.py girdi cikti.m4a [--sure 0.8] [--lufs -23] [--tepe -6]
                                    [--alcak 60] [--yuksek 7000] [--sag 120] [--bitrate 80k]

Sıra: yüksek geçiren (--alcak Hz) + alçak geçiren (--yuksek Hz; tiz/metalik payı kırpar) → mono →
baştaki -50 dBFS altı sessizlik atılır (--bas N: tepeden N dB alttaki ilk noktanın 60 ms öncesi) → en çok --sure sn tutulur, son --sag ms yumuşak kısılır, baş 5 ms
açılır → entegre ses yüksekliği --lufs hedefine çekilir ama örnek tepe --tepe dBFS'yi aşamaz (yükseltme
gerekiyorsa tepe sınırı kazanır, sıkıştırma yok) → AAC mono 44,1 kHz.
Çıktıda ölçüm satırı: süre, LUFS, tepe, ağırlık merkezi (Hz), 4 kHz üstü enerji payı.
"""
import argparse
import os
import re
import subprocess
import tempfile

import numpy as np

SR = 44100


def oku(yol, suzgec):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", yol, "-af", suzgec, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                       capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).astype(np.float64)


def yaz_wav(x, yol):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f64le", "-ar", str(SR), "-ac", "1", "-i", "-", yol],
                   input=x.astype(np.float64).tobytes(), check=True)


def lufs(x):
    # 0,4 sn'den kısa seslerde entegre ölçüm blok bulamaz: sessizlikle 1 sn'ye tamamlanır (denetle.py ile aynı fikir)
    y = np.concatenate([x, np.zeros(max(0, SR - len(x)))])
    with tempfile.TemporaryDirectory() as d:
        w = os.path.join(d, "a.wav"); yaz_wav(y, w)
        r = subprocess.run(["ffmpeg", "-nostats", "-i", w, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True)
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr)
    return float(m[-1]) if m else -70.0


def olc(x):
    X = np.abs(np.fft.rfft(x * np.hanning(len(x)))) ** 2
    f = np.fft.rfftfreq(len(x), 1 / SR)
    t = X.sum() or 1.0
    return float((X * f).sum() / t), float(X[f > 4000].sum() / t)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("girdi"); p.add_argument("cikti")
    p.add_argument("--sure", type=float, default=0.8)
    p.add_argument("--lufs", type=float, default=-23.0)
    p.add_argument("--tepe", type=float, default=-6.0)
    p.add_argument("--alcak", type=float, default=60.0)
    p.add_argument("--yuksek", type=float, default=7000.0)
    p.add_argument("--sag", type=float, default=120.0)
    p.add_argument("--bitrate", default="80k")
    p.add_argument("--bas", type=float, default=None, help="tepeden bu kadar dB alttaki ilk noktanın 60 ms öncesinden başla (geç gelen vuruşlu kayıtlar)")
    a = p.parse_args()
    x = oku(a.girdi, f"highpass=f={a.alcak},lowpass=f={a.yuksek}")
    esik = 10 ** (-50 / 20)
    i = int(np.argmax(np.abs(x) > esik)) if np.any(np.abs(x) > esik) else 0
    if a.bas is not None:
        i = max(i, int(np.argmax(np.abs(x) > np.abs(x).max() * 10 ** (-a.bas / 20))) - int(0.06 * SR))
    x = x[max(0, i - int(0.003 * SR)):]
    x = x[: int(a.sure * SR)].copy()
    n_in, n_out = int(0.005 * SR), min(len(x), int(a.sag / 1000 * SR))
    x[:n_in] *= np.linspace(0, 1, n_in)
    x[len(x) - n_out:] *= np.cos(np.linspace(0, np.pi / 2, n_out)) ** 2
    # Sondaki -60 dBFS altı kuyruk atılır
    nz = np.nonzero(np.abs(x) > 10 ** (-60 / 20))[0]
    if len(nz): x = x[: nz[-1] + 1]
    l0 = lufs(x); pk = 20 * np.log10(np.abs(x).max() + 1e-12)
    g = min(a.lufs - l0, a.tepe - pk)
    x *= 10 ** (g / 20)
    with tempfile.TemporaryDirectory() as d:
        w = os.path.join(d, "b.wav"); yaz_wav(x, w)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", w, "-ac", "1", "-ar", str(SR), "-c:a", "aac", "-b:a", a.bitrate, a.cikti], check=True)
    c, hf = olc(x)
    print(f"{os.path.basename(a.cikti)} sure={len(x)/SR:.2f} lufs={lufs(x):.1f} tepe={20*np.log10(np.abs(x).max()+1e-12):.1f} merkez={c:.0f} hf4k={hf:.2f}")


if __name__ == "__main__":
    main()
