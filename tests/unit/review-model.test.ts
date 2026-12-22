import { expect, test } from 'vitest'
import { fromCode, toCode } from '../../app/review/invite'
import { applyDecisions, labels, listItems, piecesProblem, queue, readCheckFile, readReviewFile, soundPath, type Content, type Decision, type Item, type Word } from '../../app/review/model'

const long = 'rathāṅgapāṇirakṣobhyaḥ'

const longWords = (): Word[] => [
  { name: 998, form: 'rathāṅgapāṇiḥ', parts: ['ratha', 'aṅga', 'pāṇiḥ'], at: [0], inside: ['a + a becomes ā'], confidence: 'high' },
  { name: 999, form: 'akṣobhyaḥ', parts: ['akṣobhyaḥ'], at: [0], join: 'ḥ before a becomes r', confidence: 'high' },
  { form: 'sarva', parts: ['sarva'], at: [1], confidence: 'high' },
]

const sample = (): Content => ({
  verses: [
    {
      id: 'a',
      section: 's',
      metre: 'prose',
      lines: [
        { printed: `${long} sarva`, easy: `${long} sarva`, words: longWords() },
        { printed: 'namo namaḥ', easy: 'namo namaḥ', words: [
          { form: 'namaḥ', parts: ['namaḥ'], at: [0], confidence: 'low', note: 'n' },
          { form: 'namaḥ', parts: ['namaḥ'], at: [1], join: 'aḥ before n becomes o', confidence: 'high' },
        ] },
      ],
      review: { breaks: 'unreviewed', audio: 'unreviewed' },
    },
  ],
  clips: [
    { id: 'c1', verse: 'a', line: 0, src: 'c1.mp3', text: `${long} sarva` },
    { id: 'c2', verse: 'a', line: 1, src: 'c2.mp3', text: 'namo namaḥ' },
  ],
  comparisons: [],
})

const find = (content: Content, id: string): Item => listItems(content).find((item) => item.id === id)!
const answer = (content: Content, id: string, more: Partial<Decision> = {}): Decision => ({
  id, verdict: 'approve', seen: structuredClone(find(content, id).seen), at: '2026-12-21T10:00:00.000Z', ...more,
})
const lines = (content: Content) => ['a/1/line', 'a/2/line'].map((id) => answer(content, id))
const breaks = (content: Content, decisions: Decision[]) => labels(content, decisions).get('a')!.breaks
const audio = (content: Content, decisions: Decision[]) => labels(content, decisions).get('a')!.audio

test('lists low confidence first, then words of six syllables or more, then the rest', () => {
  expect(listItems(sample()).map(({ id }) => id)).toEqual(['a/2/meaning/1', 'a/1/pieces/1', 'a/1/line', 'a/2/line', 'clip/c1', 'clip/c2'])
})

test('refuses an answer about wording that has changed', () => {
  const content = sample()
  const old = answer(content, 'a/2/line')
  content.verses[0]!.lines[1]!.easy = 'na-mo namaḥ'
  const { accepted, rejected } = applyDecisions(content, [old])
  expect(accepted).toEqual([])
  expect(rejected[0]!.why).toMatch(/changed/)
})

test('a corrected word and an approval of the corrected line both count, whatever their order', () => {
  const content = sample()
  const fix = answer(content, 'a/1/pieces/1', { verdict: 'correct', correction: 'rathāṅga-pāṇi-rakṣobhyaḥ' })
  const fixed = { ...content, verses: applyDecisions(content, [fix]).verses }
  const { verses, accepted, rejected } = applyDecisions(content, [...lines(fixed), fix])
  expect(rejected).toEqual([])
  expect(verses[0]!.lines[0]!.easy).toBe('rathāṅga-pāṇi-rakṣobhyaḥ sarva')
  expect(content.verses[0]!.lines[0]!.easy).toBe(`${long} sarva`)
  expect(breaks({ ...content, verses }, accepted)).toBe('approved')
})

test('words are applied before lines when the verse id has slashes', () => {
  const content = sample()
  content.verses[0]!.id = 'book/1'
  const fix = answer(content, 'book/1/1/pieces/1', { verdict: 'correct', correction: 'rathāṅga-pāṇi-rakṣobhyaḥ' })
  const fixed = { ...content, verses: applyDecisions(content, [fix]).verses }
  expect(applyDecisions(content, [answer(fixed, 'book/1/1/line'), fix]).rejected).toEqual([])
})

