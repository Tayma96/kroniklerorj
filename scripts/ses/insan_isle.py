#!/usr/bin/env python3
"""Ham kayıt → mobile/assets/ses/insan/<ad>.m4a (kısa, yumuşak insan sesi ve temas efekti).

  python3 -I scripts/ses/insan_isle.py girdi ad [--sure 1.2] [--bit SN] [--lufs -20] [--bas-esik 34] [--ac 12] [--sag 140]

Baştaki sessizlik tepeden --bas-esik dB alttaki ilk noktanın 25 ms öncesine kadar atılır; --bit kaynakta kesim yeridir.
70 Hz altı ve 7 kHz üstü kırpılır, giriş --ac ms, çıkış --sag ms yumuşar, tepe -6 dBFS'yi aşmaz, AAC 64k mono.
"""
import argparse, os, subprocess, tempfile
import numpy as np
SR = 44100
KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HEDEF = os.path.join(KOK, "mobile", "assets", "ses", "insan")


def oku(yol, suzgec="anull"):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", yol, "-af", suzgec, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).astype(np.float64)


def lufs(x):
    import re
    y = np.concatenate([x, np.zeros(max(0, SR - len(x)))])
    r = subprocess.run(["ffmpeg", "-nostats", "-f", "f64le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", "ebur128", "-f", "null", "-"], input=y.tobytes(), capture_output=True)
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr.decode())
    return float(m[-1]) if m else -70.0


def isle(girdi, ad, sure=1.2, bit=None, hedef=-20.0, bas_esik=34.0, ac=12.0, sag=140.0):
    x = oku(girdi, "highpass=f=70,lowpass=f=7000,lowpass=f=7000")
    if bit: x = x[: int(bit * SR)]
    z = np.abs(x); i = int(np.argmax(z > z.max() * 10 ** (-bas_esik / 20)))
    x = x[max(0, i - int(0.025 * SR)):][: int(sure * SR)].copy()
    a, b = int(ac / 1000 * SR), min(len(x), int(sag / 1000 * SR))
    x[:a] *= np.sin(np.linspace(0, np.pi / 2, a)) ** 2; x[len(x) - b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    nz = np.nonzero(np.abs(x) > 10 ** (-58 / 20))[0]
    if len(nz): x = x[: nz[-1] + 1]
    pk = 20 * np.log10(np.abs(x).max() + 1e-12); x *= 10 ** (min(hedef - lufs(x), -6.3 - pk) / 20)
    os.makedirs(HEDEF, exist_ok=True); yol = os.path.join(HEDEF, ad + ".m4a")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f64le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "aac", "-b:a", "64k", "-map_metadata", "-1", yol], input=x.tobytes(), check=True)
    y = oku(yol); X = np.abs(np.fft.rfft(y * np.hanning(len(y)))) ** 2; f = np.fft.rfftfreq(len(y), 1 / SR)
    return dict(ad=ad, sn=round(len(y) / SR, 2), lufs=round(lufs(y), 1), tepe=round(20 * np.log10(np.abs(y).max()), 1), merkez=int((X * f).sum() / X.sum()), tiz=round(float(X[f > 4000].sum() / X.sum()), 3), kb=round(os.path.getsize(yol) / 1024, 1))


if __name__ == "__main__":
    p = argparse.ArgumentParser(); p.add_argument("girdi"); p.add_argument("ad"); p.add_argument("--sure", type=float, default=1.2); p.add_argument("--bit", type=float)
    p.add_argument("--lufs", type=float, default=-20.0); p.add_argument("--bas-esik", type=float, default=34.0); p.add_argument("--ac", type=float, default=12.0); p.add_argument("--sag", type=float, default=140.0)
    a = p.parse_args(); print(isle(a.girdi, a.ad, a.sure, a.bit, a.lufs, a.bas_esik, a.ac, a.sag))
