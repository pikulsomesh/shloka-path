/** Review mode: what there is to review, in what order, and how an answer changes the content. No browser code here,
 *  because tools/review uses the same functions. */
import type { Line, Meaning as Sense, Meanings, Verse, Word } from '../../content/types.ts'
import { countSyllables, isVowel, pieceProblem, toSounds } from '../lib/sanskrit.ts'
import { comparable, join, joinAll } from '../../tools/sandhi.ts'

export type { Line, Meanings, Sense, Verse, Word }

export interface Clip {
  id: string
  verse: string
  line: number
  src: string
  text?: string
  sha256?: string
  screen?: { result: 'pass' | 'mismatch' | 'unscreened'; heard?: string }
}
export interface Comparison {
  id: string
  text: string
  verse: string
  options: { voice: string; src: string; sha256?: string }[]
}
export interface Content<V extends Verse = Verse> {
  verses: V[]
  clips: Clip[]
  comparisons: Comparison[]
  /** The English meanings of verses and names, by text. */
  meanings?: Record<string, Meanings>
}

/** A remade recording keeps its name, so its address carries its contents. The browser then never replays the old one. */
export const soundPath = ({ src, sha256 }: { src: string; sha256?: string }): string => (sha256 ? `${src}?v=${sha256.slice(0, 8)}` : src)

export type Meaning = Pick<Word, 'form' | 'parts'>
/** A line by its place in the verse, counted from 1, or the line that says who speaks. */
export type LineKey = `${number}` | 'speaker'
export type Kind = 'pieces' | 'meaning' | 'line' | 'sense' | 'clip' | 'voice'
export type Reason = 'low' | 'long' | 'mismatch' | 'medium' | 'rest'

interface Base {
  id: string
  verse: string
  /** What the reviewer is shown. An answer only counts while the content still says exactly this. */
  seen: unknown
  reason: Reason
}
export type Item =
  | (Base & { kind: 'pieces'; line: LineKey; token: number; printed: string; seen: string })
  | (Base & { kind: 'meaning'; line: LineKey; word: number; seen: Meaning })
  | (Base & { kind: 'line'; line: LineKey; seen: { easy: string; words: Meaning[] } })
  | (Base & { kind: 'sense'; text: string; key: string; name?: number; seen: Sense })
  | (Base & { kind: 'clip'; line: LineKey; clip: Clip })
  | (Base & { kind: 'voice'; comparison: Comparison })

export interface Decision {
  id: string
  /** redo: something is wrong, and the note says what. */
  verdict: 'approve' | 'correct' | 'redo'
  seen: unknown
  /** New pieces, the new parts of one word, or both for a whole line. */
  correction?: string | string[] | Pick<Sense, 'meaning' | 'explanation'> | { easy: string; words: string[][] }
  /** The voice picked in a comparison. */
  choice?: string
  note?: string
  at: string
}
export interface ReviewFile {
  format: 'shloka-path-review'
  version: 1
  decisions: Decision[]
}

export const LONG = 6

export const tokens = (line: string): string[] => line.split(/\s+/).filter(Boolean)
export const meaningOf = (word: Word): Meaning => ({ form: word.form, parts: [...word.parts] })

export const linesOf = (verse: Verse): { key: LineKey; line: Line }[] => [
  ...(verse.speaker ? [{ key: 'speaker' as const, line: verse.speaker }] : []),
  ...verse.lines.map((line, i) => ({ key: `${i + 1}` as const, line })),
]
export const lineAt = (verse: Verse | undefined, key: LineKey): Line | undefined =>
  verse && linesOf(verse).find((entry) => entry.key === key)?.line

/** Equal whatever the order of the keys. */
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b || Array.isArray(a) !== Array.isArray(b)) return false
  const keys = Object.keys(a)
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => key in b && same((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]))
  )
}

const order: Record<Reason, number> = { low: 0, long: 1, mismatch: 2, medium: 3, rest: 4 }

