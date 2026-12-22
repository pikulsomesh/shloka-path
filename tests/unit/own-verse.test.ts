import { expect, test } from 'vitest'
import { MOST_LETTERS, publishedWords, readPasted } from '../../app/own/read-verse'
import { markLine } from '../../app/reader/marks'

const words = publishedWords()
const read = (text: string) => readPasted(text, words)
const linesOf = (text: string) => read(text).verses.map(({ verse }) => verse.lines.map((line) => line.printed))

const GITA = 'कर्मण्येवाधिकारस्ते मा फलेषु कदाचन । मा कर्मफलहेतुर्भूर्मा ते सङ्गोऽस्त्वकर्मणि ॥ २-४७ ॥'
const GITA_LINES = ['karmaṇyevādhikāraste mā phaleṣu kadācana', 'mā karmaphalaheturbhūrmā te saṅgo’stvakarmaṇi']

test('a verse gets breaks, its metre and an unreviewed label', () => {
  const { verses, notes } = read(GITA)
  expect(notes).toEqual([])
  expect(verses).toHaveLength(1)
  const { verse, metre } = verses[0]!
  expect(verse).toMatchObject({ number: 47, metre: 'anushtubh', review: { breaks: 'unreviewed', audio: 'unreviewed' } })
  expect(verse.lines.map((line) => line.printed)).toEqual(GITA_LINES)
  for (const line of verse.lines) {
    expect(line.easy.replaceAll('-', '')).toBe(line.printed)
    expect(line.words.every((word) => word.confidence !== 'high')).toBe(true)
  }
  expect(metre).toEqual({ name: 'anuṣṭubh (śloka)', sure: true, issues: [] })
})

test('Devanagari, marked Roman, ITRANS and Harvard-Kyoto give the same verse', () => {
  expect(linesOf(GITA_LINES.join('\n'))).toEqual([GITA_LINES])
  expect(linesOf('karmaNyevAdhikAraste mA phaleShu kadAchana |\nmA karmaphalaheturbhUrmA te sa~Ngo.astvakarmaNi ||')).toEqual([GITA_LINES])
  expect(linesOf("karmaNyevAdhikAraste mA phaleSu kadAcana |\nmA karmaphalaheturbhUrmA te saGgo'stvakarmaNi ||")).toEqual([GITA_LINES])
})

test('a verse on one line, or broken at the wrong place, is put back into its lines', () => {
  expect(linesOf(GITA_LINES.join(' '))).toEqual([GITA_LINES])
  expect(linesOf('karmaṇyevādhikāraste mā\nphaleṣu kadācana mā karmaphalaheturbhūrmā\nte saṅgo’stvakarmaṇi')).toEqual([GITA_LINES])
  const long = ['yā kundendutuṣārahāradhavalā yā śubhravastrāvṛtā', 'yā vīṇāvaradaṇḍamaṇḍitakarā yā śvetapadmāsanā',
    'yā brahmācyutaśaṅkaraprabhṛtibhirdevaiḥ sadā vanditā', 'sā māṃ pātu sarasvatī bhagavatī niḥśeṣajāḍyāpahā']
  expect(linesOf(long.join(' '))).toEqual([long])
  expect(read(long.join(' ')).verses[0]!.verse.metre).toBe('shardulavikridita')
})

test('a Roman copy and a translation below the Devanagari are left out', () => {
  const { verses, notes } = read(`BG 2.47\n${GITA}\n${GITA_LINES.join('\n')}\nYou have a right to your work alone.`)
  expect(verses.map(({ verse }) => verse.lines.map((line) => line.printed))).toEqual([GITA_LINES])
  expect(notes).toEqual(['The Devanagari was used, and everything in Roman letters was left out.'])
})

test('a slip in the metre is pointed out in plain words', () => {
  const { metre } = read(GITA.replace('कदाचन', 'कदचन')).verses[0]!
  expect(metre.issues).toEqual(['Line 1, second quarter, syllable 6 (da) should normally be heavy'])
  expect(read('oṃ bhūrbhuvaḥ svaḥ tatsaviturvareṇyaṃ bhargo devasya dhīmahi dhiyo yo naḥ pracodayāt').verses[0]!.metre.name).toBeUndefined()
})

test('Roman text without long vowels gets a warning', () => {
  expect(read('vakratunda mahakaya suryakoti samaprabha\nnirvighnam kuru me deva sarvakaryeshu sarvada').notes[0]).toContain('No long vowels are marked')
})

test('typed hyphens stay only where a piece can be chanted', () => {
  const { lines } = read('dharma-kṣetre kuru-kṣetre samavetā yuyutsavaḥ\nmāmakāḥ pāṇḍavāś-caiva kim-akurvata sañjaya').verses[0]!.verse
  expect(lines[0]!.easy).toBe('dharma-kṣetre kuru-kṣetre samavetā yuyutsavaḥ')
  expect(lines[1]!.easy).not.toContain('kim-a')
  expect(lines[1]!.printed).toBe('māmakāḥ pāṇḍavāścaiva kimakurvata sañjaya')
})

test('a word divided in a published text says where its split comes from', () => {
  const word = read('viṣṇurvaṣaṭkāro bhūtabhavyabhavatprabhuḥ').verses[0]!.verse.lines[0]!.words.find(({ form }) => form === 'bhūtabhavyabhavatprabhuḥ')
  expect(word).toMatchObject({ parts: ['bhūta', 'bhavya', 'bhavat', 'prabhuḥ'], confidence: 'medium' })
  expect(word?.note).toContain('Verse 1.')
})

test('speakers and several verses', () => {
  const { verses } = read(`श्रीभगवानुवाच ।\n${GITA}\n\n${GITA}`)
  expect(verses.map(({ verse }) => verse.speaker?.printed)).toEqual(['śrībhagavānuvāca', undefined])
  expect(new Set(verses.map(({ verse }) => verse.id)).size).toBe(2)
})

test('text that cannot be used is refused in plain words', () => {
  expect(() => read(' \n ')).toThrow('Paste a verse first')
  expect(() => read('కర్మణ్యేవాధికారస్తే')).toThrow('Devanagari and Roman')
  expect(() => read('a'.repeat(300))).toThrow('too long to read')
  expect(() => read('rāma '.repeat(MOST_LETTERS))).toThrow('too long')
})

test('odd text never breaks the page', () => {
  for (const odd of ['Hello, this is my shopping list', '# title', 'metre: nonsense', 'k', 'ktp', '॥', '1.2.3', 'a|b|c||', 'राम ✿ 🙂 राम', 'क्', '-a-', 'ñ', 'uvāca', 'arjuna uvāca', '<b>rāma</b>', '<img src=x onerror=alert(1)>']) {
    let reading
    try {
      reading = read(odd)
    } catch (error) {
      expect((error as Error).constructor.name, odd).toBe('PasteError')
      continue
    }
    for (const { verse } of reading.verses)
      for (const line of verse.lines) for (const view of ['easy', 'printed'] as const) markLine(line, view, verse.metre, 'devanagari')
  }
})

test('no part of a pasted tag is left in what is drawn', () => {
  for (const text of [`<img src=x onerror="run()"> ${GITA}`, 'rāma <img src=x onerror="run()"> rāma', 'rāma&lt;img&gt;', '<svg/onload=run()>'])
    for (const { verse } of read(text).verses) expect(JSON.stringify([verse.speaker, verse.lines.map(({ printed, easy, words }) => [printed, easy, words.map(({ form, parts }) => [form, parts])])])).not.toMatch(/[<>&=]/)
})
