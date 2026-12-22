import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { listItems, reviewFile, type Decision } from '../../app/review/model'
import { run } from '../../tools/review/apply'
import { loadContent } from '../../tools/review/content'

const long = 'rathāṅgapāṇirakṣobhyaḥ'
const verse = (id: string, text: string) => ({
  source: { page: 7 },
  id,
  review: { audio: 'unreviewed', by: 'nobody', breaks: 'unreviewed' },
  lines: [{ metre: 'x', easy: text, printed: text, words: [{ form: text, parts: [text], at: [0], confidence: 'high', note: 'kept', zed: 1 }] }],
  zebra: null,
})

let root: string
let output: string[]
const at = (name: string) => join(root, name)
const read = (name: string) => readFileSync(at(name), 'utf8')
const write = (name: string, data: unknown) => writeFileSync(at(name), typeof data === 'string' ? data : `${JSON.stringify(data, null, 2)}\n`)
const apply = (...args: string[]) => {
  output = []
  return run(args, root, (line) => output.push(line))
}
const answer = (id: string, more: Partial<Decision> = {}): Decision => ({
  id, verdict: 'approve', at: '2026-12-21T10:00:00.000Z',
  seen: listItems(loadContent(root).content).find((item) => item.id === id)!.seen, ...more,
})
const send = (...decisions: Decision[]) => {
  write('export.json', reviewFile(decisions))
  return apply(at('export.json'))
}
const files = ['content/texts/one.json', 'content/texts/deep/many.json', 'content/review/decisions.json']
const snapshot = () => files.map(read)

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'review-'))
  for (const folder of ['content/texts/deep', 'content/review', 'content/audio']) mkdirSync(at(folder), { recursive: true })
  write(files[0]!, { section: 's', verses: [verse('a', long)] })
  write('content/texts/text.json', { id: 't' })
  write('content/texts/names.data.json', [])
  write(files[1]!, { title: 'T', verses: [verse('b', 'namaḥ')], end: 1 })
  write(files[2]!, reviewFile([]))
  write('content/audio/comparisons.json', { comparisons: [{ id: 'v', text: 'namaḥ', verse: 'b', options: [{ voice: 'x', src: 'x.mp3' }] }] })
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

test('changes only what was answered, keeps everything else, and leaves other files untouched', () => {
  const other = at(files[1]!)
  utimesSync(other, 1, 1)
  expect(send(answer('a/1/pieces/1', { verdict: 'correct', correction: 'rathāṅga-pāṇi-rakṣobhyaḥ' }))).toBe(0)
  const expected = { section: 's', verses: [verse('a', long)] }
  expected.verses[0]!.lines[0]!.easy = 'rathāṅga-pāṇi-rakṣobhyaḥ'
  expect(read(files[0]!)).toBe(`${JSON.stringify(expected, null, 2)}\n`)
  expect(statSync(other).mtimeMs).toBe(1000)

  send(answer('a/1/line'))
  expected.verses[0]!.review.breaks = 'approved'
  expect(read(files[0]!)).toBe(`${JSON.stringify(expected, null, 2)}\n`)
})

test('says what happened to every answer', () => {
  const stale = { ...answer('b/1/line'), seen: 'old' }
  send(
    answer('a/1/pieces/1', { verdict: 'redo', note: 'Ask a teacher' }),
    answer('a/1/line'), stale, answer('voice/v', { choice: 'x' }),
  )
  expect(output).toEqual(expect.arrayContaining([
    'Approved: 1', 'Corrected: 0', 'To redo: 1', '  a/1/pieces/1: Ask a teacher', 'Voices picked: 1', '  voice/v: x',
    'Rejected: 1', '  b/1/line: The content changed after it was reviewed.',
  ]))
  expect(JSON.parse(read(files[0]!)).verses[0].review.breaks).toBe('unreviewed')
  expect(JSON.parse(read(files[2]!)).decisions.map((d: Decision) => d.id)).toEqual(['a/1/line', 'a/1/pieces/1', 'voice/v'])
})

