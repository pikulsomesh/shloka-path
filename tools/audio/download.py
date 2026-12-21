"""Fetches the voice weights and the listening model into the Hugging Face cache.

Prints the exact revision of each, so that REVISIONS can pin them.
"""
import os

from huggingface_hub import HfApi, hf_hub_download

REVISIONS = {
    "prathoshap/vagdhenu": "main",
    "gnumanth/sushrota-sanskrit-asr-onnx": "main",
}
FILES = {
    "prathoshap/vagdhenu": [
        "voice_steer_ema_2026-06-17.pt",
        "voc_bigvgan_EMA_2026-06-11.pth",
        "vocab.txt",
    ],
    "gnumanth/sushrota-sanskrit-asr-onnx": [
        "sushrota_sanskrit_ctc_int8.onnx",
        "preprocessor.onnx",
        "sanskrit_vocab.json",
    ],
}


def path(repo, name):
    return hf_hub_download(repo, name, revision=REVISIONS[repo])


if __name__ == "__main__":
    for repo, names in FILES.items():
        if os.environ.get("SHOW_REVISIONS"):
            print(repo, HfApi().model_info(repo, revision=REVISIONS[repo]).sha)
        for name in names:
            print(path(repo, name))