test('accepts good pieces and refuses bad ones', () => {
  expect(piecesProblem({ printed: long, words: longWords() }, 'rathāṅga-pāṇi-rakṣobhyaḥ')).toBeUndefined()
  for (const bad of [
    'rathāṅg-apāṇirakṣobhyaḥ', // a consonant left before a vowel
    'rathāṅgapāṇirakṣobhya-ḥ',
    'rat-hāṅgapāṇirakṣobhyaḥ', // th is one sound
    'rathāṅga--pāṇirakṣobhyaḥ',
    'rathāṅgapāṇirakṣobhyaḥ-',
    'rathāṅga-pāṇi-rakṣobhya',
    'rathāṅga-pāṇirakṣobhyaḥ', // five syllables
    'rathāṅga-pāṇi-ra-kṣobhyaḥ', // one syllable that is not a word
  ]) expect(piecesProblem({ printed: long, words: longWords() }, bad), bad).toBeTruthy()
  expect(piecesProblem({ printed: 'caiva', words: [] }, 'ca-iva')).toBeTruthy()
})

test('new parts bring their sound changes and places with them, and must give the printed text', () => {
  const content = sample()
  const fix = (correction: string[]) => applyDecisions(content, [answer(content, 'a/2/meaning/1', { verdict: 'correct', correction })])
  expect(fix(['nama']).rejected[0]!.why).toMatch(/not the printed text/)
  expect(fix(['na maḥ']).rejected[0]!.why).toMatch(/no spaces/)
  expect(fix(['nam', 'aḥ']).verses[0]!.lines[1]!.words).toEqual([
    { form: 'namaḥ', parts: ['nam', 'aḥ'], at: [0], confidence: 'low', note: 'n' },
    content.verses[0]!.lines[1]!.words[1],
  ])
  const same = longWords().map(({ parts }) => parts)
  const { verses } = applyDecisions(content, [
    answer(content, 'a/1/line', { verdict: 'correct', correction: { easy: 'rathāṅga-pāṇi-rakṣobhyaḥ sarva', words: same } }),
  ])
  expect(verses[0]!.lines[0]!.words).toEqual(longWords())
})

test('a fault in one word does not block fixing another', () => {
  const content = sample()
  const line = content.verses[0]!.lines[0]!
  line.printed = line.easy = `${long} ${long}`
  const fix = answer(content, 'a/1/pieces/2', { verdict: 'correct', correction: 'rathāṅga-pāṇi-rakṣobhyaḥ' })
  expect(applyDecisions(content, [fix]).verses[0]!.lines[0]!.easy).toBe(`${long} rathāṅga-pāṇi-rakṣobhyaḥ`)
})

test('the line that says who speaks is reviewed too', () => {
  const content = sample()
  content.verses[0]!.speaker = { printed: 'namaḥ', easy: 'namaḥ', words: [{ form: 'namaḥ', parts: ['namaḥ'], at: [0], confidence: 'high' }] }
  expect(breaks(content, lines(content))).toBe('unreviewed')
  expect(breaks(content, [...lines(content), answer(content, 'a/speaker/line')])).toBe('approved')
})

test('approving a line settles the words in it, and a note on it does not', () => {
  const content = sample()
  const open = (decision: Decision) => queue(content, [decision]).open.map(({ id }) => id)
  expect(open(answer(content, 'a/2/line'))).not.toContain('a/2/meaning/1')
  expect(open(answer(content, 'a/2/line', { verdict: 'redo', note: 'x' }))).toContain('a/2/meaning/1')
})

test('the label drops back when the breaks, a meaning or the printed text changes', () => {
  const answers = lines(sample())
  expect(breaks(sample(), answers)).toBe('approved')
  for (const key of ['easy', 'printed'] as const) {
    const content = sample()
    content.verses[0]!.lines[1]![key] = 'namo nama'
    expect(breaks(content, answers), key).toBe('unreviewed')
  }
  const content = sample()
  content.verses[0]!.lines[1]!.words[0]!.parts = ['nam', 'aḥ']
  expect(breaks(content, answers)).toBe('unreviewed')
})

test('a note about one word blocks the approval of its line', () => {
  const content = sample()
  const redo = answer(content, 'a/2/meaning/1', { verdict: 'redo', note: 'Wrong root' })
  expect(breaks(content, [...lines(content), redo])).toBe('unreviewed')
  expect(breaks(content, [...lines(content), redo, { ...redo, verdict: 'approve', at: '2026-12-21T11:00:00.000Z' }])).toBe('approved')
  expect(applyDecisions(content, [{ ...redo, note: ' ' }]).accepted).toEqual([])
})

test('audio is approved only when every line has an approved clip', () => {
  const content = sample()
  const both = ['clip/c1', 'clip/c2'].map((id) => answer(content, id))
  expect(audio(content, both)).toBe('approved')
  expect(audio(content, both.slice(0, 1))).toBe('unreviewed')
  content.clips.pop()
  expect(audio(content, both)).toBe('unreviewed')
})

