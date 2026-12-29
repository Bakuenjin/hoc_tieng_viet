"""Creates the course recordings with VieNeu-TTS v3 Turbo, locally.

Makes several takes per text and keeps the best one: one clean utterance,
a calm pace and, for single words, a pitch curve that fits the written tone.

  npx tsx scripts/audio-list.ts > .audio-work/list.json
  <vieneu venv>/bin/python scripts/make_audio.py --shard 0/4   (one per shard)
  <vieneu venv>/bin/python scripts/make_audio.py --collect

  <vieneu venv>/bin/python scripts/make_audio.py --redo

Existing files are kept, so only new texts are recorded. Delete a file to redo it.
--redo records again whatever takes much longer or shorter than its words need: a part was said twice, or is missing.
"""
import argparse, hashlib, json, os, pathlib, sys, unicodedata

import numpy as np
import soundfile as sf

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "audio"
WORK = ROOT / ".audio-work"
MANIFEST = ROOT / "src" / "content" / "audio.json"
VOICES = {"m": "Hải Đăng", "f": "Ngọc Huyền"}
SR = 48000
FRAME = 960  # 20 ms
MARKS = {"\u0300": "huyen", "\u0301": "sac", "\u0309": "hoi", "\u0303": "nga", "\u0323": "nang"}


def filename(key):
    return hashlib.sha1(key.encode("utf-8")).hexdigest()[:14] + ".mp3"


def tone(word):
    for ch in unicodedata.normalize("NFD", word):
        if ch in MARKS:
            return MARKS[ch]
    return "ngang"


def energy(x):
    n = len(x) // FRAME
    return np.sqrt((x[: n * FRAME].reshape(n, FRAME) ** 2).mean(1))


def bursts(e):
    """Start and end frame of each stretch of sound, split at pauses of 0.16 s or more."""
    on = np.where(e > e.max() * 0.04)[0]
    parts = np.split(on, np.where(np.diff(on) > 8)[0] + 1)
    return [(p[0], p[-1] + 1) for p in parts if len(p) >= 2]


def contour(x, start, end):
    """Pitch in semitones relative to its median, or None if too little is voiced."""
    import librosa

    seg = x[start * FRAME : end * FRAME].astype(np.float32)
    if len(seg) < 4096:
        seg = np.pad(seg, (0, 4096 - len(seg)))
    f = librosa.yin(seg, fmin=70, fmax=420, sr=SR, frame_length=2048, hop_length=480)
    e = np.array([np.sqrt((seg[max(0, i * 480 - 480) : i * 480 + 480] ** 2).mean()) for i in range(len(f))])
    f = f[(e > e.max() * 0.12) & (f > 75) & (f < 410)]
    if len(f) < 6:
        return None
    s = 12 * np.log2(f / np.median(f))
    s = s[np.abs(s) < 8]
    return s if len(s) >= 6 else None


