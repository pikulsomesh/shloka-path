"""Chants a list of lines with Vāgdhenu, checks each one and saves small MP3 files.

    python tools/audio/render.py --jobs jobs.json --out clips

jobs.json is a list of {"id", "text"}, with optional "metre", "verse_text", "seed", "steps", "tries", "wav", "say", "again" and "extra".
"text" is Devanagari, or Roman with marks. "extra" is copied into the result.
"say" is a spelling that the voice reads better than "text". "again" remakes a finished clip.
"wav": true also keeps the sound as it was before levelling and compression.
Each clip gives clips/<id>.mp3 and clips/<id>.json. Finished clips are skipped, so a run can resume.
"""
import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import time

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
HOME = os.environ["VOICE_HOME"]
sys.path[:0] = [HERE, f"{HOME}/vagdhenu/src", f"{HOME}/BigVGAN"]

from indic_transliteration import sanscript  # noqa: E402

from download import path  # noqa: E402
from screen import compare  # noqa: E402

VOICE = "prathoshap/vagdhenu"
EARS = "gnumanth/sushrota-sanskrit-asr-onnx"
LOUDNESS = -18.0  # LUFS
PEAK = 0.89


def devanagari(text):
    if re.search("[\u0900-\u097f]", text):
        return text
    return sanscript.transliterate(text.lower(), sanscript.IAST, sanscript.DEVANAGARI)


def load_voice(steps, threads, backend):
    if backend == "mlx":
        from vagdhenu_mlx import Renderer

        return Renderer(f"{HOME}/vagdhenu/models/mlx", nfe=steps)
    import torch
    from render_core import Renderer

    torch.set_num_threads(threads)
    bank = f"{HOME}/vagdhenu/src/reference_bank/bank.json"
    return Renderer(
        path(VOICE, "voice_steer_ema_2026-06-17.pt"),
        path(VOICE, "voc_bigvgan_EMA_2026-06-11.pth"),
        bank,
        device=backend,
        vocab_file=path(VOICE, "vocab.txt"),
        nfe=steps,
    )


class Listener:
    def __init__(self):
        import onnxruntime as ort

        cpu = ["CPUExecutionProvider"]
        self.prep = ort.InferenceSession(path(EARS, "preprocessor.onnx"), providers=cpu)
        self.model = ort.InferenceSession(path(EARS, "sushrota_sanskrit_ctc_int8.onnx"), providers=cpu)
        vocab = json.load(open(path(EARS, "sanskrit_vocab.json"), encoding="utf-8"))
        if isinstance(vocab, dict):
            vocab = vocab.get("vocab", vocab)
        if isinstance(vocab, dict):
            pairs = [(int(k), v) if str(k).isdigit() else (int(v), k) for k, v in vocab.items()]
            self.vocab = dict(pairs)
        else:
            self.vocab = dict(enumerate(vocab))

    @staticmethod
    def _run(session, signal, length):
        feed = {}
        for i in session.get_inputs():
            feed[i.name] = signal if "float" in i.type else np.array([length], dtype=np.int64)
        return session.run(None, feed)

    def hear(self, audio, rate):
        import librosa

        wave = librosa.resample(audio, orig_sr=rate, target_sr=16000).astype(np.float32)
        quiet = np.zeros(8000, dtype=np.float32)  # it tends to drop sounds at the very ends
        wave = np.concatenate([quiet, wave, quiet])[None]
        mel, *rest = self._run(self.prep, wave, wave.shape[1])
        frames = int(rest[0].reshape(-1)[0]) if rest else mel.shape[-1]
        logits = self._run(self.model, mel.astype(np.float32), frames)[0][0]
        best = logits.argmax(-1)
        kept = [t for i, t in enumerate(best) if t != 0 and (i == 0 or t != best[i - 1])]
        return "".join(self.vocab.get(int(t), "") for t in kept).replace("\u2581", " ").strip()


def longest_pause(audio, rate):
    step = int(0.02 * rate)
    level = [np.sqrt((audio[i : i + step] ** 2).mean()) for i in range(0, len(audio) - step, step)]
    longest = run = 0
    for x in level:
        run = run + 1 if x < 0.01 else 0
        longest = max(longest, run)
    return longest * 0.02


def level(audio, rate):
    import pyloudnorm

    now = pyloudnorm.Meter(rate).integrated_loudness(audio.astype(np.float64))
    gain = 10 ** ((LOUDNESS - now) / 20)
    return audio * min(gain, PEAK / max(np.abs(audio).max(), 1e-6))


