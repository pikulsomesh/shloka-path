import { describe, expect, test } from 'vitest'
import { toDevanagari } from '../../app/lib/sanskrit.ts'
import { detectScheme, toIast, type Scheme } from '../../tools/newtext/script.ts'

const verses: Record<Scheme, string>[] = [
  {
    devanagari: 'शुक्लाम्बरधरं विष्णुं शशिवर्णं चतुर्भुजम् ।\nप्रसन्नवदनं ध्यायेत् सर्वविघ्नोपशान्तये ॥',
    iast: 'śuklāmbaradharaṃ viṣṇuṃ śaśivarṇaṃ caturbhujam |\nprasannavadanaṃ dhyāyet sarvavighnopaśāntaye ||',
    itrans: 'shuklAmbaradharaM viShNuM shashivarNaM chaturbhujam |\nprasannavadanaM dhyAyet sarvavighnopashAntaye ||',
    hk: 'zuklAmbaradharaM viSNuM zazivarNaM caturbhujam |\nprasannavadanaM dhyAyet sarvavighnopazAntaye ||',
  },
  {
    devanagari: 'कर्मण्येवाधिकारस्ते मा फलेषु कदाचन ।\nमा कर्मफलहेतुर्भूर्मा ते सङ्गोऽस्त्वकर्मणि ॥ ४७ ॥',
    iast: "karmaṇyevādhikāraste mā phaleṣu kadācana |\nmā karmaphalaheturbhūrmā te saṅgo’stvakarmaṇi || 47 ||",
    itrans: 'karmaNyevaadhikaaraste maa phaleShu kadaachana |\nmaa karmaphalaheturbhuurmaa te sa~Ngo.astvakarmaNi || 47 ||',
    hk: "karmaNyevAdhikAraste mA phaleSu kadAcana |\nmA karmaphalaheturbhUrmA te saGgo'stvakarmaNi || 47 ||",
  },
  {
    devanagari: 'क्षेत्रज्ञं चापि मां विद्धि सर्वक्षेत्रेषु भारत ।\nक्षेत्रक्षेत्रज्ञयोर्ज्ञानं यत्तज्ज्ञानं मतं मम ॥',
    iast: 'kṣetrajñaṃ cāpi māṃ viddhi sarvakṣetreṣu bhārata |\nkṣetrakṣetrajñayorjñānaṃ yattajjñānaṃ mataṃ mama ||',
    itrans: 'kShetraj~naM chApi mAM viddhi sarvakShetreShu bhArata .\nxetrakShetraGYayordnyAnaM yattajj~nAna.n mata.m mama ..',
    hk: 'kSetrajJaM cApi mAM viddhi sarvakSetreSu bhArata |\nkSetrakSetrajJayorjJAnaM yattajjJAnaM mataM mama ||',
  },
  {
    devanagari: 'यदा यदा हि धर्मस्य ग्लानिर्भवति भारत ।\nअभ्युत्थानमधर्मस्य तदात्मानं सृजाम्यहम् ॥',
    iast: 'yadā yadā hi dharmasya glānirbhavati bhārata |\nabhyutthānamadharmasya tadātmānaṃ sṛjāmyaham ||',
    itrans: 'yadaa yadaa hi dharmasya glaanirbhavati bhaarata |\nabhyutthaanamadharmasya tadaatmaanaM sR^ijaamyaham ||',
    hk: 'yadA yadA hi dharmasya glAnirbhavati bhArata |\nabhyutthAnamadharmasya tadAtmAnaM sRjAmyaham ||',
  },
]

const schemes: Scheme[] = ['devanagari', 'iast', 'itrans', 'hk']
const iast = (text: string, scheme: Scheme) => toIast(text, scheme).text
const warnings = (text: string, scheme: Scheme) => toIast(text, scheme).warnings

describe('traditional verses', () => {
  for (const verse of verses) {
    test(verse.iast.slice(0, 24), () => {
      for (const scheme of schemes) {
        expect(detectScheme(verse[scheme])).toBe(scheme)
        expect(toIast(verse[scheme], scheme)).toEqual({ text: verse.iast, warnings: [] })
      }
      const bars = (text: string) => text.replaceAll('||', '॥').replaceAll('|', '।')
      expect(bars(toDevanagari(verse.iast)).replace(/\d/g, (d) => '०१२३४५६७८९'[Number(d)]!)).toBe(verse.devanagari)
    })
  }
})

test('every vowel and consonant survives Devanagari and back', () => {
  const vowels = 'a ā i ī u ū ṛ ṝ ḷ e ai o au'.split(' ')
  const consonants = 'k kh g gh ṅ c ch j jh ñ ṭ ṭh ḍ ḍh ṇ t th d dh n p ph b bh m y r l v ś ṣ s h'.split(' ')
  const text = [...vowels, ...consonants.flatMap((c) => [c, ...vowels.map((v) => c + v)])].join(' ')
  expect(toIast(toDevanagari(text), 'devanagari')).toEqual({ text, warnings: [] })
})

