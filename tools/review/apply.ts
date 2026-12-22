import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { applyDecisions, labels, latest, readReviewFile, standing, type Decision, type Verse } from '../../app/review/model.ts'
import { changes, loadContent, save } from './content.ts'

const usage = 'Use: node tools/review/apply.ts <export.json> [--dry-run], or node tools/review/apply.ts --labels [--dry-run]'

/** Returns the exit code. Everything is read and worked out before anything is written. */
export function run(args: string[], root: string, print: (line: string) => void): number {
  try {
    const { values, positionals } = parseArgs({
      args,
      allowPositionals: true,
      options: { 'dry-run': { type: 'boolean' }, labels: { type: 'boolean' } },
    })
    if (positionals.length !== (values.labels ? 0 : 1)) throw new Error(usage)
    const answers = values.labels ? [] : readReviewFile(readFileSync(positionals[0]!, 'utf8'))
    const loaded = loadContent(root)
    const { content, record } = loaded

    const recorded = latest(record)
    const stands = standing(content, record)
    const fresh: Decision[] = []
    const rejected: { decision: Decision; why: string }[] = []
    let already = 0
    for (const decision of latest(answers).values()) {
      const before = recorded.get(decision.id)
      if (!before || latest([decision, before]).get(decision.id) === decision) fresh.push(decision)
      else if (before.at !== decision.at) rejected.push({ decision, why: 'A newer answer is already recorded.' })
      else if (before.verdict !== decision.verdict) rejected.push({ decision, why: 'A different answer with the same time is already recorded.' })
      else if (!stands.has(decision.id)) rejected.push({ decision, why: 'It was applied before, but the content has changed since.' })
      else already++
    }

    const outcome = applyDecisions(content, fresh)
    rejected.push(...outcome.rejected)
    const newRecord = [...latest([...record, ...outcome.accepted]).values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    const label = labels({ ...content, verses: outcome.verses }, newRecord)
    const verses: Verse[] = outcome.verses.map((verse) => ({ ...verse, review: { ...verse.review, ...label.get(verse.id)! } }))
    const changed = changes(loaded, verses, outcome.meanings ?? {}, newRecord)
    if (!values['dry-run']) save(changed)

    if (!values.labels) {
      const isVoice = (d: Decision) => d.id.startsWith('voice/')
      const redo = outcome.accepted.filter((d) => d.verdict === 'redo')
      const voices = outcome.accepted.filter((d) => d.verdict === 'approve' && isVoice(d))
      print(`Approved: ${outcome.accepted.filter((d) => d.verdict === 'approve' && !isVoice(d)).length}`)
      print(`Corrected: ${outcome.accepted.filter((d) => d.verdict === 'correct').length}`)
      for (const d of outcome.accepted.filter((d) => d.verdict === 'correct')) print(`  ${d.id}${d.id.includes('/pieces/') ? '' : d.id.startsWith('sense/') ? ': its translations are out of date' : ': check that its note still fits'}`)
      print(`To redo: ${redo.length}`)
      for (const d of redo) print(`  ${d.id}: ${d.note}`)
      print(`Voices picked: ${voices.length}`)
      for (const d of voices) print(`  ${d.id}: ${d.choice}`)
      print(`Already applied: ${already}`)
      print(`Rejected: ${rejected.length}`)
      for (const { decision, why } of rejected) print(`  ${decision.id}: ${why}`)
    }
    const all = [...label.values()]
    const count = (part: 'breaks' | 'audio') => all.filter((review) => review[part] === 'approved').length
    print(`Verses approved: word breaks ${count('breaks')} of ${all.length}, audio ${count('audio')} of ${all.length}`)
    print(`Files ${values['dry-run'] ? 'that would change' : 'changed'}: ${changed.length}`)
    for (const { path } of changed) print(`  ${path}`)
    return 0
  } catch (error) {
    print((error as Error).message)
    return 1
  }
}

const file = fileURLToPath(import.meta.url)
if (process.argv[1] && resolve(process.argv[1]) === file) {
  process.exitCode = run(process.argv.slice(2), resolve(file, '../../..'), console.log)
}