/** Every item, most doubtful first and otherwise in reading order. */
export function listItems({ verses, clips, comparisons, meanings }: Content): Item[] {
  const items: Item[] = []
  const lines = new Map<string, Line>()
  for (const verse of verses) {
    for (const { key, line } of linesOf(verse)) {
      const at = `${verse.id}/${key}`
      lines.set(at, line)
      const base = { verse: verse.id, line: key }
      line.words.forEach((word, i) => {
        if (word.confidence === 'high') return
        items.push({ ...base, kind: 'meaning', id: `${at}/meaning/${i + 1}`, word: i, seen: meaningOf(word), reason: word.confidence })
      })
      const easy = tokens(line.easy)
      tokens(line.printed).forEach((printed, i) => {
        if (countSyllables(printed) < LONG) return
        items.push({ ...base, kind: 'pieces', id: `${at}/pieces/${i + 1}`, token: i, printed, seen: easy[i] ?? '', reason: 'long' })
      })
      items.push({ ...base, kind: 'line', id: `${at}/line`, seen: { easy: line.easy, words: line.words.map(meaningOf) }, reason: 'rest' })
    }
  }
  if (meanings) items.push(...senseItems(verses, meanings))
  for (const comparison of comparisons) {
    items.push({
      kind: 'voice', id: `voice/${comparison.id}`, verse: comparison.verse, comparison, reason: 'rest',
      seen: { text: comparison.text, options: comparison.options.map(({ voice, src, sha256 }) => ({ voice, src, ...(sha256 ? { sha256 } : {}) })) },
    })
  }
  for (const clip of clips) {
    const printed = lines.get(`${clip.verse}/${clip.line + 1}`)?.printed
    if (!clipIsCurrent(clip, printed)) continue
    items.push({
      kind: 'clip', id: `clip/${clip.id}`, verse: clip.verse, line: `${clip.line + 1}`, clip,
      seen: { src: clip.src, text: printed, ...(clip.sha256 ? { sha256: clip.sha256 } : {}) },
      reason: clip.screen?.result === 'mismatch' ? 'mismatch' : 'rest',
    })
  }
  return items.map((item, i) => ({ item, i })).sort((a, b) => order[a.item.reason] - order[b.item.reason] || a.i - b.i).map(({ item }) => item)
}

/** The meaning and explanation of each verse, and of each name after the verse that holds it. */
function* senseItems(verses: Verse[], meanings: Record<string, Meanings>): Generator<Item> {
  for (const [text, own] of Object.entries(meanings)) {
    const item = (verse: Verse, key: string, seen: Sense, name?: number): Item => ({
      kind: 'sense', id: `sense/${text}/${key}`, verse: verse.id, text, key, seen,
      ...(name === undefined ? {} : { name }),
      reason: seen.uncertain ? 'low' : 'rest',
    })
    for (const verse of verses) {
      const entry = own.verses[verse.id]
      if (!entry) continue
      yield item(verse, verse.id, senseOf(entry, verse))
      for (const { name } of verse.lines.flatMap((line) => line.words)) {
        const about = name === undefined ? undefined : own.names?.[name]
        if (about) yield item(verse, String(name), senseOf(about), name)
      }
    }
  }
}

/** What a reader is shown. A verse may hold its short meaning itself. */
export function senseOf(entry: Sense, verse?: Verse): Sense {
  const meaning = entry.meaning ?? verse?.meaning
  return {
    ...(meaning ? { meaning } : {}),
    ...(entry.explanation ? { explanation: entry.explanation } : {}),
    ...(entry.uncertain ? { uncertain: entry.uncertain } : {}),
  }
}

/** Why these words cannot replace a meaning, or nothing if they can. */
export function senseProblem(seen: Sense, correction: unknown): string | undefined {
  const fields = (['meaning', 'explanation'] as const).filter((field) => seen[field] !== undefined)
  const given = correction as Record<string, unknown> | null
  if (typeof given !== 'object' || !given || Array.isArray(given) || Object.keys(given).some((key) => !fields.some((field) => field === key))) return 'The correction has the wrong shape.'
  for (const field of fields) {
    const text = given[field]
    if (typeof text !== 'string' || !text.trim()) return `Type the ${field}.`
    if (!/^\S(.*\S)?$/.test(text)) return 'Use one paragraph, with no space at either end.'
  }
}

/** A clip made from wording that has since changed must not be approved. */
const clipIsCurrent = (clip: Clip, printed?: string) => printed !== undefined && (clip.text === undefined || clip.text === printed)

