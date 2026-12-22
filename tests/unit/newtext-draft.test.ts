import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { TIMED_METRES, fitsMetre } from '../../app/lib/metre'
import { countSyllables, toDevanagari } from '../../app/lib/sanskrit'
import { texts } from '../../app/lib/text'
import { buildLexicon, draftWords, easyWord } from '../../tools/newtext/breaks'
import { draftText } from '../../tools/newtext/draft'
import { identifyMetre } from '../../tools/newtext/metre'

const lexicon = buildLexicon([])
const HEAD = 'title: Test\nsource: Traditional\nlicence: Public domain\nlanguage: sa\n\n'
const draft = (body: string, head = HEAD) => draftText('test', head + body, lexicon, 5)
const versesOf = (body: string) => draft(body).parts.flatMap(({ part }) => part.verses)

const FIRST = 'शुक्लाम्बरधरं विष्णुं शशिवर्णं चतुर्भुजम् ।\nप्रसन्नवदनं ध्यायेत् सर्वविघ्नोपशान्तये ॥ १ ॥\n'
const SECOND = 'यस्य द्विरदवक्त्राद्याः पारिषद्याः परः शतम् ।\nविघ्नं निघ्नन्ति सततं विष्वक्सेनं तमाश्रये ॥ २ ॥\n'

test('a verse becomes Roman lines with breaks, a metre and an unreviewed label', () => {
  const { info, parts } = draft(`${FIRST}meaning: A prayer.\n`)
  expect(info).toEqual({ id: 'test', title: 'Test', order: 5, kind: 'hymns', language: 'sa', source: 'Traditional', licence: 'Public domain' })
  expect(parts).toHaveLength(1)
  const verse = parts[0]!.part.verses[0]!
  expect(verse).toMatchObject({
    id: 'test-1', number: 1, metre: 'anushtubh', meaning: 'A prayer.', review: { breaks: 'unreviewed', audio: 'unreviewed' },
  })
  expect(verse.lines.map((line) => line.easy)).toEqual([
    'śuklāmbara-dharaṃ viṣṇuṃ śaśivarṇaṃ caturbhujam',
    'prasanna-vadanaṃ dhyāyet sarva-vighnopa-śāntaye',
  ])
  expect(verse.lines.flatMap((line) => line.words).every((word) => word.confidence === 'low' && word.note)).toBe(true)
})

test('verses need no empty line between them, and a missing number is counted', () => {
  expect(versesOf(FIRST + SECOND).map((verse) => verse.id)).toEqual(['test-1', 'test-2'])
  const plain = (FIRST + SECOND).replace(/॥ . ॥/g, '॥')
  expect(versesOf(plain).map((verse) => verse.number)).toEqual([1, 2])
  expect(versesOf(FIRST.replace('॥ १ ॥', '॥ ६-७१ ॥')).map((verse) => verse.number)).toEqual([71])
})

test('parts, prose, speakers and notes to oneself', () => {
  const { parts } = draft(`# आरम्भः\n> श्रीः\n// skip me\n${FIRST}\n# Second part\nअर्जुन उवाच\n${SECOND}`)
  expect(parts.map(({ file, part }) => [file, part.title])).toEqual([['10-arambhah.json', 'Ārambhaḥ'], ['20-second-part.json', 'Second part']])
  expect(parts[0]!.part.verses.map((verse) => [verse.id, verse.metre])).toEqual([['test-arambhah-p1', 'prose'], ['test-arambhah-1', 'anushtubh']])
  expect(parts[1]!.part.verses[0]!.speaker!.printed).toBe('arjuna uvāca')
})

test('a line of the wrong length is not excused by the job itself', () => {
  const wrong = FIRST.replace('विष्णुं', 'विष्णुं च')
  const { parts, report } = draft(wrong)
  expect(parts[0]!.part.verses[0]!.metreNote).toBeUndefined()
  expect(report).toContain('Must be fixed')
  expect(report).toContain('line 6 has 17 syllables')
  const excused = draft(`${wrong}metre note: The source has it.\n`)
  expect(excused.parts[0]!.part.verses[0]!.metreNote).toBe('The source has it.')
  expect(excused.report).not.toContain('Must be fixed')
})

