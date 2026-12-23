import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { addMeanings } from '../../tools/books/add-meanings'
import { BREAK_CORRECTIONS } from '../../tools/books/break-corrections'
import { alone } from '../../tools/books/dcs-breaks'
import { readChapter } from '../../tools/books/format'
import { joinWords, skeleton } from '../../tools/books/join-words'
import { CORRECTIONS, keepAdded, readPage } from '../../tools/books/ramayana'

test.for([
  ['tataḥ bhūta upasṛṣṭā iva vepamānā', 'tato bhūtopasṛṣṭeva vepamānā'],
  ['kṣaṇam api atra jīvitum', 'kṣaṇam apyatra jīvitum'],
  ['yasya āryaḥ anumate gataḥ', 'yasyāryo ’numate gataḥ'],
  ['tat tat abruvan', 'tat tad abruvan'],
  ['sa eko mṛṣṭam aśnātu', 'sa eko mṛṣṭam aśnātu'],
  ['mātaraḥ ca pitṛm ca', 'mātaraś ca pitṛṃ ca'],
])('joins "%s"', ([apart, joined]) => {
  expect(joinWords(apart!)).toBe(joined)
})

test('a skeleton does not see spaces, nasals or common slips', () => {
  expect(skeleton('saṃtāpaṃ gacchati')).toBe(skeleton('santāpam gaccati'))
})

test('a page gives its verses, without the heading and with the closing line as prose', () => {
  const page = `{{header}}
<poem>
'''श्रीमद्वाल्मीकियरामायणे बालकाण्डे द्वितीयः सर्गः ॥१-२॥'''

नारदस्य तु तद्वाक्यं श्रुत्वा वाक्यविशारदः ।
पूजयामास धर्मात्मा सहशिष्यो महामुनिम् ॥१-२-१॥

उदारवृत्तार्थपदैर्मनोरमै-
::स्तदास्य रामस्य चकार कीर्तिमान् ।
समाक्षरैः श्लोकशतैर्यशस्विनो
::यशस्करं काव्यमुदारदर्शनः ॥१-२-२॥

'''इत्यार्षे श्रीमद्रामायणे वाल्मीकीये आदिकाव्ये बालकाण्डे द्वितीयः सर्गः ॥१-२॥'''
</poem>
==स्रोतः==
पाठकौ`
  expect(readPage(page).verses).toEqual([
    { number: '1', lines: ['nāradasya tu tadvākyaṃ śrutvā vākyaviśāradaḥ', 'pūjayāmāsa dharmātmā sahaśiṣyo mahāmunim'] },
    { number: '2', lines: ['udāravṛttārthapadairmanoramaistadāsya rāmasya cakāra kīrtimān', 'samākṣaraiḥ ślokaśatairyaśasvino yaśaskaraṃ kāvyamudāradarśanaḥ'] },
    { prose: true, lines: ['ityārṣe śrīmadrāmāyaṇe vālmīkīye ādikāvye bālakāṇḍe dvitīyaḥ sargaḥ'] },
  ])
})

const verse = (chapter: number, number: string) =>
  readChapter(readFileSync(`content/books/ramayana/5/${chapter}.txt`, 'utf8')).find((one) => one.number === number)!

test('every verse of the Sundara Kāṇḍa has a meaning, and the breaks fit their lines', () => {
  const verses = Array.from({ length: 68 }, (_, i) => readChapter(readFileSync(`content/books/ramayana/5/${i + 1}.txt`, 'utf8')))
    .flat()
    .filter((one) => one.number)
  expect(verses).toHaveLength(2865)
  expect(verses.filter((one) => !one.meaning).map((one) => one.number)).toEqual([])
  expect(verses.filter((one) => one.breaks).length).toBeGreaterThan(1500)
})

test('every numbered verse of the other six books has a meaning', () => {
  const counts = { 1: 2271, 2: 4303, 3: 2469, 4: 2462, 6: 5789, 7: 3460 }
  for (const [division, count] of Object.entries(counts)) {
    const folder = `content/books/ramayana/${division}`
    const verses = readdirSync(folder).flatMap((file) => readChapter(readFileSync(`${folder}/${file}`, 'utf8'))).filter((one) => one.number)
    expect(verses, division).toHaveLength(count)
    expect(verses.filter((one) => !one.meaning), division).toEqual([])
  }
})