test('applying the same export twice changes nothing and rejects nothing', () => {
  send(answer('a/1/pieces/1', { verdict: 'correct', correction: 'rathāṅga-pāṇi-rakṣobhyaḥ' }), answer('b/1/line'))
  const before = snapshot()
  expect(apply(at('export.json'))).toBe(0)
  expect(snapshot()).toEqual(before)
  expect(output).toEqual(expect.arrayContaining(['Corrected: 0', 'Already applied: 2', 'Rejected: 0', 'Files changed: 0']))
})

test('an older export cannot undo a newer answer', () => {
  const old = answer('a/1/pieces/1', { verdict: 'correct', correction: 'rathāṅga-pāṇirakṣobhyaḥ', at: '2026-12-20T10:00:00.000Z' })
  send(answer('a/1/pieces/1'))
  const before = snapshot()
  send(old)
  expect(snapshot()).toEqual(before)
  expect(output).toContain('  a/1/pieces/1: A newer answer is already recorded.')
})

test('a dry run writes nothing', () => {
  const before = snapshot()
  write('export.json', reviewFile([answer('b/1/line')]))
  expect(apply(at('export.json'), '--dry-run')).toBe(0)
  expect(output).toEqual(expect.arrayContaining(['Approved: 1', 'Files that would change: 2']))
  expect(snapshot()).toEqual(before)
})

test('--labels takes back an approval after the content is edited', () => {
  send(answer('b/1/line'))
  const file = JSON.parse(read(files[1]!))
  expect(file.verses[0].review.breaks).toBe('approved')
  file.verses[0].lines[0].words[0].parts = ['nam', 'aḥ']
  write(files[1]!, file)
  expect(apply('--labels')).toBe(0)
  expect(JSON.parse(read(files[1]!)).verses[0].review).toEqual({ audio: 'unreviewed', by: 'nobody', breaks: 'unreviewed' })
})

test('a damaged file stops everything before anything is written', () => {
  const good = JSON.stringify(reviewFile([answer('b/1/line')]))
  for (const damaged of ['export.json', 'content/review/decisions.json', 'content/texts/one.json', 'content/audio/comparisons.json']) {
    write('export.json', good)
    const kept = read(damaged)
    write(damaged, '{"format": ')
    const before = snapshot()
    expect(apply(at('export.json')), damaged).toBe(1)
    expect(snapshot()).toEqual(before)
    write(damaged, kept)
  }
  expect(apply(at('missing.json'))).toBe(1)
})

test('refuses two verses with one id, because an answer would count for both', () => {
  write(files[1]!, { verses: [verse('a', 'namaḥ')] })
  expect(apply('--labels')).toBe(1)
  expect(output[0]).toMatch(/Two items/)
})

test('works before any verses exist', () => {
  rmSync(at('content/texts'), { recursive: true })
  rmSync(at('content/audio'), { recursive: true })
  expect(apply('--labels')).toBe(0)
})

test('a corrected meaning is written to its file, and a checker\'s file is refused', () => {
  mkdirSync(at('content/meanings/en'), { recursive: true })
  const meanings = { verses: { a: { explanation: 'Old' }, b: { explanation: 'Kept' } } }
  writeFileSync(at('content/meanings/en/t.json'), `${JSON.stringify(meanings, null, 1)}\n`)
  const fix = answer('sense/t/a', { verdict: 'correct', correction: { explanation: 'New' } })
  const before = snapshot()
  write('export.json', { format: 'shloka-path-check', version: 1, by: 'x', decisions: [fix] })
  expect(apply(at('export.json'))).toBe(1)
  expect(snapshot()).toEqual(before)

  expect(send(fix)).toBe(0)
  meanings.verses.a.explanation = 'New'
  expect(read('content/meanings/en/t.json')).toBe(`${JSON.stringify(meanings, null, 1)}\n`)
  expect(JSON.parse(read(files[0]!)).verses[0].review.breaks).toBe('unreviewed')
  expect(output).toContain('Files changed: 2')
})