/** Why these pieces cannot be used, or nothing if they can. The content checks hold every line to the same rules. */
export function piecesProblem(line: Pick<Line, 'printed' | 'words'>, easy: string): string | undefined {
  if (!spells(easy, line.printed)) return 'Only add or move hyphens. Without them it must match the printed text.'
  const short = new Set(line.words.flatMap(({ parts }) => parts).filter((part) => countSyllables(part) === 1).map(opening))
  for (const word of tokens(easy)) {
    const pieces = word.split('-')
    const problem = splitProblem(pieces)
    if (problem) return problem
    const long = pieces.find((piece) => countSyllables(piece) > 4)
    if (long) return `"${long}" has more than four syllables, so it needs another break.`
    const alone = pieces.length > 1 && pieces.find((piece) => countSyllables(piece) === 1 && !short.has(opening(piece)))
    if (alone) return `"${alone}" is one syllable and not a word of its own, so join it to its neighbour.`
  }
}
function splitProblem(pieces: string[]): string | undefined {
  if (pieces.flatMap(toSounds).join(' ') !== toSounds(pieces.join('')).join(' ')) return 'A hyphen splits one sound, such as ai or th, in two.'
  const problem = pieceProblem(pieces)
  return problem ? `${problem}.` : undefined
}
/** The start of a word up to its first vowel, which joining to the next word leaves alone. */
function opening(text: string): string {
  const sounds = toSounds(text)
  return sounds.slice(0, sounds.findIndex(isVowel) + 1).join('')
}

/** The line with new parts, and everything that follows from them worked out again, or why they cannot be right. */
export function withParts(line: Line, parts: string[][]): Line | string {
  if (parts.some((list) => !list.length || list.some((part) => !part || /[\s-]/.test(part)))) return 'Type each part with + between them, and no spaces or hyphens inside a part.'
  let text = ''
  const starts: number[] = []
  let words: Word[]
  try {
    words = line.words.map((word, i) => {
      const whole = joinAll(parts[i]!)
      const joined = text ? join(text, whole.text) : { text: whole.text, change: null }
      text = joined.text
      starts.push(text.length - whole.text.length)
      const { inside: _inside, join: _join, form, parts: _parts, name, at, ...rest } = word
      return {
        ...(name === undefined ? {} : { name }),
        form: comparable(form) === comparable(whole.text) ? form : whole.text,
        parts: [...parts[i]!],
        at,
        ...(whole.changes.length ? { inside: whole.changes } : {}),
        ...(joined.change ? { join: joined.change } : {}),
        ...rest,
      }
    })
  } catch {
    return 'The app does not know the sound change these parts need. Leave a note instead, and it will be worked out.'
  }
  if (comparable(text) !== comparable(line.printed)) return `Joined together, these parts give "${text}", which is not the printed text.`
  let end = 0
  const ends = tokens(line.printed).map((word) => (end += word.length))
  const wordAt = (letter: number) => ends.findIndex((limit) => letter < limit)
  words.forEach((word, i) => {
    const first = wordAt(starts[i]!)
    const last = wordAt((starts[i + 1] ?? end) - 1)
    word.at = Array.from({ length: last - first + 1 }, (_, n) => first + n)
  })
  return { ...line, words }
}

/** Every place in a printed word where a hyphen is allowed. */
export const breakPoints = (word: string): number[] =>
  Array.from({ length: Math.max(word.length - 1, 0) }, (_, i) => i + 1).filter(
    (at) => !splitProblem([word.slice(0, at), word.slice(at)]),
  )

/** The items still to answer, and how many there are in all. Approving a line settles the words inside it. */
export function queue(content: Content, decisions: Decision[]): { open: Item[]; answered: Item[] } {
  const answers = standing(content, decisions)
  const open: Item[] = []
  const answered: Item[] = []
  for (const item of listItems(content)) {
    const line = 'line' in item && item.kind !== 'clip' ? answers.get(`${item.verse}/${item.line}/line`) : undefined
    const done = answers.has(item.id) || (line && line.verdict !== 'redo')
    ;(done ? answered : open).push(item)
  }
  return { open, answered }
}

const spells = (easy: string, printed: string) => easy.replaceAll('-', '') === printed

const rank: Record<string, number> = { pieces: 0, meaning: 0, line: 1, sense: 1, clip: 2, voice: 2 }
const kindOf = (id: string): Kind => (id.startsWith('clip/') ? 'clip' : id.startsWith('voice/') ? 'voice' : id.startsWith('sense/') ? 'sense' : ((/\/(pieces|meaning)\/\d+$/.exec(id)?.[1] ?? 'line') as Kind))

export interface Outcome<V extends Verse = Verse> {
  verses: V[]
  meanings?: Record<string, Meanings>
  /** Answers that match the content, with what was approved after any correction. */
  accepted: Decision[]
  rejected: { decision: Decision; why: string }[]
}

