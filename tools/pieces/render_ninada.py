"""Speak each difficult piece with Ninada, a small spoken Sanskrit voice (MIT).

Usage: python render_ninada.py <ninada checkout> <output folder>

Needs Python 3.13, numpy 2.5.3 and onnxruntime 1.29.0. The checkout must be at commit
4812293cba2ceae6ee7483ed03164dbb094c5c91, whose docs/models folder holds the
male Sanskrit voice. Writes <id>.ninada.wav, 24 kHz mono.
"""
import hashlib
import json
import pathlib
import sys

import onnxruntime

HERE = pathlib.Path(__file__).resolve().parent
SEED = 60


def main():
    checkout, out = pathlib.Path(sys.argv[1]).resolve(), pathlib.Path(sys.argv[2])
    sys.path.insert(0, str(checkout / "python" / "src"))
    # Ninada varies each take at random. A fixed seed gives the same take every time.
    onnxruntime.set_seed(SEED)
    from ninada import Ninada
    from ninada.engine import encode_wav_bytes

    out.mkdir(parents=True, exist_ok=True)
    voice = Ninada(model_path=checkout / "docs" / "models", lang="sa", voice="male")
    pieces = json.loads((HERE / "pieces.json").read_text("utf-8"))["pieces"]
    for piece in pieces:
        pcm, info = voice.synthesize(piece["devanagari"], lang="sa", voice="male")
        # Without its model Ninada quietly uses a crude built-in synthesizer.
        if info["tier"] != "neural_onnx":
            raise SystemExit(f"{piece['id']}: Ninada's voice model did not load")
        data = encode_wav_bytes(pcm)
        (out / f"{piece['id']}.ninada.wav").write_bytes(data)
        print(piece["id"], piece["text"], f"{len(pcm) / 24000:.2f} s", hashlib.sha256(data).hexdigest(), flush=True)


if __name__ == "__main__":
    main()
