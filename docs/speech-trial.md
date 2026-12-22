# Speech checking trial, stage 1

Run on 2026-12-22 with computer-made chanting. It does not yet show that speech checking works for a person. Stage 2, with Somesh's voice, decides that.

## Result

Scored with the starting settings in `app/coach/score.ts`. Nothing had been tuned, so both halves are a fair test. The held-out half stays reserved for checking later changes.

| | Plan's limit (set for stage 2) | Held-out half | Tuning half |
|---|---|---|---|
| Correct syllables marked wrong | at most 5% | 0.9% (5 of 547) | 0.9% (5 of 544) |
| Mistakes caught or marked unclear | at least 70% | 86% (62 of 72) | 89% (64 of 72) |
| Mistakes caught outright | none | 83% (60 of 72) | 83% (60 of 72) |
| Correct syllables marked unclear | none | 0.7% (4 of 547) | 3.9% (21 of 544) |

The last row matters because a checker that always said "unclear" would pass both limits.

With only 72 mistakes, the held-out 86% could plausibly be anywhere from 76% to 92%.

## By kind of mistake

Both halves together.

| Mistake | Caught or unclear |
|---|---|
| Dropped syllable | 22 of 22 |
| Swapped syllables | 22 of 22 |
| Short vowel for a long one | 21 of 23 |
| Long vowel for a short one | 20 of 22 |
| Missing ḥ | 18 of 22 |
| ś or ṣ said as s | 10 of 13 |
| Lost breath, such as bh said as b | 13 of 20 |

## Why real learners may score worse

- The voice and the listening model come from the same author, and the model's training data includes recordings from voice projects. It may already know this voice.
- The clips have no room noise, no phone microphone and no hesitation.
- A planted mistake is a clear change of one sound. A learner's mistake can be smaller.
- Some misses may be the voice's fault. It was given the altered text, but nobody has listened to confirm that it said each mistake.
- The syllable on each side of a planted mistake is left out of the counts, because the mistake can change how it sounds.
- Time on a phone was not measured. On a GitHub server the model took about 1.3 seconds for each 4.6-second clip.

## How it was done

- 24 half verses were picked at random by `make-clips.ts`. Each was chanted once as printed and three times with two mistakes: 96 clips and 144 mistakes, listed in `clips.json`.
- Vāgdhenu made each clip once, with seed 60 and 64 steps. None was remade, even where the listening model misheard it.
- `listen.ts` ran the same listening model and engine that the browser uses, and saved the raw output.
- `score.ts` scored that output with the app's own code.

To score again after a change, get the saved output from the Claude project (`speech-trial/heard`, 6 MB) and run `node tools/speech-trial/score.ts <folder>`. It takes a few seconds and lists every wrong verdict. Look only at the tuning half when changing settings.

To repeat the slow part, chant the `spoken` text of each clip with `tools/audio/render.py --tries 1`, then run `node tools/speech-trial/listen.ts <clips> <output folder>`. That needs ffmpeg.
