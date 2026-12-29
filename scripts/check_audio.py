"""Finds recordings that say something twice or leave something out, without listening.

  <vieneu venv>/bin/python scripts/check_audio.py

Every word gets the length it usually has, learned from all other sentences of the same voice.
A recording that takes much longer than its words need has said a part of them again.
"""
import json, pathlib, re

import numpy as np
import soundfile as sf

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "audio"
LIMIT = 0.17  # seconds too long: something was said twice
SHORT = 0.27  # seconds too short: a part is missing


def active(x, sr):
    """Seconds of sound, without the pauses."""
    n = int(sr * 0.01)
    e = np.sqrt((x[: len(x) // n * n].reshape(-1, n) ** 2).mean(1))
    return float((e > e.max() * 0.05).sum() * 0.01)


def surplus(texts, seconds):
    """How much longer each sentence is than its words, predicted from all the others."""
    words = sorted({w for t in texts for w in t.split()})
    at = {w: i for i, w in enumerate(words)}
    A = np.zeros((len(texts), len(words) + 3))
    for i, t in enumerate(texts):
        for w in t.split():
            A[i, at[w]] += 1
        A[i, -3] = 1
        A[i, -2] = len(t.split())
        A[i, -1] = len(re.sub(r"\s", "", t)) / 4
    y = np.array(seconds)
    ridge = np.eye(A.shape[1]) * 1.5
    ridge[-3:, -3:] *= 0.01
    H = A @ np.linalg.solve(A.T @ A + ridge, A.T)
    return (y - H @ y) / (1 - np.diag(H))


def check():
    manifest = json.loads((ROOT / "src" / "content" / "audio.json").read_text("utf-8"))
    found = []
    for voice in "mf":
        keys = [k for k in manifest if k[0] == voice and " " in k]
        texts = [k[2:].rstrip("?") for k in keys]
        secs = []
        for k in keys:
            x, sr = sf.read(OUT / manifest[k].split("?")[0])
            secs.append(active(x if x.ndim == 1 else x.mean(1), sr))
        found += [(round(float(r), 2), round(s, 2), k) for r, s, k in zip(surplus(texts, secs), secs, keys)]
    return sorted(found, reverse=True)


if __name__ == "__main__":
    rows = check()
    for r, s, k in rows[:12] + rows[-12:]:
        print(f"{r:+.2f} s  {s:.2f} s  {k}{'   <- says something twice?' if r >= LIMIT else '   <- a part is missing?' if r <= -SHORT else ''}")
    print(sum(r >= LIMIT for r, _, _ in rows), "too long,", sum(r <= -SHORT for r, _, _ in rows), "too short, of", len(rows))