/** Applies answers to a copy of the content, single words before whole lines. */
export function applyDecisions<V extends Verse>(content: Content<V>, decisions: Decision[]): Outcome<V> {
  const verses = structuredClone(content.verses)
  const meanings = structuredClone(content.meanings)
  const accepted: Decision[] = []
  const rejected: Outcome['rejected'] = []
  const sorted = [...latest(decisions).values()].sort((a, b) => (rank[kindOf(a.id)] ?? 0) - (rank[kindOf(b.id)] ?? 0))

  const items = new Map(listItems({ ...content, verses, meanings }).map((item) => [item.id, item]))
  for (const decision of sorted) {
    const item = items.get(decision.id)
    if (!item) rejected.push({ decision, why: 'This item is no longer in the content.' })
    else if (!same(item.seen, decision.seen)) rejected.push({ decision, why: 'The content changed after it was reviewed.' })
    else if (decision.verdict === 'redo' && !decision.note?.trim()) rejected.push({ decision, why: 'It does not say what is wrong.' })
    else if (item.kind === 'voice' && decision.verdict === 'approve' && !item.comparison.options.some((o) => o.voice === decision.choice))
      rejected.push({ decision, why: 'It does not name one of the voices.' })
    else if (item.kind === 'line' && decision.verdict === 'approve' && !spells(item.seen.easy, lineAt(verses.find((v) => v.id === item.verse), item.line)?.printed ?? ''))
      rejected.push({ decision, why: 'Without its hyphens the line does not match the printed text, so it needs correcting.' })
    else if (decision.verdict !== 'correct') accepted.push(decision)
    else {
      const verse = verses.find((v) => v.id === item.verse)
      const problem = verse ? correct(verse, item, decision.correction, meanings) : 'The verse is missing.'
      if (problem) rejected.push({ decision, why: problem })
      else {
        // Only this verse can have changed, and listing the whole text for every correction takes seconds.
        for (const entry of listItems({ verses: [verse!], clips: [], comparisons: [], meanings: item.kind === 'sense' ? meanings : undefined })) items.set(entry.id, entry)
        accepted.push({ ...decision, seen: items.get(decision.id)?.seen ?? decision.correction })
      }
    }
  }
  return { verses, meanings, accepted, rejected }
}

/** Changes the verse and returns nothing, or returns why it cannot. */
function correct(verse: Verse, item: Item, correction: Decision['correction'], meanings?: Record<string, Meanings>): string | undefined {
  if (item.kind === 'clip' || item.kind === 'voice') return 'Sound cannot be corrected by typing.'
  if (item.kind === 'sense') {
    const problem = senseProblem(item.seen, correction)
    if (problem) return problem
    const own = meanings![item.text]!
    const entry = (item.name === undefined ? own.verses : own.names!)[item.key]!
    const { meaning, explanation } = correction as Sense
    if (meaning !== undefined) (entry.meaning === undefined ? verse : entry).meaning = meaning
    if (explanation !== undefined) entry.explanation = explanation
    return
  }
  const line = lineAt(verse, item.line)!
  const next = corrected(line, item, correction)
  if (typeof next === 'string') return next
  Object.assign(line, next)
}

/** The line as a correction would leave it, or why the correction cannot be used. */
export function corrected(line: Line, item: Extract<Item, { kind: 'pieces' | 'meaning' | 'line' }>, correction: Decision['correction']): Line | string {
  const wrongShape = 'The correction has the wrong shape.'
  let next: Line | string = line
  let easy = line.easy
  if (item.kind === 'pieces') {
    if (typeof correction !== 'string') return wrongShape
    if (!spells(correction, item.printed)) return 'Only add or move hyphens. Without them it must match the printed text.'
    easy = tokens(line.easy).map((word, i) => (i === item.token ? correction : word)).join(' ')
  } else if (item.kind === 'meaning') {
    if (!isTexts(correction)) return wrongShape
    next = withParts(line, line.words.map((word, i) => (i === item.word ? correction : word.parts)))
  } else {
    if (typeof correction !== 'object' || !('easy' in correction) || typeof correction.easy !== 'string') return wrongShape
    if (!Array.isArray(correction.words) || correction.words.length !== line.words.length || !correction.words.every(isTexts)) return wrongShape
    easy = correction.easy
    next = withParts(line, correction.words)
  }
  if (typeof next === 'string') return next
  // A fault elsewhere in the line that was there before must not block fixing this word.
  const problem = item.kind === 'pieces' ? piecesProblem({ printed: item.printed, words: line.words }, correction as string)
    : item.kind === 'meaning' && piecesProblem(line, easy) ? undefined
    : piecesProblem(next, easy)
  return problem ?? { ...next, easy }
}

const isTexts = (value: unknown): value is string[] => Array.isArray(value) && value.every((part) => typeof part === 'string')

