"""Trim, level and compress both voices, then write content/audio/comparisons.json.

Usage: python finish.py <folder of wavs> <output folder for mp3s> [screen.json]

Reads <id>.vagdhenu.wav and <id>.ninada.wav (24 kHz mono, 16-bit) and stops if
any is missing. Both voices get the same treatment, so neither sounds better
just by being louder. screen.json, if given, maps "<id>.<voice>" to
{"result", "heard", "score"} from the listening model. Needs numpy and ffmpeg.
"""
import hashlib
import json
import pathlib
import subprocess
import sys
import wave

import numpy as np

HERE = pathlib.Path(__file__).resolve().parent
MANIFEST = HERE.parents[1] / "content" / "audio" / "comparisons.json"
RATE = 24000
VOICES = ["vagdhenu", "ninada"]
LEVEL = 0.1  # target loudness of the voiced part, about -20 dBFS
PEAK = 0.89  # -1 dBFS
FRAME = RATE // 50
MARGIN = RATE // 20  # 50 ms kept at each end, so soft consonants survive


def read(path):
    with wave.open(str(path)) as f:
        if (f.getframerate(), f.getnchannels(), f.getsampwidth()) != (RATE, 1, 2):
            raise SystemExit(f"{path}: expected 24 kHz mono 16-bit")
        return np.frombuffer(f.readframes(f.getnframes()), "<i2") / 32768


def tidy(sound):
    count = len(sound) // FRAME
    loud = np.sqrt((sound[: count * FRAME].reshape(count, FRAME) ** 2).mean(axis=1))
    if not count or loud.max() < 0.001:
        raise SystemExit("silent clip")
    # 40 dB below the loudest frame: quiet enough to keep a final breath sound.
    heard = np.flatnonzero(loud > loud.max() * 0.01)
    start = max(0, heard[0] * FRAME - MARGIN)
    end = min(len(sound), (heard[-1] + 1) * FRAME + MARGIN)
    voiced = loud[loud > loud.max() * 0.1]
    gain = min(LEVEL / np.sqrt((voiced**2).mean()), PEAK / np.abs(sound).max())
    return sound[start:end] * gain


def main():
    source, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    screen = json.loads(pathlib.Path(sys.argv[3]).read_text("utf-8")) if len(sys.argv) > 3 else {}
    out.mkdir(parents=True, exist_ok=True)
    comparisons = []
    for piece in json.loads((HERE / "pieces.json").read_text("utf-8"))["pieces"]:
        options = []
        for voice in VOICES:
            key = f"{piece['id']}.{voice}"
            sound = tidy(read(source / f"{key}.wav"))
            name = f"{piece['id']}-{voice}.mp3"
            subprocess.run(
                ["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "1",
                 "-i", "-", "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", "64k", str(out / name)],
                input=sound.astype("<f4").tobytes(), check=True)
            data = (out / name).read_bytes()
            options.append({
                "voice": voice,
                "src": f"audio/{name}",
                "seconds": round(len(sound) / RATE, 2),
                "bytes": len(data),
                "sha256": hashlib.sha256(data).hexdigest(),
                "screen": screen.get(key, {"result": "unscreened"}),
            })
        comparisons.append({**{k: piece[k] for k in ("id", "text", "verse", "line", "devanagari", "why")},
                            "options": options})
    MANIFEST.parent.mkdir(parents=True, exist_ok=True)
    MANIFEST.write_text(json.dumps({"comparisons": comparisons}, ensure_ascii=False, indent=2) + "\n", "utf-8")
    print(f"{len(comparisons)} pieces, {len(VOICES)} voices")


if __name__ == "__main__":
    main()
