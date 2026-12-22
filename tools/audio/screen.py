"""Compares what the listening model heard with the line that was meant to be chanted.

A pass means the two agree closely. It is a filter for bad clips, not proof that a clip is right:
the listening model makes mistakes of its own, so every clip stays unreviewed until a person hears it.
"""
import re

import numpy as np
from indic_transliteration import sanscript

# About two wrong letters in a 16-syllable half verse. The listening model's authors report 4.36%.
MAX_ERROR = 0.06
MAX_PAUSE = 0.45  # seconds of silence inside a half verse
# The closing line of a chapter, or a whole line of a very long metre, needs a breath.
LONG_LINE = 32  # syllables
MAX_BREATH = 0.7

VOWELS = "aAiIuUfFxXeEoO"


def to_slp1(text):
    """Devanagari, Kannada or Roman with marks, to SLP1, where one sound is one letter."""
    if re.search("[\u0900-\u097f]", text):
        # The listening model sometimes writes one vowel sign twice, or leaves ञ or ङ without its stop mark.
        # Neither is a sound of its own in Sanskrit (ज्ञ is, and is left alone), so they are slips in writing, not in the chanting.
        text = re.sub("([\u093e-\u094d])\\1+", r"\1", text)
        text = re.sub("(?<!\u094d)([ङञ])(?![\u093e-\u094d])", "\\1\u094d", text)
        scheme = sanscript.DEVANAGARI
    elif re.search("[\u0c80-\u0cff]", text):
        scheme = sanscript.KANNADA
    else:
        scheme, text = sanscript.IAST, text.lower()
    # The converter writes the sign ॐ as "AUM".
    return sanscript.transliterate(text, scheme, sanscript.SLP1).replace("AUM", "oM")


def normalise(text):
    """Makes spellings that are chanted alike equal, and keeps real differences such as vowel length."""
    s = re.sub(r"m(?=\s|$)", "M", to_slp1(text))
    s = re.sub(r"[^A-Za-z]", "", s)
    s = s.replace("F", "rU")
    s = re.sub(r"H(?=[sSz])", lambda m: s[m.end()], s)
    s = re.sub(r"H(?=[tT])", "s", s)
    s = re.sub(r"H(?=[cC])", "S", s)
    s = re.sub(r"H(?=[wW])", "z", s)
    s = re.sub(r"[NYRnm](?=[kKgGcCjJwWqQtTdDpPbB])", "M", s)
    s = re.sub(r"h([Rn])", r"\1h", s)
    return re.sub(rf"([{VOWELS}])h\1$", r"\1H", s)


def distance(a, b):
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        last, row[0] = row[0], i
        for j, y in enumerate(b, 1):
            last, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, last + (x != y))
    return row[-1]


def syllables(slp):
    return sum(c in VOWELS for c in slp)


def without_om(expected):
    """The line as the listening model may write it when it does not catch the word oṃ: with nothing there, or only an o."""
    line = expected.lower()
    return [re.sub(r"(?<!\S)oṃ(?!\S)", other, line) for other in ("", "o", "vo")] if re.search(r"(?<!\S)oṃ(?!\S)", line) else []


def compare(expected, heard, pause=0.0):
    """The listening model often drops the word oṃ. When everything else is right, the only problem is then "om",
    and tools/audio/om.py decides from the sound itself whether the oṃ is there."""
    result = judge(expected, heard, pause)
    if result["result"] == "mismatch":
        for line in without_om(expected):
            rest = judge(line, heard, pause)
            # An o that is not in the rest of the line may stand for the oṃ, but then another sound is missing.
            if rest["result"] == "pass" and normalise(heard).count("o") <= normalise(line).count("o"):
                return rest | {"result": "mismatch", "problems": ["om"]}
    return result


def judge(expected, heard, pause=0.0):
    want, got = normalise(expected), normalise(heard)
    error = distance(want, got) / max(len(want), 1)
    problems = []
    if error > MAX_ERROR:
        problems.append("letters")
    if syllables(want) != syllables(got):
        problems.append("syllables")
    if pause > (MAX_BREATH if syllables(want) > LONG_LINE else MAX_PAUSE):
        problems.append("pause")
    return {
        "result": "mismatch" if problems else "pass",
        "score": round(max(0.0, 1 - error), 3),
        "heard": heard,
        "problems": problems,
    }


def longest_pause(audio, rate):
    step = int(0.02 * rate)
    level = [np.sqrt((audio[i : i + step] ** 2).mean()) for i in range(0, len(audio) - step, step)]
    longest = run = 0
    for x in level:
        run = run + 1 if x < 0.01 else 0
        longest = max(longest, run)
    return longest * 0.02


def rescreen(text, old, pause=None):
    """Judges an earlier transcript again, for clips made before a rule here changed.
    Without the length of its longest pause, a clip that failed for a pause fails again."""
    new = compare(text, old["heard"], pause or 0.0)
    if pause is None and "pause" in old["problems"]:
        new["problems"].append("pause")
        new["result"] = "mismatch"
    return new