test('chapter 16 of the Araṇya Kāṇḍa is the one on winter, not chapter 14 again', () => {
  const lines = readChapter(readFileSync('content/books/ramayana/3/16.txt', 'utf8')).flatMap((one) => one.lines)
  expect(lines[1]).toContain('hemanta')
  const other = new Set(readChapter(readFileSync('content/books/ramayana/3/14.txt', 'utf8')).flatMap((one) => one.lines))
  expect(lines.filter((line) => other.has(line))).toEqual([])
})

test('the corrected spelling stands in the stored text, and the printed one is gone', () => {
  for (const [place, corrections] of Object.entries(CORRECTIONS)) {
    const [, chapter, number] = /^5\/(\d+)\.(\d+|end)$/.exec(place)!
    const lines = number === 'end' ? readChapter(readFileSync(`content/books/ramayana/5/${chapter}.txt`, 'utf8')).at(-1)!.lines : verse(Number(chapter), number!).lines
    const text = lines.join('\n')
    for (const [printed, corrected] of corrections) {
      expect(text, place).toContain(corrected)
      if (!corrected.includes(printed)) expect(text, place).not.toContain(printed)
    }
  }
})

test('a new run keeps breaks and meanings only where the text is unchanged', () => {
  const old = '1\nrāmo gacchati\n+ rāmo gacchati | rāmaḥ gacchati\n= Rāma goes.\n\n2\nsītā gacchati\n= Sītā goes.\n'
  expect(keepAdded(old, '1\nrāmo gacchati\n\n2\nsītā tiṣṭhati\n')).toBe(
    '1\nrāmo gacchati\n+ rāmo gacchati | rāmaḥ gacchati\n= Rāma goes.\n\n2\nsītā tiṣṭhati\n',
  )
})

test('a meaning is added to its verse, replaces an older one, and is refused for a verse that is not there', () => {
  const chapter = '1\nrāmo gacchati\n= Old.\n\n2\nsītā gacchati\n'
  expect(addMeanings(chapter, new Map([['1', 'Rāma goes.']]))).toBe('1\nrāmo gacchati\n= Rāma goes.\n\n2\nsītā gacchati\n')
  expect(() => addMeanings(chapter, new Map([['3', 'No one.']]))).toThrow('No verse 3')
  expect(addMeanings('1\nrāmaḥ\n\n1\nsītā\n', new Map([['1/2', 'Sītā.']]))).toBe('1\nrāmaḥ\n\n1\nsītā\n= Sītā.\n')
})

test('breaks that do not fit their line are refused', () => {
  expect(() => readChapter('1\nrāmo gacchati\n+ rāmo-tiṣṭhati | rāmaḥ tiṣṭhati\n')).toThrow('do not fit')
})

test.for([
  ['kiṃcid', '', 'kiṃcit'],
  ['kaścic', '', 'kaścit'],
  ['rājaṃś', '', 'rājan'],
  ['sarayvāś', '', 'sarayvāḥ'],
  ['hanumato', 'Case=Gen|Number=Sing', 'hanumataḥ'],
  ['prabho', 'Case=Voc|Number=Sing', 'prabho'],
  ['atho', '', 'atho'],
])('%s stands alone as %s', ([form, features, expected]) => {
  expect(alone(form!, features)).toBe(expected)
})

test('the corrected divisions stand in the stored breaks, and no word keeps a changed last sound', () => {
  const rows = (book: string, division: string, chapter: string) => readFileSync(`content/books/${book}/${division}/${chapter}.txt`, 'utf8')
  for (const [place, [given, corrected]] of Object.entries(BREAK_CORRECTIONS)) {
    const [, book, division, chapter, number] = /^(.+)\/(\d+)\/(\d+)\.(\d+)$/.exec(place)!
    const block = rows(book!, division!, chapter!).split('\n\n').find((one) => one.trimStart().startsWith(`${number}\n`))!
    const words = ` ${block.split('\n').filter((row) => row.startsWith('+ ')).map((row) => row.split(' | ')[1]).join(' ')} `
    if (corrected === null) {
      expect(words, place).not.toContain(` ${given} `)
      continue
    }
    expect(words, place).toContain(corrected)
    if (!corrected.includes(given)) expect(words.replaceAll(corrected, ''), place).not.toContain(` ${given} `)
  }
  for (let chapter = 1; chapter <= 68; chapter++)
    for (const row of rows('ramayana', '5', `${chapter}`).split('\n').filter((one) => one.startsWith('+ ')))
      expect(row.split(' | ')[1]!.split(' ').filter((word) => /[dgḍcjñśl]$/.test(word)), row).toEqual([])
})
