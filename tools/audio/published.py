"""Saves the index of the clips that are already published, so that only new or changed lines are made.

    python tools/audio/published.py index.json
"""
import io
import json
import os
import sys
import urllib.request
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RELEASE = "https://github.com/pikulsomesh/shloka-path/releases/download/audio-v1/"

index = {}
listed = os.path.join(ROOT, "content", "audio", "release.json")
if os.path.exists(listed):
    with open(listed, encoding="utf-8") as f:
        files = json.load(f)["files"]
    for file in files:
        with urllib.request.urlopen(RELEASE + file["name"]) as answer:
            index |= json.loads(zipfile.ZipFile(io.BytesIO(answer.read())).read("index.json"))
with open(sys.argv[1], "w", encoding="utf-8") as f:
    json.dump(index, f, ensure_ascii=False)
print(f"{len(index)} clips are already published")
