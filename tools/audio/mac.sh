#!/usr/bin/env bash
# Makes every missing clip on a Mac with Apple silicon, then packs the result.
#
#   git clone https://github.com/pikulsomesh/shloka-path.git && cd shloka-path && bash tools/audio/mac.sh
#
# Safe to stop and run again: finished clips are kept. Needs about 10 GB of disk.
# Everything is saved in ~/shloka-audio, which can be deleted afterwards.
set -euo pipefail
cd "$(dirname "$0")/../.."
export VOICE_HOME="${VOICE_HOME:-$HOME/shloka-audio}"
export HF_HOME="$VOICE_HOME/hf"
commit=8bd7733d

[ "$(uname -sm)" = "Darwin arm64" ] || { echo "This script needs a Mac with Apple silicon."; exit 1; }
for tool in git ffmpeg uv; do
  command -v "$tool" >/dev/null || { echo "Install $tool first: brew install git ffmpeg uv"; exit 1; }
done

mkdir -p "$VOICE_HOME"
if [ ! -d "$VOICE_HOME/vagdhenu/.git" ]; then
  git clone -q https://github.com/prathoshap/vagdhenu.git "$VOICE_HOME/vagdhenu"
fi
git -C "$VOICE_HOME/vagdhenu" checkout -q "$commit"

[ -d "$VOICE_HOME/venv" ] || uv venv -q --seed --python 3.11 "$VOICE_HOME/venv"
source "$VOICE_HOME/venv/bin/activate"
pip install -q "indic-transliteration==2.3.75" "onnxruntime==1.23.2" "pyloudnorm==0.1.1" "librosa==0.11.0" "huggingface_hub==0.36.0"
if [ ! -f "$VOICE_HOME/ready" ]; then
  bash "$VOICE_HOME/vagdhenu/scripts/setup_mlx.sh"
  touch "$VOICE_HOME/ready"
fi

curl -fsSL -o "$VOICE_HOME/index.json" \
  https://github.com/pikulsomesh/shloka-path/releases/download/audio-v1/index.json || echo '{}' > "$VOICE_HOME/index.json"
rm -rf "$VOICE_HOME/jobs"
python tools/audio/lines.py plan --index "$VOICE_HOME/index.json" --out "$VOICE_HOME/jobs" --shards 1
if [ -f "$VOICE_HOME/jobs/0.json" ]; then
  caffeinate -i python tools/audio/render.py --backend mlx --jobs "$VOICE_HOME/jobs/0.json" --out "$VOICE_HOME/clips"
fi
( cd "$VOICE_HOME" && zip -qr "$HOME/Desktop/shloka-clips.zip" clips )
echo "Done. Send ~/Desktop/shloka-clips.zip to the project."
