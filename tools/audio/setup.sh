#!/usr/bin/env bash
# Installs the voice on Linux. Needs VOICE_HOME, and either Python 3.10 or VOICE_VENV, a folder to make one in.
# Uses no GPU unless VOICE_TORCH is cu121.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
: "${VOICE_HOME:?set VOICE_HOME to a folder for the code and weights}"
commit="${VAGDHENU_COMMIT:-8bd7733d}"
mkdir -p "$VOICE_HOME"

command -v ffmpeg >/dev/null || { sudo apt-get update -q && sudo apt-get install -yq ffmpeg; }

pip install -q uv
if [ -n "${VOICE_VENV:-}" ]; then
  [ -d "$VOICE_VENV" ] || uv venv -q --python 3.10 "$VOICE_VENV"
  export PATH="$VOICE_VENV/bin:$PATH"
fi
# torch-einops-utils asks for a newer torch, which cannot load the reference recordings. The override keeps the tested one.
torch="${VOICE_TORCH:-cpu}"
printf 'torch==2.4.1+%s\ntorchaudio==2.4.1+%s\n' "$torch" "$torch" > "$VOICE_HOME/torch.txt"
uv pip install -q --python "$(command -v python)" --torch-backend "$torch" --override "$VOICE_HOME/torch.txt" -r "$VOICE_HOME/torch.txt" -r "$here/requirements.txt"
python -c 'import torch, torchaudio; assert torch.__version__.startswith("2.4.1") and torchaudio.__version__.startswith("2.4.1")'

fetch() { # folder, repository, commit
  [ -d "$VOICE_HOME/$1/.git" ] || git clone -q "$2" "$VOICE_HOME/$1"
  git -C "$VOICE_HOME/$1" checkout -q "$3"
  echo "$1 $(git -C "$VOICE_HOME/$1" rev-parse HEAD)"
}
fetch vagdhenu https://github.com/prathoshap/vagdhenu.git "$commit"
fetch BigVGAN https://github.com/NVIDIA/BigVGAN.git 7d2b454564a6c7d014227f635b7423881f14bdac

python "$here/download.py"