test('a clip of old wording is not offered and its approval stops counting', () => {
  const content = sample()
  const both = ['clip/c1', 'clip/c2'].map((id) => answer(content, id))
  content.clips[1]!.text = 'namo nama'
  expect(find(content, 'clip/c2')).toBeUndefined()
  expect(audio(content, both)).toBe('unreviewed')
})

test('a verse without lines is never approved', () => {
  const content = sample()
  content.verses[0]!.lines = []
  expect(labels(content, []).get('a')).toEqual({ breaks: 'unreviewed', audio: 'unreviewed' })
})

test('refuses files with damaged entries', () => {
  const good = answer(sample(), 'a/1/line')
  const text = (decision: unknown) => JSON.stringify({ format: 'shloka-path-review', version: 1, decisions: [decision] })
  expect(readReviewFile(text(good))).toEqual([good])
  for (const bad of [null, { ...good, at: 'yesterday' }, { ...good, note: 5 }, { ...good, verdict: 'yes' }]) {
    expect(() => readReviewFile(text(bad))).toThrow(/damaged/)
  }
  expect(() => readReviewFile('null')).toThrow()
})

test('a remade recording has a new address and needs a new answer', () => {
  const content = sample()
  content.clips[0]!.sha256 = 'aaaaaaaa1'
  const old = answer(content, 'clip/c1')
  expect(soundPath(content.clips[0]!)).toBe('c1.mp3?v=aaaaaaaa')
  content.clips[0]!.sha256 = 'bbbbbbbb1'
  expect(soundPath(content.clips[0]!)).toBe('c1.mp3?v=bbbbbbbb')
  expect(applyDecisions(content, [old]).accepted).toEqual([])
})

const withMeanings = (): Content => ({
  ...sample(),
  meanings: { t: { verses: { a: { meaning: 'M', explanation: 'E' } }, names: { 998: { explanation: 'N', uncertain: 'U' } } } },
})

test('meanings of verses and names are reviewed, and corrections go to where each part is kept', () => {
  const content = withMeanings()
  expect(listItems(content).filter(({ kind }) => kind === 'sense').map(({ id }) => id)).toEqual(['sense/t/998', 'sense/t/a'])
  const fix = (id: string, correction: Decision['correction']) => applyDecisions(content, [answer(content, id, { verdict: 'correct', correction })])
  const name = fix('sense/t/998', { explanation: 'New' })
  expect(name.meanings!.t!.names![998]).toEqual({ explanation: 'New', uncertain: 'U' })
  expect(name.accepted[0]!.seen).toEqual({ explanation: 'New', uncertain: 'U' })
  for (const bad of [{ explanation: '' }, { meaning: 'x' }, { meaning: 'x', explanation: 'two\nlines' }, 'text', null])
    expect(fix('sense/t/a', bad as Decision['correction']).rejected, JSON.stringify(bad)).toHaveLength(1)

  delete content.meanings!.t!.verses.a!.meaning
  content.verses[0]!.meaning = 'In the verse'
  const verse = fix('sense/t/a', { meaning: 'Better', explanation: 'E' })
  expect(verse.verses[0]!.meaning).toBe('Better')
  expect(verse.meanings!.t!.verses.a).toEqual({ explanation: 'E' })
})

test('approving a meaning does not approve the word breaks', () => {
  const content = withMeanings()
  expect(breaks(content, [answer(content, 'sense/t/a')])).toBe('unreviewed')
})

test('an invitation survives its link, and a cut link is noticed', () => {
  const ids = ['vsn-names-7/1/meaning/2', 'vsn-names-7/1/meaning/3', 'vsn-names-8/speaker/line', 'vsn-names-9/speaker/line', 'sense/vsn/vsn-names-7', 'sense/vsn/17']
  const code = toCode(ids)
  expect(code).toMatch(/^[\w.-]+\w$/)
  expect(fromCode(code)).toEqual(ids)
  for (const damaged of ['', code.slice(0, -4), code.slice(0, -1), '1', '<b>_1']) expect(fromCode(damaged), damaged).toBeUndefined()
})

test('a checker\'s file cannot be read as a review file, or the other way round', () => {
  const good = answer(sample(), 'a/1/line')
  const check = (more = {}) => JSON.stringify({ format: 'shloka-path-check', version: 1, by: 'x', decisions: [good], ...more })
  expect(readCheckFile(check()).decisions).toEqual([good])
  expect(() => readReviewFile(check())).toThrow(/from a checker/)
  expect(() => readCheckFile(JSON.stringify({ format: 'shloka-path-review', version: 1, decisions: [good] }))).toThrow()
  for (const correction of [5, null, { easy: 'x', words: [5] }, { meaning: {} }])
    expect(() => readCheckFile(check({ decisions: [{ ...good, verdict: 'correct', correction }] })), JSON.stringify(correction)).toThrow(/damaged/)
})
