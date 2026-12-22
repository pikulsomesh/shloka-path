// Scores the saved model output with the app's own scoring and prints the results.
// Usage: node tools/speech-trial/score.ts <output folder of listen.ts> [results.json]

import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { scoreLine } from '../../app/coach/score.ts'
import type { TrialClip } from './make-clips.ts'
import { measure } from './measure.ts'
import type { Rate, Verdict } from './measure.ts'

const [heard, results] = process.argv.slice(2)
const read = (path: string | URL) => JSON.parse(readFileSync(path, 'utf8'))
const index = read(join(heard, 'index.json'))
const vocab: string[] = read(join(heard, 'vocab.json'))
const all: TrialClip[] = read(new URL('./clips.json', import.meta.url))
const clips = all.filter((c) => index[c.id])
if (clips.length < all.length) console.log(`Only ${clips.length} of ${all.length} clips are ready`)

const verdicts = new Map<string, Verdict[]>()
const wrong: string[] = []
for (const clip of clips) {
  const { frames, classes, step } = index[clip.id]
  const bytes = gunzipSync(readFileSync(join(heard, `${clip.id}.i16.gz`)))
  const data = Float32Array.from(new Int16Array(new Uint8Array(bytes).buffer), (x) => x / step)
  const score = scoreLine(clip.printed, { data, frames, classes }, vocab)
  // A line that could not be matched at all tells the learner nothing, so it counts as unclear.
  const marks: Verdict[] =
    score.status === 'scored' ? score.syllables.map((s) => s.verdict) : Array(16).fill('unclear')
  verdicts.set(clip.id, marks)

  const missed = clip.mistakes.filter((m) => m.syllables.every((n) => marks[n] === 'good'))
  const planted = new Set(clip.mistakes.flatMap((m) => m.syllables))
  const near = (i: number) => planted.has(i - 1) || planted.has(i + 1)
  marks.forEach((mark, i) => {
    const s = score.syllables[i]
    const what = `${clip.set} ${clip.id} syllable ${i} ${s?.text ?? ''} heard ${s?.heard ?? '-'} margin ${s?.margin?.toFixed(1) ?? '-'}`
    const slip = missed.find((m) => m.syllables[0] === i)
    if (slip) wrong.push(`missed   ${what} (${slip.type})`)
    if (!planted.has(i) && !near(i) && mark === 'practise') wrong.push(`too hard ${what}`)
  })
}

const show = (r: Rate) =>
  `${(100 * r.share).toFixed(1)}% (${r.hits} of ${r.of}, likely ${(100 * r.low).toFixed(0)} to ${(100 * r.high).toFixed(0)}%)`
const report = Object.fromEntries(
  (['tune', 'held-out'] as const).map((set) => {
    const m = measure(clips.filter((c) => c.set === set), verdicts)
    console.log(`\n${set}: ${m.clips} clips`)
    console.log(`  correct syllables marked practise  ${show(m.correctMarkedWrong)}`)
    console.log(`  correct syllables marked unclear   ${show(m.correctUnclear)}`)
    console.log(`  mistakes marked practise           ${show(m.caught)}`)
    console.log(`  mistakes marked practise or unclear ${show(m.caughtOrUnclear)}`)
    for (const [type, r] of Object.entries(m.byType)) console.log(`    ${type.padEnd(18)} ${show(r.caughtOrUnclear)}`)
    return [set, m]
  }),
)
console.log(`\nWrong verdicts\n${wrong.sort().join('\n')}`)
if (results) writeFileSync(results, JSON.stringify(report, null, 1) + '\n')
