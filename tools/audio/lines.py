"""Finds the half verses that need a clip, and turns finished clips into content/audio/clips.json.

    python tools/audio/lines.py plan --index index.json --out batches.json
    python tools/audio/lines.py merge --index index.json --clips clips
    python tools/audio/lines.py manifest --index index.json --assets assets --zip clips-2.zip

index.json holds the last result for every clip. It travels inside each zip, so that later runs can start from it.
The zip holds only the clips that the zips in content/audio/release.json don't have yet. It goes in the audio-v1
release, and release.json then names it with its checksum. A clip in a later zip takes the place of an earlier one.
"""
import argparse
import glob
import hashlib
import json
import os
import re
import shutil
import subprocess
import zipfile

import numpy as np

from screen import longest_pause, rescreen

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CONTENT = os.path.join(ROOT, "content")
# The parts of the long books that are chanted. The others are too long for it.
BOOKS = {"devi-mahatmyam": ["1"]}
FIELDS = ["id", "verse", "line", "src", "voice", "seconds", "bytes", "sha256", "text", "screen"]


def read(path, default):
    if not os.path.exists(path):
        return default
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def write(path, data):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write("\n")


def verses(node):
    """Every object with an id and printed lines, wherever it sits in a content file."""
    if isinstance(node, list):
        for item in node:
            yield from verses(item)
    elif isinstance(node, dict):
        lines = node.get("lines")
        if "id" in node and isinstance(lines, list) and all(isinstance(x, dict) and "printed" in x for x in lines):
            yield node
        else:
            for item in node.values():
                yield from verses(item)


def book_verses(content, book, divisions):
    """The verses of a long book, with the names that namesOf in app/books/clips.ts gives them."""
    info = read(f"{content}/books/{book}/book.json", None)
    for division in info["divisions"] if info else []:
        if division["id"] not in divisions:
            continue
        for chapter in division["chapters"]:
            start = [book, *([division["id"]] if len(info["divisions"]) > 1 else []), chapter["id"]]
            with open(f"{content}/books/{book}/{division['id']}/{chapter['id']}.txt", encoding="utf-8") as f:
                blocks = [[row.strip() for row in b.split("\n")] for b in re.split(r"\n\s*\n", f.read().strip())]
            before, closing = "start", max((i for i, b in enumerate(blocks) if any(r.startswith("> ") for r in b)), default=-1)
            for i, block in enumerate(blocks):
                number = next((row for row in block if re.fullmatch(r"\d+[a-z]?(-\d+[a-z]?)?", row)), None)
                prose = any(row.startswith("> ") for row in block)
                lines = [row.removeprefix("> ") for row in block if row and row != number and row[:2] not in ("@ ", "= ", "~ ", "+ ")]
                if number:
                    name = before = number
                elif prose:
                    name = "end" if i == closing else None
                else:
                    name = f"{before}-after"
                if name and lines:
                    yield {"id": "-".join([*start, name]), "lines": [{"printed": line} for line in lines]}


def wanted(content=CONTENT):
    """One job for each printed line, keyed by clip id."""
    jobs = {}
    chanted = [verse for book, divisions in BOOKS.items() for verse in book_verses(content, book, divisions)]
    paths = [p for p in sorted(glob.glob(f"{content}/**/*.json", recursive=True)) if not os.path.relpath(p, content).startswith("audio" + os.sep)]
    for found in [*(verses(read(path, None)) for path in paths), chanted]:
        for verse in found:
            whole = " । ".join(line["printed"] for line in verse["lines"])
            for n, line in enumerate(verse["lines"]):
                clip = f"{verse['id']}-{n + 1}"
                if not re.fullmatch(r"[a-z0-9-]+", clip):
                    raise SystemExit(f"unsafe clip id: {clip}")
                if clip in jobs:
                    raise SystemExit(f"two lines share the clip id {clip}")
                jobs[clip] = {
                    "id": clip,
                    "text": line["printed"],
                    "verse_text": whole,
                    "metre": verse.get("metre", ""),
                    "extra": {"verse": verse["id"], "line": n},
                }
    return jobs


