import { expect, test } from 'vitest'
import { texts } from '../../app/lib/text'
import { toSounds } from '../../app/lib/sanskrit'
import { fromIndianScript, scripts, toScript, type Script } from '../../app/lib/scripts'
import { markLine, soundsBefore } from '../../app/reader/marks'

const indian = (Object.keys(scripts) as Script[]).filter((script) => script !== 'roman')
const verses = texts.flatMap((text) => text.verses)
const lines = verses.flatMap((verse) => [...verse.lines, ...(verse.speaker ? [verse.speaker] : [])])
const spellings = lines.flatMap(({ printed, easy, words }) => [printed, easy, ...words.flatMap(({ form, parts }) => [form, ...parts])])

/** The only sounds that a script prints alike, so that they cannot be told apart again. */
const alike = (script: Script) => (roman: string) => {
  if (script === 'bengali' || script === 'odia') return roman.replace(/v/g, 'b')
  if (script === 'tamil') return roman.replace(/m̐/g, 'ṃ')
  if (script === 'malayalam') return roman.replace(/ṅ(?=-?(kh|g))|m(?=-?b)/g, 'ṃ')
  // Before a sound of its own row, ṃ is said as that row's nasal, so this loses nothing that is heard.
  if (script === 'telugu' || script === 'kannada') return roman.replace(/ṅ(?=-?[kg])|ñ(?=-?[cj])|ṇ(?=-?[ṭḍ])|n(?=-?[td])|m(?=-?[pb])/g, 'ṃ')
  return roman
}

test.each(indian)('every line and word comes back unchanged from %s', (script) => {
  const same = alike(script)
  expect(spellings.length).toBeGreaterThan(1000)
  for (const roman of spellings) expect(same(fromIndianScript(toScript(roman, script))), roman).toBe(same(roman))
})

test.each(indian)('every sound has its own letters in %s', (script) => {
  const consonants = 'k kh g gh ṅ c ch j jh ñ ṭ ṭh ḍ ḍh ṇ t th d dh n p ph b bh m y r l v ś ṣ s h'.split(' ')
  const vowels = 'a ā i ī u ū ṛ ṝ ḷ e ai o au'.split(' ')
  const all = [...vowels, ...consonants.flatMap((c) => vowels.map((v) => c + v)), ...['aṃ', 'aḥ', 'at', 'a’tra']]
  const written = all.map((roman) => toScript(roman, script))
  expect(new Set(written).size).toBe(new Set(all.map(alike(script))).size)
  expect(written.join('')).not.toMatch(/[a-zāīūṛṝḷṅñṭḍṇśṣṃḥ]/)
  for (const roman of all) expect(fromIndianScript(toScript(roman, script))).toBe(alike(script)(roman))
})

test.each(indian)('pieces and marks spell the same as the whole line in %s', (script) => {
  for (const verse of verses) {
    for (const line of verse.lines) {
      for (const view of ['easy', 'printed'] as const) {
        const quarters = markLine(line, view, verse.metre, script)
        const shown = quarters.map((pieces, q) =>
          pieces.map((piece, p) => piece.runs.map((run, r) => (run.gap ? '-' : toScript(run.roman, script, soundsBefore(quarters, q, p, r)))).join('')))
        // A quarter can end inside a word, at a hyphen.
        const text = shown.map((words) => words.join(' ')).reduce((all, next) => all + (all.endsWith('-') || next.startsWith('-') ? '' : ' ') + next)
        expect(text).toBe(toScript(line[view], script))
      }
    }
  }
})

test('uses the usual spelling of each script', () => {
  const expected: Record<string, Partial<Record<Script, string>>> = {
    viṣṇuḥ: { telugu: 'విష్ణుః', kannada: 'ವಿಷ್ಣುಃ', malayalam: 'വിഷ്ണുഃ', bengali: 'বিষ্ণুঃ', odia: 'ବିଷ୍ଣୁଃ', gujarati: 'વિષ્ણુઃ', tamil: 'விஷ்ணு꞉' },
    keśavo: { telugu: 'కేశవో', kannada: 'ಕೇಶವೋ', malayalam: 'കേശവോ', bengali: 'কেশবো', odia: 'କେଶବୋ', gujarati: 'કેશવો', tamil: 'கேஶவோ' },
    nārāyaṇaḥ: { bengali: 'নারায়ণঃ'.normalize('NFC'), odia: 'ନାରାୟଣଃ', tamil: 'நாராயண꞉' },
    yogaḥ: { bengali: 'যোগঃ', odia: 'ଯୋଗଃ', tamil: 'யோக³꞉' },
    saṃyogaḥ: { bengali: 'সংযোগঃ', odia: 'ସଂଯୋଗଃ', tamil: 'ஸம்ʼயோக³꞉' },
    sūryaḥ: { bengali: 'সূর্যঃ', odia: 'ସୂର୍ଯଃ', malayalam: 'സൂര്യഃ' },
    satyaḥ: { bengali: 'সত্যঃ', odia: 'ସତ୍ୟଃ' },
    viśvaṃ: { bengali: 'বিশ্বং', odia: 'ବିଶ୍ୱଂ', tamil: 'விஶ்வம்ʼ' },
    sarvaḥ: { bengali: 'সর্বঃ', odia: 'ସର୍ବଃ', malayalam: 'സർവഃ' },
    śaṅkhabhṛt: { telugu: 'శంఖభృత్', malayalam: 'ശംഖഭൃത്', odia: 'ଶଙ୍ଖଭୃତ୍' },
    jagatprabhuḥ: { bengali: 'জগৎপ্রভুঃ' },
    tasmāt: { bengali: 'তস্মাৎ', odia: 'ତସ୍ମାତ୍', malayalam: 'തസ്മാത്' },
    śrīmān: { malayalam: 'ശ്രീമാൻ', tamil: 'ஶ்ரீமான்' },
    kṛṣṇaḥ: { telugu: 'కృష్ణః', odia: 'କୃଷ୍ଣଃ', tamil: 'க்ருʼஷ்ண꞉' },
    govindaḥ: { telugu: 'గోవిందః', kannada: 'ಗೋವಿಂದಃ', malayalam: 'ഗോവിന്ദഃ', bengali: 'গোবিন্দঃ', odia: 'ଗୋବିନ୍ଦଃ', gujarati: 'ગોવિન્દઃ', tamil: 'கோ³விந்த³꞉' },
    'padmanābho’maraprabhuḥ': { telugu: 'పద్మనాభోఽమరప్రభుః', tamil: 'பத்³மனாபோ⁴ऽமரப்ரபு⁴꞉' },
  }
  for (const [roman, spellings] of Object.entries(expected)) {
    for (const [script, text] of Object.entries(spellings)) expect(toScript(roman, script as Script & 'tamil'), `${roman} in ${script}`).toBe(text)
  }
})

test('reads what learners type in their own script', () => {
  expect(fromIndianScript('విష్ణు')).toBe('viṣṇu')
  expect(fromIndianScript('ಕೆಶವ')).toBe('keśava') // short e
  expect(fromIndianScript('গরুড়')).toBe('garuḍa')
  expect(fromIndianScript('വിഷ്ണു 43')).toBe('viṣṇu 43')
  expect(fromIndianScript('கேஶவ')).toBe('keśava')
  expect(fromIndianScript('viṣṇu, name 7')).toBe('viṣṇu, name 7')
  expect(toSounds(fromIndianScript('विष्णु'))).toEqual(['v', 'i', 'ṣ', 'ṇ', 'u'])
})
