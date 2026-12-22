// Turns syllable verdicts into the numbers the plan asks for.

import type { MistakeType } from './alter.ts'
import type { TrialClip } from './make-clips.ts'

export type Verdict = 'good' | 'practise' | 'unclear'

/** `share` with the range it could plausibly lie in (95% Wilson interval). */
export interface Rate {
  hits: number
  of: number
  share: number
  low: number
  high: number
}

export interface Measures {
  clips: number
  /** Syllables said correctly but marked "practise". The plan allows at most 1 in 20. */
  correctMarkedWrong: Rate
  correctUnclear: Rate
  correctGood: Rate
  /** Mistakes marked "practise". */
  caught: Rate
  /** Mistakes marked "practise" or "unclear". The plan asks for at least 7 in 10. */
  caughtOrUnclear: Rate
  /** The same, by kind of mistake. */
  byType: Partial<Record<MistakeType, { caught: Rate; caughtOrUnclear: Rate }>>
}

export function rate(hits: number, of: number): Rate {
  if (!of) return { hits, of, share: NaN, low: NaN, high: NaN }
  const z = 1.96
  const p = hits / of
  const mid = p + (z * z) / (2 * of)
  const spread = z * Math.sqrt((p * (1 - p) + (z * z) / (4 * of)) / of)
  const scale = 1 + (z * z) / of
  return { hits, of, share: p, low: Math.max(0, (mid - spread) / scale), high: Math.min(1, (mid + spread) / scale) }
}

/**
 * Correct syllables are counted in every clip. In altered clips the syllable on
 * each side of a planted mistake is left out, because the mistake can really
 * change how it sounds, so neither verdict would be right or wrong.
 */
export function measure(clips: TrialClip[], verdicts: Map<string, Verdict[]>): Measures {
  const correct: Verdict[] = []
  const mistakes: { type: MistakeType; verdicts: Verdict[] }[] = []

  for (const clip of clips) {
    const marks = verdicts.get(clip.id)
    if (!marks) throw new Error(`No verdicts for ${clip.id}`)
    const near = new Set(clip.mistakes.flatMap((m) => m.syllables.flatMap((s) => [s - 1, s, s + 1])))
    marks.forEach((mark, syllable) => {
      if (!near.has(syllable)) correct.push(mark)
    })
    for (const m of clip.mistakes) {
      const damaged = m.syllables.map((s) => marks[s])
      if (damaged.includes(undefined as never)) throw new Error(`${clip.id} has too few verdicts`)
      mistakes.push({ type: m.type, verdicts: damaged })
    }
  }

  const share = (mark: Verdict) => rate(correct.filter((v) => v === mark).length, correct.length)
  const caught = (list: typeof mistakes, ...marks: Verdict[]) =>
    rate(list.filter((m) => m.verdicts.some((v) => marks.includes(v))).length, list.length)

  const byType: Measures['byType'] = {}
  for (const type of new Set(mistakes.map((m) => m.type))) {
    const some = mistakes.filter((m) => m.type === type)
    byType[type] = { caught: caught(some, 'practise'), caughtOrUnclear: caught(some, 'practise', 'unclear') }
  }

  return {
    clips: clips.length,
    correctMarkedWrong: share('practise'),
    correctUnclear: share('unclear'),
    correctGood: share('good'),
    caught: caught(mistakes, 'practise'),
    caughtOrUnclear: caught(mistakes, 'practise', 'unclear'),
    byType,
  }
}