def todo(jobs, index, retry=False):
    """Lines with no clip, or whose wording changed. With retry, also clips that failed screening."""
    out = []
    for clip, job in jobs.items():
        old = index.get(clip)
        if old and old["text"] == job["text"]:
            if not retry or old["screen"]["result"] == "pass":
                continue
            job = {**job, "seed": old["seed"] + 100}
        out.append(job)
    return out


def plan(a):
    jobs = todo(wanted(), read(a.index, {}), a.retry)
    write(a.out, [jobs[n : n + a.size] for n in range(0, len(jobs), a.size)])
    print(f"{len(jobs)} clips to make")


def pause_in(path):
    """The longest pause in a finished clip, in seconds, without the silence at its ends."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", "24000", "-f", "f32le", "-"], check=True, capture_output=True).stdout
    sound = np.frombuffer(raw, dtype="<f4")
    loud = np.flatnonzero(np.abs(sound) > 0.02)
    return longest_pause(sound[loud[0] : loud[-1]], 24000)


def merge(a):
    """Adds new results, but never lets a failed remake replace a clip of the same words that did better."""
    index = read(a.index, {})
    fresh = []
    for path in sorted(glob.glob(f"{a.clips}/**/*.json", recursive=True)):
        new = read(path, None)
        with open(path[:-5] + ".mp3", "rb") as f:  # a clip can pass through folders that add metadata
            data = f.read()
        pause = pause_in(path[:-5] + ".mp3") if "pause" in new["screen"]["problems"] else None
        new["screen"] = rescreen(new["text"], new["screen"], pause)
        new |= {"bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()}
        old = index.get(new["id"])
        # A clip whose oṃ is still to be judged by om.py comes before one with other mistakes or without the oṃ.
        rank = lambda c: (c["screen"]["result"] == "pass", c["screen"]["problems"] == ["om"] and "om" not in c["screen"], c["screen"]["score"])  # noqa: E731
        if old and old["text"] == new["text"] and rank(old) >= rank(new):
            continue
        index[new["id"]] = new
        fresh.append((path[:-5] + ".mp3", new["id"] + ".mp3"))
    write(a.index, dict(sorted(index.items())))
    os.makedirs(a.assets, exist_ok=True)
    for source, name in fresh:
        shutil.copyfile(source, os.path.join(a.assets, name))
    print(f"{len(fresh)} new clips, {len(index)} in all")


def manifest(a):
    """Lists the finished clips that still match the printed text, in reading order."""
    index, clips = read(a.index, {}), []
    listed = os.path.join(CONTENT, "audio", "clips.json")
    published = {c["id"]: c["sha256"] for c in read(listed, {"clips": []})["clips"]}
    for clip, job in wanted().items():
        made = index.get(clip)
        if made and made["text"] == job["text"]:
            entry = {**made, **job["extra"], "src": f"audio/{clip}.mp3"}
            clips.append({k: entry[k] for k in FIELDS})
    write(listed, {"clips": clips})
    names = [c["id"] + ".mp3" for c in clips if published.get(c["id"]) != c["sha256"]]
    with zipfile.ZipFile(a.zip, "w") as z:  # MP3s are already compressed
        z.write(a.index, "index.json")
        for name in names:
            z.write(os.path.join(a.assets, name), name)
    with open(a.zip, "rb") as f:
        digest = hashlib.sha256(f.read()).hexdigest()
    release = os.path.join(CONTENT, "audio", "release.json")
    files = [f for f in read(release, {"files": []})["files"] if f["name"] != os.path.basename(a.zip)]
    write(release, {"files": [*files, {"name": os.path.basename(a.zip), "sha256": digest}]})
    failing = [c["id"] for c in clips if c["screen"]["result"] != "pass"]
    print(f"{len(clips)} clips listed, {len(names)} in the new zip, {len(failing)} failed screening: {', '.join(failing)}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("command", choices=["plan", "merge", "manifest"])
    ap.add_argument("--index", required=True)
    ap.add_argument("--out", default="batches.json")
    ap.add_argument("--clips", default="clips")
    ap.add_argument("--assets", default="assets")
    ap.add_argument("--zip", default="clips.zip")
    ap.add_argument("--size", type=int, default=48, help="clips in each batch")
    ap.add_argument("--retry", action="store_true")
    a = ap.parse_args()
    {"plan": plan, "merge": merge, "manifest": manifest}[a.command](a)
