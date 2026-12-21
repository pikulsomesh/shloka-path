"""Fetches the voice weights and the listening model into the Hugging Face cache., at pinned revisions."""
from huggingface_hub import hf_hub_download

REVISIONS = {
    "prathoshap/vagdhenu": "0b8b7474c1899471b3d2b6a3ee919ab6c9373ebc",
    "gnumanth/sushrota-sanskrit-asr-onnx": "d320b7aada7f844b2c78d4f6c935aba77d0327a0",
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
        for name in names:
            print(path(repo, name))
