#!/usr/bin/env python3
"""Ham ortam → dikişsiz döngü: son --gecis sn, başla eşit güçlü karışır. python3 -I ortam_dongu.py girdi cikti.m4a [--lufs -27] [--gecis 1.5]"""
import argparse, subprocess, sys, os
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from insan_isle import lufs, SR


def oku(yol, suzgec):
    k = 2 if a.stereo else 1
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", yol, "-af", suzgec, "-ac", str(k), "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).astype(np.float64).reshape(-1, k)

p = argparse.ArgumentParser(); p.add_argument("girdi"); p.add_argument("cikti"); p.add_argument("--lufs", type=float, default=-27.0); p.add_argument("--gecis", type=float, default=1.5); p.add_argument("--kok", default="9000"); p.add_argument("--stereo", action="store_true")
a = p.parse_args(); x = oku(a.girdi, f"highpass=f=50,lowpass=f={a.kok}"); n = int(a.gecis * SR); t = np.linspace(0, np.pi / 2, n)[:, None]
y = x[: len(x) - n].copy(); y[:n] = x[:n] * np.sin(t) + x[len(x) - n:] * np.cos(t)
y *= 10 ** (min(a.lufs - lufs(y.mean(1)), -3 - 20 * np.log10(np.abs(y).max())) / 20)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f64le", "-ar", str(SR), "-ac", str(y.shape[1]), "-i", "-", "-c:a", "aac", "-b:a", "96k" if a.stereo else "64k", a.cikti], input=y.tobytes(), check=True)
h = SR // 5; r = lambda s: round(float(20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9)), 1)
print(os.path.basename(a.cikti), "sn", round(len(y) / SR, 2), "lufs", round(lufs(y.mean(1)), 1), "bas/son dB", r(y[:h]), r(y[-h:]), "adım", round(float(np.abs(y[0] - y[-1]).max()), 4), "olağan adım", round(float(np.percentile(np.abs(np.diff(y, axis=0)), 99)), 4), "kb", os.path.getsize(a.cikti) // 1024)
