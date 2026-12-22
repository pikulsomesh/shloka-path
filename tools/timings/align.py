"""Works out when each printed word starts in the chanted clips, and writes content/audio/timings.json.

    python tools/timings/align.py <folder with the clips and their .json records> [--report report.json]

Needs numpy and ffmpeg. Nothing is downloaded, and no outside speech model is used.

Two methods find the words separately:
1. A small model of each Sanskrit sound is learned from a sample of the clips, and then fitted to every clip.
2. Loudness and hiss, with the usual length of light and heavy syllables. Nothing is learned.
A line gets word times only if the two agree on every word after the first. The app lights up other lines whole.
The times are an estimate. No person has checked them.
"""
import argparse
import glob
import json
import multiprocessing
import os
import re
import subprocess

# Every clip has a process of its own, so the arithmetic inside one must not start more.
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")

import numpy as np  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RATE = 16000
HOP = 160  # 10 ms
STEP = HOP / RATE
AGREE = 0.15  # seconds that the two methods may differ on the start of a word
FEWEST = 12  # a sound heard less often than this shares the model of a similar sound
STATES = 3
ROUNDS = 24
SAMPLE = 800  # clips to learn the sounds from, spread evenly over all texts

SOUNDS = re.compile("kh|gh|ch|jh|ṭh|ḍh|th|dh|ph|bh|ai|au|[a-zāīūṛṝḷṅñṭḍṇśṣṃḥ]")
LONG = {"ā", "ī", "ū", "ṝ", "e", "ai", "o", "au"}
VOWELS = LONG | {"a", "i", "u", "ṛ", "ḷ"}
HISS = {"s", "ś", "ṣ", "c", "ch"}
STOPS = {"k", "kh", "ṭ", "ṭh", "t", "th", "p", "ph", "g", "gh", "j", "jh", "ḍ", "ḍh", "d", "dh", "b", "bh"}
SIMILAR = {
    "kh": "k", "gh": "g", "ch": "c", "jh": "j", "ṭh": "ṭ", "ḍh": "ḍ", "th": "t", "dh": "d", "ph": "p", "bh": "b",
    "ṭ": "t", "ḍ": "d", "ṅ": "n", "ñ": "n", "ṇ": "n", "ṃ": "m", "ṣ": "ś", "ś": "s", "c": "ś", "j": "d", "b": "d",
    "g": "d", "p": "t", "k": "t", "ṝ": "ṛ", "ḷ": "ṛ", "ṛ": "i", "ai": "e", "au": "o", "ū": "u", "ī": "i", "e": "i",
    "o": "u", "l": "r", "y": "i", "ḥ": "h", "v": "u",
}


def words_of(text):
    """The sounds of each printed word, as they are chanted."""
    words = [SOUNDS.findall(word) for word in text.lower().split()]
    for word, following in zip(words, words[1:]):
        # Before a hiss the breath of ḥ turns into that hiss, and the two are heard as one long sound.
        if word[-1] == "ḥ" and following[0] in {"s", "ś", "ṣ"}:
            word.pop()
    return words


def usual_length(words):
    """How long each sound usually lasts, in seconds. The last vowel of a line is held."""
    flat = [sound for word in words for sound in word]
    closing = {sum(map(len, words[: n + 1])) - 1 for n in range(len(words))}
    last = max(i for i, sound in enumerate(flat) if sound in VOWELS)
    lengths = []
    for i, sound in enumerate(flat):
        if sound not in VOWELS:
            hummed = sound == "ṃ" and i in closing  # this voice holds the hum at the end of a word
            lengths.append(0.2 if hummed else 0.15 if sound == "ḥ" else 0.12 if sound in HISS else 0.08)
            continue
        after = [s in VOWELS for s in flat[i + 1 :]]
        between = after.index(True) if True in after else len(after)
        heavy = between >= 2 or (between and flat[i + 1] in {"ṃ", "ḥ"})
        lengths.append(0.5 if i == last else 0.27 if sound in LONG else 0.17 if heavy else 0.12)
    return lengths