/** The last answer given for each item. */
export function latest(decisions: Decision[]): Map<string, Decision> {
  const byId = new Map<string, Decision>()
  for (const decision of decisions) {
    const before = byId.get(decision.id)
    if (!before || Date.parse(before.at) <= Date.parse(decision.at)) byId.set(decision.id, decision)
  }
  return byId
}

/** Answers that still describe the content as it is now. */
export function standing(content: Content, decisions: Decision[]): Map<string, Decision> {
  const answers = latest(decisions)
  return new Map(listItems(content).flatMap((item) => {
    const decision = answers.get(item.id)
    return decision && same(item.seen, decision.seen) ? [[item.id, decision] as const] : []
  }))
}

/** What each verse's label may say. A verse is approved only when every one of its lines is. */
export function labels(content: Content, decisions: Decision[]): Map<string, Verse['review']> {
  const answers = standing(content, decisions)
  const approved = (id: string) => ['approve', 'correct'].includes(answers.get(id)?.verdict ?? '')
  return new Map(content.verses.map((verse) => {
    const breaks = verse.lines.length > 0 && linesOf(verse).every(({ key, line }) => {
      const at = `${verse.id}/${key}`
      const doubted = [...answers].some(([id, d]) => id.startsWith(`${at}/`) && d.verdict === 'redo')
      return approved(`${at}/line`) && !doubted && spells(line.easy, line.printed)
    })
    const audio = verse.lines.length > 0 && verse.lines.every((_, i) => {
      const clips = content.clips.filter((clip) => clip.verse === verse.id && clip.line === i)
      return clips.length > 0 && clips.every((clip) => approved(`clip/${clip.id}`))
    })
    return [verse.id, { breaks: breaks ? 'approved' : 'unreviewed', audio: audio ? 'approved' : 'unreviewed' }]
  }))
}

/** What an invited checker sends back. It has a format of its own, so that nothing can apply it as Somesh's answers. */
export interface CheckFile {
  format: 'shloka-path-check'
  version: 1
  /** A random mark of the checker's device, so that a second file replaces the first. */
  by: string
  /** The name the checker chose to give. */
  from?: string
  decisions: Decision[]
}

export function readCheckFile(text: string): CheckFile {
  const file = parse(text)
  if (file.format !== 'shloka-path-check' || typeof file.by !== 'string' || !['string', 'undefined'].includes(typeof file.from)) throw new Error('This is not a file from a checker.')
  const decisions = readDecisions(file)
  // This comes from outside, so the page must be able to show whatever is in it.
  if (!decisions.every(({ correction }) => correction === undefined || isCorrection(correction))) throw new Error('This file has a damaged correction.')
  return { format: 'shloka-path-check', version: 1, by: file.by, ...(file.from ? { from: file.from as string } : {}), decisions }
}

function isCorrection(value: unknown): boolean {
  if (typeof value === 'string' || isTexts(value)) return true
  if (typeof value !== 'object' || !value || Array.isArray(value)) return false
  if ('easy' in value) return typeof value.easy === 'string' && 'words' in value && Array.isArray(value.words) && value.words.every(isTexts)
  return Object.values(value).every((text) => typeof text === 'string')
}

/** Reads an export or the saved record, and refuses anything else. */
export function readReviewFile(text: string): Decision[] {
  const file = parse(text)
  if (file.format === 'shloka-path-check') throw new Error('This file is from a checker. Add it under "Check breaks and audio", where Somesh decides on each answer.')
  if (file.format !== 'shloka-path-review') throw new Error('This is not a review file.')
  return readDecisions(file)
}

function parse(text: string): Record<string, unknown> {
  try {
    return (JSON.parse(text) ?? {}) as Record<string, unknown>
  } catch {
    throw new Error('This is not a review file: it is not JSON.')
  }
}

function readDecisions({ version, decisions }: Record<string, unknown>): Decision[] {
  if (!Array.isArray(decisions)) throw new Error('This is not a review file.')
  if (version !== 1) throw new Error(`This review file is version ${version}. Only version 1 can be read.`)
  for (const d of decisions) {
    if (typeof d?.id !== 'string' || typeof d.at !== 'string' || Number.isNaN(Date.parse(d.at)) || !['string', 'undefined'].includes(typeof d.note) || !['approve', 'correct', 'redo'].includes(d.verdict) || !('seen' in d))
      throw new Error(`This review file has a damaged entry: ${JSON.stringify(d)}`)
  }
  return decisions
}

export const reviewFile = (decisions: Decision[]): ReviewFile => ({ format: 'shloka-path-review', version: 1, decisions })
