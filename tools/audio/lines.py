"""Finds the half verses that need a clip, and turns finished clips into content/audio/clips.json.

    python tools/audio/lines.py plan --index index.json --out jobs --shards 20
    python tools/audio/lines.py merge --index index.json --clips clips
    python tools/audio/lines.py manifest --index index.json --assets assets --zip clips-1.zip

index.json holds the last result for every clip. It travels inside the zip, so that later runs can start from it.
The zip goes in the audio-v1 release, and content/audio/release.json names it with its checksum.
content/audio/hold.json lists lines not to make yet, because their wording is not settled.
"""
import argparse
import glob
import hashlib
import json
import os
import re
import shutil
import zipfile

from screen import rescreen

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CONTENT = os.path.join(ROOT, "content")
FIELDS = ["id", "verse", "line", "src", "voice", "seconds", "bytes", "sha256", "text", "metre", "seed", "steps", "screen"]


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


def wanted(content=CONTENT):
    """One job for each printed line, keyed by clip id."""
    jobs = {}
    for path in sorted(glob.glob(f"{content}/**/*.json", recursive=True)):
        if os.path.relpath(path, content).startswith("audio" + os.sep):
            continue
        for verse in verses(read(path, None)):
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


def todo(jobs, index, hold=(), retry=False):
    """Lines with no clip, or whose wording changed. With retry, also clips that failed screening."""
    out = []
    for clip, job in jobs.items():
        if clip in hold or job["extra"]["verse"] in hold:
            continue
        old = index.get(clip)
        if old and old["text"] == job["text"]:
            if not retry or old["screen"]["result"] == "pass":
                continue
            job = {**job, "seed": old["seed"] + 100}
        out.append(job)
    return out


def plan(a):
    index = read(a.index, {})
    hold = read(os.path.join(CONTENT, "audio", "hold.json"), {"hold": []})["hold"]
    jobs = todo(wanted(), index, {h["id"] for h in hold}, a.retry)
    if a.limit:
        jobs = jobs[: a.limit]
    count = min(a.shards, len(jobs))
    for n in range(count):
        write(os.path.join(a.out, f"{n}.json"), jobs[n::count])
    print(json.dumps(list(range(count))))


def merge(a):
    """Adds new results, but never lets a failed remake replace a clip of the same words that did better."""
    index = read(a.index, {})
    fresh = []
    for path in sorted(glob.glob(f"{a.clips}/**/*.json", recursive=True)):
        new = read(path, None)
        with open(path[:-5] + ".mp3", "rb") as f:  # a clip can pass through folders that add metadata
            data = f.read()
        new["screen"] = rescreen(new["text"], new["screen"])
        new |= {"bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()}
        old = index.get(new["id"])
        rank = lambda c: (c["screen"]["result"] == "pass", c["screen"]["score"])  # noqa: E731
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
    for clip, job in wanted().items():
        made = index.get(clip)
        if made and made["text"] == job["text"]:
            entry = {**made, **job["extra"], "src": f"audio/{clip}.mp3"}
            clips.append({k: entry[k] for k in FIELDS})
    write(os.path.join(CONTENT, "audio", "clips.json"), {"clips": clips})
    names = [c["id"] + ".mp3" for c in clips]
    pieces = read(os.path.join(CONTENT, "audio", "comparisons.json"), {"comparisons": []})
    names += [os.path.basename(o["src"]) for c in pieces["comparisons"] for o in c["options"]]
    with zipfile.ZipFile(a.zip, "w") as z:  # MP3s are already compressed
        z.write(a.index, "index.json")
        for name in names:
            z.write(os.path.join(a.assets, name), name)
    with open(a.zip, "rb") as f:
        digest = hashlib.sha256(f.read()).hexdigest()
    write(os.path.join(CONTENT, "audio", "release.json"), {"files": [{"name": os.path.basename(a.zip), "sha256": digest}]})
    failing = [c["id"] for c in clips if c["screen"]["result"] != "pass"]
    print(f"{len(clips)} clips listed, {len(failing)} failed screening: {', '.join(failing)}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("command", choices=["plan", "merge", "manifest"])
    ap.add_argument("--index", required=True)
    ap.add_argument("--out", default="jobs")
    ap.add_argument("--clips", default="clips")
    ap.add_argument("--assets", default="assets")
    ap.add_argument("--zip", default="clips.zip")
    ap.add_argument("--shards", type=int, default=20)
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--retry", action="store_true")
    a = ap.parse_args()
    {"plan": plan, "merge": merge, "manifest": manifest}[a.command](a)