def save_mp3(audio, rate, out):
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(rate), "-ac", "1", "-i", "-",
         "-c:a", "libmp3lame", "-b:a", "64k", "-map_metadata", "-1", out],
        input=audio.astype(np.float32).tobytes(), check=True,
    )


def pick_metre(voice, job):
    """The metre found in the whole verse, then the one named in the job. Prose uses anuṣṭubh.

    A metre with no reference recording, such as mandākrāntā, uses vasantatilakā, as Vāgdhenu itself does."""
    from chant_text import detect_meter_key

    found = detect_meter_key(devanagari(job["verse_text"])) if job.get("verse_text") else ""
    for name in (found, job.get("metre") or ""):
        if name.lower() in voice._lut:
            return name.lower()
    if job.get("metre") == "trishtubh":
        return "upajati"
    return "anushtubh" if job.get("metre", "prose") in ("", "prose") else "vasantatilaka"


def sound(check):
    """Nothing is wrong that the listening model can judge."""
    return check["result"] == "pass" or check["problems"] == ["om"]


def make(voice, ears, job, out, tries):
    metre, text = pick_metre(voice, job), devanagari(job.get("say", job["text"]))
    best, attempts = None, []
    for n in range(int(job.get("tries", tries))):
        # The renderer itself moves to seed + 1 when a clip is almost silent, so step by ten.
        seed = int(job.get("seed", 60)) + 10 * n
        start = time.time()
        rate, audio = voice.render_one([text], metre, seed=seed)
        took = time.time() - start
        check = compare(job["text"], ears.hear(audio, rate), longest_pause(audio, rate))
        attempts.append({"seed": seed, "took": round(took, 1), **check})
        print(job["id"], metre, json.dumps(attempts[-1], ensure_ascii=False), flush=True)
        if best is None or (sound(check), check["score"]) > best[0]:
            best = ((sound(check), check["score"]), audio, rate, seed, check)
        # Another try would not help the listening model to hear oṃ.
        if sound(check):
            break
    _, audio, rate, seed, check = best
    if job.get("wav"):
        import soundfile

        soundfile.write(os.path.join(out, job["id"] + ".wav"), audio, rate, subtype="PCM_16")
    mp3 = os.path.join(out, job["id"] + ".mp3")
    save_mp3(level(audio, rate), rate, mp3)
    data = open(mp3, "rb").read()
    result = {
        "id": job["id"],
        "text": job["text"],
        "voice": "vagdhenu",
        "metre": metre,
        "seed": seed,
        "steps": voice.nfe,
        "seconds": round(len(audio) / rate, 2),
        "bytes": len(data),
        "sha256": hashlib.sha256(data).hexdigest(),
        "screen": check,
        "attempts": attempts,
        "extra": job.get("extra", {}),
    }
    with open(os.path.join(out, job["id"] + ".json"), "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=1)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--jobs", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--steps", type=int, default=64)
    ap.add_argument("--threads", type=int, default=os.cpu_count())
    ap.add_argument("--tries", type=int, default=4, help="the first attempt plus remakes")
    ap.add_argument("--minutes", type=float, default=0, help="start no new clip after this long")
    ap.add_argument("--backend", choices=["cpu", "cuda", "mlx"], default="cpu", help="cuda is for NVIDIA, mlx for Apple silicon")
    a = ap.parse_args()

    os.makedirs(a.out, exist_ok=True)
    jobs = [j for j in json.load(open(a.jobs, encoding="utf-8"))
            if j.get("again") or not os.path.exists(os.path.join(a.out, j["id"] + ".json"))]
    begin = time.time()
    voice, ears = load_voice(a.steps, a.threads, a.backend), Listener()
    print(f"loaded in {time.time() - begin:.0f}s, {len(jobs)} clips to make", flush=True)
    failed = []
    for job in jobs:
        if a.minutes and time.time() - begin > a.minutes * 60:
            print("out of time, leaving the rest for the next run", flush=True)
            break
        voice.nfe = int(job.get("steps", a.steps))
        try:
            make(voice, ears, job, a.out, a.tries)
        except Exception as e:  # one bad line must not lose the others
            failed.append(job["id"])
            print(f"FAILED {job['id']}: {e!r}", flush=True)
    if failed:
        sys.exit("could not make: " + ", ".join(failed))


if __name__ == "__main__":
    main()
