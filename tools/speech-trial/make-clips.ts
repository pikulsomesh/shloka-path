// Chooses the lines for the speech checking trial and plants the mistakes.
// Usage: node tools/speech-trial/make-clips.ts <shlokas.json from pbommidi/vishnu-sahasra-namam>
// The choice is random but repeatable, so nobody picks lines that suit the result.

import { readFileSync, writeFileSync } from 'node:fs'
import { applyMistakes, candidates, isVowel, MISTAKE_TYPES, toSounds } from './alter.ts'
import type { Candidate, Mistake, MistakeType } from './alter.ts'

export interface TrialClip {
  id: string
  verse: string
  line: number
  /** Scoring may be tuned on "tune" lines only. The result quoted is the "held-out" one. */
  set: 'tune' | 'held-out'
  printed: string
  spoken: string
  mistakes: Mistake[]
}

const LINES = 24
const ALTERED_PER_LINE = 3
const MISTAKES_PER_CLIP = 2
const MIN_GAP = 5
// Verses whose reading is still being compared with the PDF.
const OPEN_READINGS = [43, 54, 92]

function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffle<T>(items: T[], next: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

const farApart = (a: Candidate, b: Candidate) =>
  a.syllables.every((x) => b.syllables.every((y) => Math.abs(x - y) >= MIN_GAP))

export function makeClips(verses: { n: number; iast: string }[], seed = 20261221): TrialClip[] {
  const next = random(seed)
  const lines = verses
    .filter((v) => !OPEN_READINGS.includes(v.n))
    .flatMap((v) => v.iast.split('\n').map((text, line) => ({ n: v.n, line, text: text.replace(/[|\s]+$/, '') })))
    .filter(({ text }) => /^[a-zāīūṛṝḷṅñṭḍṇśṣṃḥ ]+$/.test(text) && toSounds(text).filter(isVowel).length === 16)

  const used = new Map<MistakeType, number>(MISTAKE_TYPES.map((t) => [t, 0]))
  const verseTaken = new Set<number>()
  const clips: TrialClip[] = []
  let chosen = 0

  for (const { n, line, text } of shuffle(lines, next)) {
    if (chosen === LINES) break
    if (verseTaken.has(n)) continue

    const taken: Candidate[] = []
    const altered: Candidate[][] = []
    // Fill each clip with the kinds of mistake used least so far.
    for (let c = 0; c < ALTERED_PER_LINE; c++) {
      const clip: Candidate[] = []
      for (let m = 0; m < MISTAKES_PER_CLIP; m++) {
        const pool = shuffle(candidates(text), next)
          .filter((x) => clip.every((y) => y.type !== x.type && farApart(x, y)))
          .filter((x) => !taken.some((y) => y.type === x.type && y.start === x.start))
          .sort((a, b) => used.get(a.type)! - used.get(b.type)!)
        if (!pool.length) break
        clip.push(pool[0])
        taken.push(pool[0])
        used.set(pool[0].type, used.get(pool[0].type)! + 1)
      }
      altered.push(clip)
    }
    if (altered.some((clip) => clip.length < MISTAKES_PER_CLIP)) {
      for (const m of taken) used.set(m.type, used.get(m.type)! - 1)
      continue
    }

    verseTaken.add(n)
    const stem = `trial-${String(n).padStart(3, '0')}-${line + 1}`
    const common = {
      verse: `vsn-names-${String(n).padStart(3, '0')}`,
      line,
      set: chosen % 2 ? ('held-out' as const) : ('tune' as const),
      printed: text,
    }
    clips.push({ id: `${stem}-correct`, ...common, spoken: text, mistakes: [] })
    altered.forEach((clip, i) => {
      const mistakes = [...clip]
        .sort((a, b) => a.start - b.start)
        .map(({ type, syllables, from, to }) => ({ type, syllables, from, to }))
      clips.push({ id: `${stem}-altered-${i + 1}`, ...common, spoken: applyMistakes(text, clip), mistakes })
    })
    chosen++
  }
  return clips
}

if (import.meta.main) {
  const clips = makeClips(JSON.parse(readFileSync(process.argv[2], 'utf8')))
  writeFileSync(new URL('./clips.json', import.meta.url), JSON.stringify(clips, null, 1) + '\n')
  const count = (set: string) =>
    Object.fromEntries(
      MISTAKE_TYPES.map((t) => [
        t,
        clips.filter((c) => c.set === set).flatMap((c) => c.mistakes).filter((m) => m.type === t).length,
      ]),
    )
  console.log(`${clips.length} clips`, { tune: count('tune'), 'held-out': count('held-out') })
}
