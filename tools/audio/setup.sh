#!/usr/bin/env bash
# Installs the voice on a Linux machine with no GPU. Needs Python 3.10 and VOICE_HOME.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
: "${VOICE_HOME:?set VOICE_HOME to a folder for the code and weights}"
commit="${VAGDHENU_COMMIT:-8bd7733d}"
mkdir -p "$VOICE_HOME"

command -v ffmpeg >/dev/null || { sudo apt-get update -q && sudo apt-get install -yq ffmpeg; }

pip install -q torch==2.4.1 torchaudio==2.4.1 --index-url https://download.pytorch.org/whl/cpu
pip install -q -r "$here/requirements.txt"

fetch() { # folder, repository, commit
  [ -d "$VOICE_HOME/$1/.git" ] || git clone -q "$2" "$VOICE_HOME/$1"
  git -C "$VOICE_HOME/$1" checkout -q "$3"
  echo "$1 $(git -C "$VOICE_HOME/$1" rev-parse HEAD)"
}
fetch vagdhenu https://github.com/prathoshap/vagdhenu.git "$commit"
fetch BigVGAN https://github.com/NVIDIA/BigVGAN.git "${BIGVGAN_COMMIT:-main}"

python "$here/download.py"