test('folds the other Roman spellings', () => {
  expect(toIast('Tēna kr̥tō ’haṁ pitr̥̄n kl̥ptaḥ', 'iast'))
    .toEqual({ text: "tena kṛto ’haṃ pitṝn kḷptaḥ", warnings: [] })
  expect(iast('s\u0301iva s\u0323an\u0323d\u0323a', 'iast')).toBe('śiva ṣaṇḍa')
})

test('reads the variant ASCII spellings', () => {
  const same = (scheme: Scheme, spellings: string, expected: string) => {
    for (const s of spellings.split(' ')) expect(toIast(s, scheme), s).toEqual({ text: expected, warnings: [] })
  }
  same('itrans', 'gachChati gachchhati gacchati', 'gacchati')
  same('itrans', 'pitRRIn pitR^In', 'pitṝn')
  same('itrans', 'kLLipta kL^ipta', 'kḷpta')
  same('itrans', 'ga~NgA gaN^gaa', 'gaṅgā')
  same('itrans', 'pa~ncha paJNcha', 'pañca')
  same('itrans', 'shiiva shIva sheeva', 'śīva')
  same('itrans', 'viShNu vishhNu wiShNu', 'viṣṇu')
  same('itrans', 'OM AUM oM', 'oṃ')
  same('itrans', 'tat.h tat', 'tat')
  same('hk', 'pitRRn', 'pitṝn')
  same('hk', 'klRpta', 'kḷpta')
  expect(iast('lRR gacchati OM', 'hk')).toBe('ḹ gacchati oṃ')
  expect(iast('1.2 rAmaH.', 'itrans')).toBe('1.2 rāmaḥ|')
})

test('Devanagari signs', () => {
  expect(toIast('ॐ ताँल्लोकान् रामं १२॥', 'devanagari'))
    .toEqual({ text: 'oṃ tām\u0310llokān rāmaṃ 12||', warnings: [] })
  expect(toIast('क्\u200dष\u200c \ufeffतेऽंशाः', 'devanagari')).toEqual({ text: "kṣa te’ṃśāḥ", warnings: [] })
  expect(toIast('न इति\r\n\n  त्वम्', 'devanagari')).toEqual({ text: 'na iti\n\n  tvam', warnings: [] })
})

test('Roman texts may borrow ॐ and the bars', () => {
  for (const [text, scheme] of [['ॐ śivāya ॥', 'iast'], ['ॐ shivAya ॥', 'itrans'], ['ॐ zivAya ॥', 'hk']] as const) {
    expect(detectScheme(text)).toBe(scheme)
    expect(toIast(text, scheme)).toEqual({ text: 'oṃ śivāya ||', warnings: [] })
  }
})

test('Vedic accents are dropped with one warning', () => {
  const { text, warnings } = toIast('अ॒ग्निम्\nई॑ळे पु॒रोहि॑तं', 'devanagari')
  expect(text).toBe('agnim\nīḻe purohitaṃ')
  expect(warnings).toHaveLength(2)
  expect(warnings[0]).toMatch(/^line 1: Vedic accent/)
  expect(warnings[1]).toMatch(/^line 2: .*ळ/)
  expect(iast('agním ī́ḷe', 'iast')).toBe('agnim īḷe')
})

test('letters that Roman runs together are reported', () => {
  for (const [text, scheme, expected] of [
    ['प्रउग', 'devanagari', 'prauga'],
    ['praüga', 'iast', 'prauga'],
    ['pra_uga', 'itrans', 'prauga'],
    ['षट्हस्त', 'devanagari', 'ṣaṭhasta'],
  ] as const) {
    const read = toIast(text, scheme)
    expect(read.text).toBe(expected)
    expect(read.warnings, text).toEqual([expect.stringMatching(/^line 1: .*separate letters/)])
  }
})

test('names what it cannot read, with the line', () => {
  expect(warnings('राम\nவணக்கம்', 'devanagari')[0]).toMatch(/^line 2: not Sanskrit .*வ \(U\+0BB5\)/)
  expect(warnings('rāma\nfaqxw', 'iast')).toEqual([
    'line 2: not Sanskrit letters or signs: f (U+0066), q (U+0071), x (U+0078), w (U+0077)',
  ])
  expect(toIast('क़लम', 'devanagari')).toEqual({ text: 'kalama', warnings: [expect.stringContaining('not a Sanskrit letter')] })
  expect(toIast('Kala', 'hk')).toEqual({ text: 'kala', warnings: [expect.stringContaining('"K"')] })
  expect(warnings('राम:', 'devanagari')).toEqual([expect.stringContaining('visarga')])
  expect(warnings('Shiva', 'iast')).toEqual([expect.stringContaining('"sh"')])
  expect(warnings('kṃ', 'iast')).toEqual([expect.stringContaining('does not follow a vowel')])
  // A stray sign or virama has no letter to sit on.
  expect(warnings('ाक', 'devanagari')).toHaveLength(1)
})
