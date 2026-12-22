"""Decides from the sound whether the word oṃ is chanted in the clips where the listening model did not catch it.

    python tools/audio/om.py --index index.json --assets assets [--sample 330]

Run it after "lines.py merge" and before "lines.py manifest". It only looks at clips whose one problem is "om":
the listening model has then heard all the rest of the line rightly. Needs numpy and ffmpeg.

It learns small models of each Sanskrit sound from clips that passed, as tools/timings/align.py does: three models from
different clips, whose numbers are averaged, because one alone can change its mind on a doubtful clip. An oṃ counts
as chanted only if, at its place in the line,
- oṃ fits the sound much better than nothing does, better than an o without its m, and better than any other short syllable, and
- the o and the m each last long enough to be heard.
On 330 clips without an oṃ, the first test alone never passed: putting one at the start always made the fit worse.
This is a filter for bad clips, like the listening model. No person has checked its answers.
"""
import argparse
import json
import os
import random
import re
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "timings"))
import align  # noqa: E402
from screen import rescreen  # noqa: E402

BETTER = 100  # how much better, in log likelihood
LONG_O, LONG_M = 0.14, 0.08  # seconds
RIVALS = ["a", "ā", "i", "u", "e", "na", "ma", "ta", "taṃ", "kiṃ", "sa", "ya", "yo", "va", "hi", "tu"]
OM = re.compile(r"(?<!\S)oṃ(?!\S)")


def prepare(path, text):
    bands, centres = align.spectra(align.load(path))
    return {"text": text, "words": align.words_of(text), "bands": bands, "centres": centres,
            "features": align.cepstra(bands), "loud": 10 * np.log10(bands.sum(1) + 1e-9)}


def fit(clip, model, words):
    """How well these words fit the clip, and how long each of their sounds lasts there, in seconds."""
    ids, names, mean, var = model
    states, skippable, first = [0], [True], []
    for w, word in enumerate(align.words_of(" ".join(words))):
        if w:
            states.append(0)
            skippable.append(True)
        first.append(len(states))
        for sound in word:
            name = names.get(sound, sound)
            while name not in ids:
                name = align.SIMILAR[name]
            states += [ids[name] * align.STATES + k for k in range(align.STATES)]
            skippable += [False] * align.STATES
    states, skippable = np.array([*states, 0]), np.array([*skippable, True])
    x, m, precise = clip["features"], mean[states], 1 / var[states]
    scores = -0.25 * ((x**2) @ precise.T - 2 * x @ (m * precise).T + (m**2 * precise - np.log(precise)).sum(1))
    path = align.best_path(scores, skippable)
    total = scores[np.arange(len(path)), path].sum() + np.where(np.diff(path) == 0, -0.1, -2.3).sum()
    lasts = lambda w, sound: float(((path >= first[w] + sound * align.STATES) & (path < first[w] + (sound + 1) * align.STATES)).sum() * align.STEP)  # noqa: E731
    return total, lasts


def measure(clip, model):
    """The numbers for every oṃ of the line."""
    words, answers = clip["text"].lower().split(), []
    whole, lasts = fit(clip, model, words)
    for at in [i for i, word in enumerate(words) if OM.fullmatch(word)]:
        other = lambda *instead: whole - fit(clip, model, [*words[:at], *instead, *words[at + 1 :]])[0]  # noqa: E731
        answers.append({"gain": other(), "over_o": other("o"), "over_others": min(other(rival) for rival in RIVALS), "o": lasts(at, 0), "m": lasts(at, 1)})
    return answers


def judge(measured):
    """Whether every oṃ of the line is chanted, with the numbers for the weakest one. It takes what each model measured."""
    answers = []
    for same in zip(*measured):
        mean = {key: round(float(np.mean([one[key] for one in same])), 2) for key in same[0]}
        good = mean["gain"] >= BETTER and mean["over_o"] > 0 and mean["over_others"] > 0 and mean["o"] >= LONG_O and mean["m"] >= LONG_M
        answers.append((good, mean))
    return min(answers, key=lambda answer: (answer[0], answer[1]["gain"]))


def one_model(task):
    """Learns from one set of clips, and measures the doubtful ones."""
    good, doubtful = task
    model = align.learn([prepare(*each) for each in good])
    return [measure(prepare(*each), model) for each in doubtful]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--index", required=True)
    ap.add_argument("--assets", required=True)
    ap.add_argument("--sample", type=int, default=330, help="how many good clips to learn the sounds from")
    a = ap.parse_args()
    with open(a.index, encoding="utf-8") as f:
        index = json.load(f)
    sound = lambda clip: os.path.join(a.assets, clip["id"] + ".mp3")  # noqa: E731
    for clip in index.values():  # clips made before the listening screen could tell a dropped oṃ apart
        if clip["screen"]["result"] != "pass" and OM.search(clip["text"].lower()):
            clip["screen"] = rescreen(clip["text"], clip["screen"])
    doubtful = [clip for clip in index.values() if clip["screen"]["problems"] == ["om"]]
    good = [clip for clip in index.values() if clip["screen"]["result"] == "pass" and "oṃ" not in clip["text"] and os.path.exists(sound(clip))]
    named = lambda clips: [(sound(clip), clip["text"]) for clip in clips]  # noqa: E731
    tasks = [(named(random.Random(seed).sample(good, min(a.sample, len(good)))), named(doubtful)) for seed in (1, 2, 3)]
    with ProcessPoolExecutor(3) as pool:
        models = list(pool.map(one_model, tasks))
    for clip, *measured in zip(doubtful, *models):
        chanted, clip["screen"]["om"] = judge(measured)
        if chanted:
            clip["screen"] |= {"result": "pass", "problems": []}
        print("oṃ is chanted " if chanted else "oṃ is doubtful", clip["id"], clip["screen"]["om"])
    with open(a.index, "w", encoding="utf-8") as f:
        json.dump(index, f, ensure_ascii=False, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
