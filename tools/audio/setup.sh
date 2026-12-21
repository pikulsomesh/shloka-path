#!/usr/bin/env bash
# Installs the voice on a Linux machine with no GPU. Needs Python 3.10 and VOICE_HOME.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
: "${VOICE_HOME:?set VOICE_HOME to a folder for the code and weights}"
commit="${VAGDHENU_COMMIT:-8bd7733d}"
mkdir -p "$VOICE_HOME"

command -v ffmpeg >/dev/null || { sudo apt-get update -q && sudo apt-get install -yq ffmpeg; }

pip install -q uv
# A dependency asks for a newer torch, which cannot load the reference recordings. The override keeps the tested one.
printf 'torch==2.4.1+cpu\ntorchaudio==2.4.1+cpu\n' > "$VOICE_HOME/torch.txt"
uv pip install --system --torch-backend cpu --override "$VOICE_HOME/torch.txt" -r "$VOICE_HOME/torch.txt" -r "$here/requirements.txt"
python -c 'import torch, torchaudio; assert torch.__version__.startswith("2.4.1") and torchaudio.__version__.startswith("2.4.1")'

fetch() { # folder, repository, commit
  [ -d "$VOICE_HOME/$1/.git" ] || git clone -q "$2" "$VOICE_HOME/$1"
  git -C "$VOICE_HOME/$1" checkout -q "$3"
  echo "$1 $(git -C "$VOICE_HOME/$1" rev-parse HEAD)"
}
fetch vagdhenu https://github.com/prathoshap/vagdhenu.git "$commit"
fetch BigVGAN https://github.com/NVIDIA/BigVGAN.git 7d2b454564a6c7d014227f635b7423881f14bdac

python "$here/download.py"