def load(path):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(RATE), "-f", "s16le", "-"],
        check=True, capture_output=True,
    ).stdout
    return np.frombuffer(raw, dtype="<i2").astype(np.float32) / 32768


def spectra(samples):
    """Power in 32 mel bands, every 10 ms."""
    size = 512
    window = 400
    padded = np.concatenate([np.zeros(window // 2), samples, np.zeros(window)])
    count = len(samples) // HOP + 1
    frames = np.stack([padded[i * HOP : i * HOP + window] for i in range(count)])
    power = np.abs(np.fft.rfft(frames * np.hanning(window), size)) ** 2
    mel = lambda f: 2595 * np.log10(1 + f / 700)  # noqa: E731
    points = 700 * (10 ** (np.linspace(mel(80), mel(7600), 34) / 2595) - 1)
    bins = np.fft.rfftfreq(size, 1 / RATE)
    rise = (bins[None] - points[:-2, None]) / (points[1:-1] - points[:-2])[:, None]
    fall = (points[2:, None] - bins[None]) / (points[2:] - points[1:-1])[:, None]
    return power @ np.maximum(0, np.minimum(rise, fall)).T, points[1:-1]


def slope(x):
    p = np.pad(x, ((2, 2), (0, 0)), mode="edge")
    return (2 * (p[4:] - p[:-4]) + p[3:-1] - p[1:-3]) / 10


def cepstra(bands):
    logs = np.log(bands + 1e-7)
    n = logs.shape[1]
    basis = np.cos(np.pi * np.arange(13)[:, None] * (np.arange(n) + 0.5) / n)
    c = logs @ basis.T
    c = (c - c.mean(0)) / (c.std(0) + 1e-6)
    d = slope(c)
    return np.hstack([c, d * 3, slope(d) * 6])


# Method 1: a model of each sound, learned from the clips.


def best_path(scores, skippable, stay=-0.1, move=-2.3):
    """The best way through the states in order. A pause (skippable) may be left out."""
    T, S = scores.shape
    total = np.full(S, -np.inf)
    total[0] = scores[0, 0]
    if skippable[0]:
        total[1] = scores[0, 1]
    came = np.zeros((T, S), dtype=np.int8)
    jump = np.zeros(S, dtype=bool)
    jump[2:] = skippable[1:-1]
    for t in range(1, T):
        options = np.full((3, S), -np.inf)
        options[0] = total + stay
        options[1, 1:] = total[:-1] + move
        options[2, 2:] = np.where(jump[2:], total[:-2] + move, -np.inf)
        came[t] = options.argmax(0)
        total = options.max(0) + scores[t]
    s = S - 1
    if skippable[-1] and total[S - 2] > total[S - 1]:
        s = S - 2
    path = np.empty(T, dtype=int)
    for t in range(T - 1, -1, -1):
        path[t] = s
        s -= int(came[t, s])
    return path


def lay_out(clip, names, ids):
    """The states that the sounds of a clip go through, with a pause that may be left out around each word."""
    states, skippable, clip["first"] = [0], [True], []
    for w, word in enumerate(clip["words"]):
        if w:
            states.append(0)
            skippable.append(True)
        clip["first"].append(len(states))
        for sound in word:
            states += [ids[names[sound]] * STATES + k for k in range(STATES)]
            skippable += [False] * STATES
    states.append(0)
    skippable.append(True)
    clip["states"], clip["skip"] = np.array(states), np.array(skippable)


def first_guess(clip):
    """Spreads the sounds over the clip by their usual lengths."""
    lengths, weight = iter(usual_length(clip["words"])), [0.02]
    for w, word in enumerate(clip["words"]):
        weight += [0.01] if w else []
        for _ in word:
            weight += [next(lengths) / STATES] * STATES
    weight = np.array([*weight, 0.02])
    loud = np.flatnonzero(clip["loud"] > clip["loud"].max() - 30)
    begin, end = loud[0], loud[-1] + 1
    path = np.zeros(len(clip["loud"]), dtype=int)
    edges = np.cumsum(weight) / weight.sum()
    path[begin:end] = np.minimum(np.searchsorted(edges, (np.arange(end - begin) + 0.5) / (end - begin)), len(weight) - 1)
    path[end:] = len(weight) - 1
    return path


def follow(clip, mean, var):
    """The state that each moment of the clip is in."""
    x, m, v = clip["features"], mean[clip["states"]], var[clip["states"]]
    precise = 1 / v
    scores = -0.5 * ((x**2) @ precise.T - 2 * x @ (m * precise).T + (m**2 * precise + np.log(v)).sum(1))
    return best_path(scores * 0.5, clip["skip"])


sample = []  # filled before the worker processes start, so that they all have it


def follow_sample(n, mean, var):
    return follow(sample[n], mean, var)


def learn():
    """Learns a model of each sound from the sample."""
    counts = {}
    for clip in sample:
        for sound in sum(clip["words"], []):
            counts[sound] = counts.get(sound, 0) + 1
    names = {}
    for sound in sorted(VOWELS | set(SIMILAR) | set(counts)):
        name = sound
        while counts.get(name, 0) < FEWEST and name in SIMILAR:
            name = SIMILAR[name]
        names[sound] = name
    ids = {name: i for i, name in enumerate(["pause", *sorted(set(names.values()))])}
    for clip in sample:
        lay_out(clip, names, ids)

    everything = np.concatenate([clip["features"] for clip in sample])
    floor = everything.var(0) * 0.05
    size = len(ids) * STATES
    paths = [first_guess(clip) for clip in sample]
    with multiprocessing.Pool() as pool:
        for _ in range(ROUNDS):
            label = np.concatenate([clip["states"][path] for clip, path in zip(sample, paths)])
            mean, var = np.tile(everything.mean(0), (size, 1)), np.tile(everything.var(0), (size, 1))
            for s in np.unique(label):
                part = everything[label == s]
                if len(part) >= 5:
                    mean[s], var[s] = part.mean(0), np.maximum(part.var(0), floor)
            paths = pool.starmap(follow_sample, [(n, mean, var) for n in range(len(sample))], chunksize=20)
    return names, ids, mean, var


def fit(clip, model):
    names, ids, mean, var = model
    lay_out(clip, names, ids)
    path = follow(clip, mean, var)
    clip["learned"] = [float(np.searchsorted(path, first) * STEP) for first in clip["first"]]


# Method 2: loudness, hiss and the usual length of syllables.


def measure(clip):
    """Splits the clip into its sounds by broad kind, choosing the most natural lengths. Nothing is learned."""
    bands, centres = clip["bands"], clip["centres"]
    db = lambda x: 10 * np.log10(x + 1e-9)  # noqa: E731
    voice = db(bands[:, (centres > 250) & (centres < 3000)].sum(1))
    hiss = db(bands[:, centres > 3500].sum(1))
    voice, top = voice - np.percentile(voice, 90), hiss - voice
    tilt = (top - np.median(top)) / 10
    level = np.clip(voice / 10, -3, 0.5)
    kinds = {
        "vowel": -((level - 0) ** 2) - np.clip(tilt, 0, 3) ** 2,
        "soft": -((level + 0.7) ** 2) - np.clip(tilt, 0, 3) ** 2,
        "stop": -((np.clip(level, -2, 0.5) + 1.6) ** 2),
        "hiss": -((np.clip(tilt, -1, 1.6) - 1.6) ** 2),
        "breath": -((np.clip(level, -2.5, 0.5) + 1.6) ** 2) - 0.3 * (np.clip(tilt, -1, 1) - 0.7) ** 2,
        "pause": -((np.clip(level, -3, 0.5) + 3) ** 2),
    }
    sums = {k: np.concatenate([[0], np.cumsum(v)]) for k, v in kinds.items()}

    units, starts = [("pause", 0.12, 0.2)], []
    lengths = iter(usual_length(clip["words"]))
    for word in clip["words"]:
        starts.append(len(units))
        for sound in word:
            if sound in VOWELS:
                kind, spread = "vowel", 0.45
            elif sound in HISS:
                kind, spread = "hiss", 0.4
            else:
                kind, spread = "breath" if sound == "ḥ" else "stop" if sound in STOPS else "soft", 0.5
            units.append((kind, next(lengths), spread))
    units.append(("pause", 0.15, 1.0))

    T = len(level)
    total = np.full(T + 1, -np.inf)
    total[0] = 0
    back = []
    longest = 90
    # The usual lengths are scaled to the length of this clip.
    scale = (np.flatnonzero(voice > -30)[-1] - np.flatnonzero(voice > -30)[0]) * STEP / sum(u[1] for u in units[1:-1])
    for kind, usual, spread in units:
        lengths = np.arange(0 if kind == "pause" else 2, longest)
        if kind == "pause":
            cost = -0.5 * (lengths * STEP / 0.3) ** 2
        else:
            cost = -0.5 * (np.log(lengths * STEP / (usual * scale)) / spread) ** 2
        new, source = np.full(T + 1, -np.inf), np.zeros(T + 1, dtype=int)
        for length, c in zip(lengths, cost):
            if length > T:
                break
            value = total[: T + 1 - length] + 0.35 * (sums[kind][length:] - sums[kind][: T + 1 - length]) + c
            better = value > new[length:]
            new[length:][better] = value[better]
            source[length:][better] = length
        total = new
        back.append(source)
    t, begins = T, []
    for source in reversed(back):
        t -= source[t]
        begins.append(t)
    begins.reverse()
    clip["measured"] = [float(begins[s] * STEP) for s in starts]


def prepare(path, record):
    bands, centres = spectra(load(path))
    return {
        "id": record["id"], "text": record["text"], "words": words_of(record["text"]), "bands": bands, "centres": centres,
        "features": cepstra(bands), "loud": 10 * np.log10(bands.sum(1) + 1e-9),
    }


def time_words(path, record, model):
    """Times the words of one clip by both methods."""
    clip = prepare(path, record)
    fit(clip, model)
    measure(clip)
    # The first word lights up as soon as its line begins, so its time does not matter.
    apart = max([abs(x - y) for x, y in zip(clip["learned"][1:], clip["measured"][1:])], default=0.0)
    return {k: clip[k] for k in ("id", "text", "learned", "measured")} | {"apart": apart, "good": apart <= AGREE}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("clips")
    ap.add_argument("--out", default=os.path.join(ROOT, "content", "audio", "timings.json"))
    ap.add_argument("--report", help="where to write both methods' times for every line")
    a = ap.parse_args()

    records = []
    for path in sorted(glob.glob(f"{a.clips}/**/*.json", recursive=True)):
        with open(path, encoding="utf-8") as f:
            record = json.load(f)
        if "verse" not in record.get("extra", {}):
            continue  # a single word, made to compare voices
        # A clip that failed its check may lack a word, and is never played.
        if not re.fullmatch(r"[a-z0-9-]+", record.get("id", "")) or record["screen"]["result"] != "pass":
            continue
        records.append((path[:-5] + ".mp3", record))
    step = max(1, len(records) // SAMPLE)
    with multiprocessing.Pool() as pool:
        sample.extend(pool.starmap(prepare, records[::step], chunksize=10))
    model = learn()
    with multiprocessing.Pool() as pool:
        report = pool.starmap(time_words, [(*record, model) for record in records], chunksize=20)
    lines = {
        line["id"]: {"sha256": record["sha256"][:8], "words": [round(t, 2) for t in line["learned"]]}
        for line, (_, record) in zip(report, records)
        if line["good"]
    }
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    with open(a.out, "w", encoding="utf-8") as f:
        rows = ",\n".join(f" {json.dumps(k)}: {json.dumps(v)}" for k, v in sorted(lines.items()))
        f.write('{"lines": {\n' + rows + "\n}}\n")
    if a.report:
        with open(a.report, "w", encoding="utf-8") as f:
            json.dump(report, f, ensure_ascii=False, indent=1)
    print(f"{len(lines)} of {len(records)} lines have word times")


if __name__ == "__main__":
    main()