test('files that cannot be used are refused, with the reason', () => {
  expect(() => draft(FIRST, 'title: Test\nlicence: x\n\n')).toThrow('"source:" is missing')
  expect(() => draft(FIRST, 'title: Test\nsource: x\nlicence: x\n\n')).toThrow('"language:" is missing')
  expect(() => draft(FIRST, 'title: Test\nsource: x\nlicence: x\nlanguage: Klingon\n\n')).toThrow('"language:" must be one of')
  expect(() => draft(FIRST, HEAD.replace('Traditional', 'https://sanskritdocuments.org/doc_x.html'))).toThrow('may not be used')
  expect(() => draft(FIRST + FIRST)).toThrow('appears twice')
  expect(() => draft('')).toThrow('no verses')
  expect(() => draftText('My Text', HEAD + FIRST, lexicon, 1)).toThrow('cannot be a file name')
})

test('breaks that were typed are kept', () => {
  expect(versesOf('> śrī-rāma-rāmeti rāmeti').at(0)!.lines[0]!.easy).toBe('śrī-rāma-rāmeti rāmeti')
})

test('long words break at known words, and between syllables otherwise', () => {
  expect(easyWord('sarvalokaikanātham', lexicon.stems)).toBe('sarva-lokaika-nātham')
  expect(easyWord('yogihṛddhyānagamyaṃ', lexicon.stems)).toBe('yogi-hṛddhyāna-gamyaṃ')
  expect(easyWord('rāmeti', lexicon.stems)).toBe('rāmeti')
})

test('words get back the form they have alone', () => {
  const forms = (printed: string) => draftWords(printed, new Map()).words.map((word) => word.form)
  expect(forms('namo bhagavate tasmai')).toEqual(['namaḥ', 'bhagavate', 'tasmai'])
  expect(forms('ity uktaṃ rāma eva')).toEqual(['iti', 'uktam', 'rāmaḥ', 'eva'])
  expect(forms('so ’haṃ harir eva')).toEqual(['saḥ', 'aham', 'hariḥ', 'eva'])
  expect(draftWords('hari ādi', new Map()).odd).toEqual(['hari ādi'])
})

test('a division known from another text is copied as likely, not sure', () => {
  const word = { form: 'padmanābhaḥ', parts: ['padma', 'nābhaḥ'], at: [0], confidence: 'high' as const }
  const { divided } = buildLexicon([{ word, verse: 'vsn-names-6' }])
  expect(draftWords('padmanābho hariḥ', divided).words[0]).toMatchObject({ parts: ['padma', 'nābhaḥ'], confidence: 'medium', note: expect.stringContaining('vsn-names-6') })
})

// The published texts double as a test (a song or an irregular verse has no metre to find, so its file says which it is): pasted in Devanagari, each must come back as it was printed.
test.for(texts)('$id: drafting it again gives the same lines and metres', ({ verses }) => {
  const source = verses
    .map(({ metre, metreNote, lines }, i) => (metre === 'prose' || metre === 'names' ? lines.map((line) => `> ${toDevanagari(line.printed)}`).join('\n') : `${lines.map((line) => toDevanagari(line.printed)).join(' ।\n')} ॥ ${i + 1} ॥${metre === 'song' || metreNote ? `\nmetre: ${metre}` : ''}`))
    .join('\n\n')
  const again = versesOf(source)
  expect(again.flatMap((verse) => verse.lines.map((line) => line.printed))).toEqual(verses.flatMap((verse) => verse.lines.map((line) => line.printed)))
  // The program names a metre counted in beats only when every line is regular.
  const isVerse = ({ metre }: { metre: string }) => metre !== 'prose' && metre !== 'names'
  const measured = verses.filter(isVerse).map((verse) => !(TIMED_METRES.has(verse.metre) && verse.metreNote))
  const lengths = (list: typeof verses) => list.filter(isVerse).filter((_, i) => measured[i]).map((verse) => verse.metre !== 'unknown' && verse.lines.every((line) => fitsMetre(countSyllables(line.printed), verse.metre)))
  expect(lengths(again)).toEqual(lengths(verses))
})

test('verses in a timed metre have the right length', () => {
  for (const verse of texts.flatMap((text) => text.verses).filter((verse) => TIMED_METRES.has(verse.metre) && verse.metre !== 'song' && !verse.metreNote))
    expect(identifyMetre(verse.lines.map((line) => line.printed)), verse.id).toMatchObject({ id: verse.metre, issues: [] })
})

test('the template drafts cleanly, and the link in the guide opens the same template', () => {
  const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')
  const template = read('texts/_template.txt')
  const { report } = draftText('test', template, lexicon, 1)
  expect(report).not.toMatch(/Must be fixed|Letters to check|usual rules/)
  expect(read('docs/adding-a-text.md')).toContain(`&value=${encodeURIComponent(template)})`)
})
