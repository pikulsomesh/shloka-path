"""Ask the listening model what it hears in each clip and compare that with the text.

Usage: python listen.py <folder of wavs> <output json>

Needs VOICE_HOME set to any folder, and the packages listed in
tools/audio/requirements.txt without torch. A mismatch is a hint, not a
verdict: the listening model learned from chanting and makes its own mistakes,
more so on single words.
"""
import json
import pathlib
import sys

import soundfile

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "audio"))
from render import Listener, longest_pause  # noqa: E402
from screen import compare  # noqa: E402


def main():
    source, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    listener, results = Listener(), {}
    for piece in json.loads((HERE / "pieces.json").read_text("utf-8"))["pieces"]:
        for path in sorted(source.glob(f"{piece['id']}.*.wav")):
            sound, rate = soundfile.read(path, dtype="float32")
            result = compare(piece["devanagari"], listener.hear(sound, rate), longest_pause(sound, rate))
            results[path.stem] = result
            print(path.stem, piece["devanagari"], json.dumps(result, ensure_ascii=False), flush=True)
    out.write_text(json.dumps(results, ensure_ascii=False, indent=1) + "\n", "utf-8")


if __name__ == "__main__":
    main()