def tone_error(kind, s):
    """0 when the pitch moves the way this tone should, otherwise how far off it is in semitones."""
    k = max(2, len(s) // 3)
    move = float(np.median(s[-k:]) - np.median(s[:k]))
    if kind == "ngang":
        return max(0.0, move - 1.5, -3.0 - move)
    if kind == "huyen":
        return max(0.0, move + 1.0)
    if kind in ("sac", "nga"):
        return max(0.0, 1.5 - move)
    if kind == "hoi":
        return max(0.0, 2.0 - float(np.median(s[:k]) - s.min()))
    return max(0.0, move - 0.5)  # nang


def cut_repeat(x, text):
    """The model sometimes says a short text twice. Keeps the first time only."""
    b = bursts(energy(x))
    want = max(1, sum(text.count(c) for c in ".!?,") if " " in text else 1)
    if len(b) != 2 * want:
        return x
    first, second = b[:want], b[want:]
    a, c = (sum(q - p for p, q in part) for part in (first, second))
    if not 0.6 < a / c < 1.67:
        return x
    # Two halves can also be one sentence: "Phở Hà Nội khác phở Sài Gòn." Then half of it is too short for all its words.
    if a * 0.02 < 0.15 * len(text.split()):
        return x
    return x[: (first[-1][1] + second[0][0]) // 2 * FRAME]


def rate(x, text):
    e = energy(x)
    b = bursts(e)
    if not b:
        return -99.0, {}
    syllables = len(text.split())
    pauses = sum(text.count(c) for c in ".!?,") if syllables > 2 else 1
    active = sum(q - p for p, q in b) * 0.02
    per = active / syllables
    single = syllables == 1
    score = -abs(per - (0.34 if single else 0.25)) * 6
    if len(b) > max(1, pauses):
        score -= 8
    info = {"bursts": len(b), "per": round(per, 2)}
    if single:
        s = contour(x, b[0][0], b[0][1])
        err = 3.0 if s is None else tone_error(tone(text), s)
        info["tone_error"] = round(err, 1)
        score -= err
    return score, info


def finish(x):
    b = bursts(energy(x))
    start = max(0, b[0][0] * FRAME - int(0.03 * SR))
    end = min(len(x), b[-1][1] * FRAME + int(0.06 * SR))
    x = x[start:end].copy()
    fade = int(0.012 * SR)
    x[:fade] *= np.linspace(0, 1, fade)
    x[-fade:] *= np.linspace(1, 0, fade)
    x *= 0.89 / np.abs(x).max()
    return np.concatenate([np.zeros(int(0.08 * SR)), x, np.zeros(int(0.12 * SR))]).astype(np.float32)


def record(shard, count, takes_word, takes_sentence):
    todo = json.loads((WORK / "list.json").read_text("utf-8"))
    todo = [a for a in todo if not (OUT / filename(a["key"])).exists()][shard::count]
    if not todo:
        return print("nothing to do")
    from vieneu import Vieneu

    tts = Vieneu(backend="onnx")
    log = {}
    for a in todo:
        text = a["text"]
        single = " " not in text
        best = None
        for take in range(takes_word if single else takes_sentence):
            spoken = text if not single or take % 2 else text[0].upper() + text[1:] + "."
            x = np.asarray(tts.infer(spoken, voice=VOICES[a["voice"]]), dtype=np.float32)
            x = cut_repeat(x, text)
            score, info = rate(x, text)
            if best is None or score > best[0]:
                best = (score, x, info)
        sf.write(OUT / filename(a["key"]), finish(best[1]), SR, format="MP3", bitrate_mode="VARIABLE", compression_level=0.6)
        log[a["key"]] = {"score": round(best[0], 2), **best[2]}
    (WORK / f"log-{shard}.json").write_text(json.dumps(log, ensure_ascii=False, indent=1), "utf-8")
    print(f"shard {shard}: {len(log)} recorded")


def without_last(x, text):
    """The second half of a sentence is sometimes said again at the end: keeps as many parts as the text has."""
    b = bursts(energy(x))
    parts = sum(text.count(c) for c in ".!?,")
    return x[: (b[parts - 1][1] + b[parts][0]) // 2 * FRAME] if 1 <= parts < len(b) else x


def redo(takes=12):
    from check_audio import LIMIT, SHORT, active, check

    want = {k: s - r for r, s, k in check() if r >= LIMIT or r <= -SHORT}
    if not want:
        return print("every sentence is as long as its words need")
    texts = {a["key"]: a["text"] for a in json.loads((WORK / "list.json").read_text("utf-8"))}
    from vieneu import Vieneu

    tts = Vieneu(backend="onnx")
    for k, need in want.items():
        said = [np.asarray(tts.infer(texts[k], voice=VOICES[k[0]]), dtype=np.float32) for _ in range(takes)]
        tries = [finish(x) for y in said for x in (y, without_last(y, texts[k]))]
        best = min(tries, key=lambda x: abs(active(x, SR) - need))
        sf.write(OUT / filename(k), best, SR, format="MP3", bitrate_mode="VARIABLE", compression_level=0.6)
        print(f"{k}: {active(best, SR):.2f} s, needs {need:.2f} s", flush=True)


def collect():
    keys = [a["key"] for a in json.loads((WORK / "list.json").read_text("utf-8"))]
    missing = [k for k in keys if not (OUT / filename(k)).exists()]
    # The end of the address changes with the recording, or phones would keep an old one for good.
    address = lambda k: f"{filename(k)}?{hashlib.sha1((OUT / filename(k)).read_bytes()).hexdigest()[:6]}"
    MANIFEST.write_text(json.dumps({k: address(k) for k in sorted(keys) if k not in missing}, ensure_ascii=False, indent=0) + "\n", "utf-8")
    size = sum((OUT / filename(k)).stat().st_size for k in keys if k not in missing)
    print(f"{len(keys) - len(missing)} recordings, {size / 1e6:.1f} MB, missing: {missing}")


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--shard", default="0/1")
    p.add_argument("--word-takes", type=int, default=8)
    p.add_argument("--sentence-takes", type=int, default=2)
    p.add_argument("--collect", action="store_true")
    p.add_argument("--redo", action="store_true")
    o = p.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    WORK.mkdir(exist_ok=True)
    if o.collect:
        collect()
    elif o.redo:
        os.environ.setdefault("HF_HUB_OFFLINE", "1")
        redo()
    else:
        i, n = map(int, o.shard.split("/"))
        os.environ.setdefault("HF_HUB_OFFLINE", "1")
        record(i, n, o.word_takes, o.sentence_takes)
