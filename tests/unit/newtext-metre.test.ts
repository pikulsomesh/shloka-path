import { describe, expect, test } from 'vitest'
import { identifyMetre, syllables, weights } from '../../tools/newtext/metre.ts'

const SHUKLAM = ['śuklāmbaradharaṃ viṣṇuṃ śaśivarṇaṃ caturbhujam', 'prasannavadanaṃ dhyāyet sarvavighnopaśāntaye']

describe('syllables', () => {
  test('keeps the whole cluster in the onset, and final consonants behind', () => {
    expect(syllables('rakṣo')).toEqual(['ra', 'kṣo'])
    expect(syllables('syād indra-vajrā')).toEqual(['syād', 'i', 'ndra', 'va', 'jrā'])
    expect(syllables('duḥkhaṃ saukhyam')).toEqual(['duḥ', 'khaṃ', 'sau', 'khyam'])
  })

  test('joins to the input without spaces and punctuation', () => {
    const line = "ṛṣir uvāca: so'pi tām̐ś ca kḷptān, dharma-kṣetre || 12 ||"
    expect(syllables(line).join('')).toBe('ṛṣiruvācasopitām̐ścakḷptāndharmakṣetre')
  })

  test('keeps vowels of two words apart, and ḷ a consonant before a vowel', () => {
    expect(syllables('ca iti')).toEqual(['ca', 'i', 'ti'])
    expect(syllables('agnim īḷe')).toEqual(['a', 'gnim', 'ī', 'ḷe'])
  })
})

describe('weights', () => {
  test('counts consonants across words, and aspirates once', () => {
    expect(weights('ca')).toBe('L')
    expect(weights('tat')).toBe('G')
    expect(weights('tat tvam eva')).toBe('GLGL')
    expect(weights('tad eva')).toBe('LGL')
    expect(weights('sukha dhana')).toBe('LLLL')
    expect(weights('ca kṣetraṃ naḥ')).toBe('GGGG')
  })
})

// One traditional line for each metre, or the line that defines it.
const VERSES: [string, string, string][] = [
  ['trishtubh', 'triṣṭubh (indravajrā)', 'syād indravajrā yadi tau jagau gaḥ'],
  ['trishtubh', 'triṣṭubh (upendravajrā)', 'tvameva mātā ca pitā tvameva'],
  ['shalini', 'śālinī', 'mātā rāmo matpitā rāmacandraḥ'],
  ['rathoddhata', 'rathoddhatā', 'kauśalendrapadakañjamañjulau'],
  ['dodhaka', 'dodhaka', 'nirmalabhāsitaśobhitaliṅgam'],
  ['shuddhakamada', 'śuddhakāmadā', 'jayati te’dhikaṃ janmanā vrajaḥ'],
  ['svagata', 'svāgatā', 'svāgateti ranabhād guruyugmam'],
  ['vamshastha', 'vaṃśastha', 'śriyaḥ kurūṇām adhipasya pālanīṃ'],
  ['indravamsha', 'indravaṃśā', 'syād indravaṃśā tatajai rasaṃyutaiḥ'],
  ['bhujangaprayata', 'bhujaṅgaprayāta', 'namāmīśamīśāna nirvāṇarūpaṃ'],
  ['totaka', 'toṭaka', 'adharaṃ madhuraṃ vadanaṃ madhuraṃ'],
  ['drutavilambita', 'drutavilambita', 'nigamakalpatarorgalitaṃ phalaṃ'],
  ['sragvini', 'sragviṇī', 'acyutaṃ keśavaṃ rāmanārāyaṇaṃ'],
  ['praharshini', 'praharṣiṇī', 'mnau jrau gas tridaśayatiḥ praharṣiṇīyam'],
  ['manjubhashini', 'mañjubhāṣiṇī', 'tava suprabhātam aravindalocane'],
  ['vasantatilaka', 'vasantatilakā', 'govindam ādipuruṣaṃ tam ahaṃ bhajāmi'],
  ['rucira', 'rucirā', 'stuvanti ye stutibhiramūbhiranvahaṃ'],
  ['malini', 'mālinī', 'asitagirisamaṃ syāt kajjalaṃ sindhupātre'],
  ['tunaka', 'tūṇaka', 'devarājasevyamānapāvanāṅghripaṅkajam'],
  ['panchachamara', 'pañcacāmara', 'jaṭākaṭāhasambhramabhramannilimpanirjharī'],
  ['shikharini', 'śikhariṇī', 'śivaḥ śaktyā yukto yadi bhavati śaktaḥ prabhavituṃ'],
  ['mandakranta', 'mandākrāntā', 'kaścit kāntāvirahaguruṇā svādhikārāt pramattaḥ'],
  ['prithvi', 'pṛthvī', 'jasau jasayalā vasugrahayatiś ca pṛthvī guruḥ'],
  ['harini', 'hariṇī', 'nasamarasalā gaḥ ṣaḍvedair hayair hariṇī matā'],
  ['charchari', 'carcarī', 'ratnasānuśarāsanaṃ rajatādriśṛṅganiketanam'],
  ['shardulavikridita', 'śārdūlavikrīḍita', 'yā kundendutuṣārahāradhavalā yā śubhravastrāvṛtā'],
  ['sragdhara', 'sragdharā', 'yā sṛṣṭiḥ sraṣṭur ādyā vahati vidhihutaṃ yā havir yā ca hotrī'],
  ['ayigiri', 'ayi giri (the beat of the Mahiṣāsura Mardinī)', 'ayi girinandini nanditamedini viśvavinodini nandinute'],
]

describe('identifyMetre', () => {
  test.each(VERSES)('%s: %s', (id, name, pada) => {
    const perLine = syllables(pada).length
    expect(identifyMetre([pada])).toEqual({ id, name, perLine, issues: [], confidence: 'high' })
    // The same metre printed as half verses.
    const half = `${pada} ${pada}`
    expect(identifyMetre([half, half])).toEqual({ id, name, perLine: perLine * 2, issues: [], confidence: 'high' })
  })

  test('upajāti mixes the two triṣṭubh forms', () => {
    const verse = ['vāsāṃsi jīrṇāni yathā vihāya navāni gṛhṇāti naro\'parāṇi', 'tathā śarīrāṇi vihāya jīrṇānyanyāni saṃyāti navāni dehī']
    expect(identifyMetre(verse)).toEqual({ id: 'trishtubh', name: 'triṣṭubh (upajāti)', perLine: 22, issues: [], confidence: 'high' })
  })

  test('āryā by mātrās, in two lines or four', () => {
    const halves = ["yasyāḥ pāde prathame dvādaśa mātrās tathā tṛtīye'pi", 'aṣṭādaśa dvitīye caturthake pañcadaśa sāryā']
    expect(identifyMetre(halves)).toMatchObject({ id: 'arya', issues: [], confidence: 'high' })
    const padas = ['yasyāḥ pāde prathame', "dvādaśa mātrās tathā tṛtīye'pi", 'aṣṭādaśa dvitīye', 'caturthake pañcadaśa sāryā']
    expect(identifyMetre(padas)).toMatchObject({ id: 'arya', issues: [], confidence: 'high' })
  })

  test('mātrāsamaka only when each quarter has exactly 16 mātrās', () => {
    const first = 'veṇur madhuro reṇur madhuraḥ pāṇir madhuraḥ pādau madhurau'
    const second = 'nṛtyaṃ madhuraṃ sakhyaṃ madhuraṃ madhurādhipater akhilaṃ madhuram'
    expect(identifyMetre([first, second])).toMatchObject({ id: 'matrasamaka', issues: [], confidence: 'medium' })
    expect(identifyMetre([first.replace('reṇur', 'reṇu'), second])?.id).not.toBe('matrasamaka')
    expect(identifyMetre([first])).toBeNull()
  })

  test('anuṣṭubh in half verses and in single pādas', () => {
    expect(identifyMetre(SHUKLAM)).toMatchObject({ id: 'anushtubh', perLine: 16, issues: [], confidence: 'high' })
    const padas = ['śuklāmbaradharaṃ viṣṇuṃ', 'śaśivarṇaṃ caturbhujam', 'prasannavadanaṃ dhyāyet', 'sarvavighnopaśāntaye']
    expect(identifyMetre(padas)).toMatchObject({ id: 'anushtubh', perLine: 8, issues: [], confidence: 'high' })
  })

  test('accepts the vipulās', () => {
    // na, bha, ra and ma, before a regular even pāda.
    for (const odd of ['rāmo rājā vasati ca', 'rāmo rājā gacchati ca', 'rāmo rājā kāmadhenuḥ', 'rājā rājā rājarājaḥ', 'rāmo hi rājā rājendraḥ']) {
      expect(identifyMetre([`${odd} sarvavighnopaśāntaye`]), odd).toMatchObject({ id: 'anushtubh', issues: [] })
    }
  })

  test('names the syllable of a typo', () => {
    const even = identifyMetre([SHUKLAM[0], 'prasannavadanaṃ dhyāyet sarvavighnopāśāntaye'])
    expect(even).toMatchObject({ id: 'anushtubh', confidence: 'high', issues: [{ line: 1 }] })
    expect(even?.issues[0].message).toContain('line 2, second pāda, syllable 5 (pā) should normally be light')
    const odd = identifyMetre([SHUKLAM[0], 'prasannavadānaṃ dhyāyet sarvavighnopaśāntaye'])
    expect(odd?.issues).toHaveLength(1)
    expect(odd?.issues[0].message).toContain('line 2, first pāda, syllable 5 (dā) should normally be light')
    const long = identifyMetre(['yā kundendutuṣarahāradhavalā yā śubhravastrāvṛtā'])
    expect(long).toMatchObject({ id: 'shardulavikridita', confidence: 'high' })
    expect(long?.issues.map((i) => i.message)).toEqual(['line 1, syllable 6 (ṣa) should normally be heavy: check it'])
  })

  test('a dropped vowel still leaves the metre recognisable', () => {
    const found = identifyMetre(['govindam ādipuruṣaṃ tam ahaṃ bhajāmi', 'govindam ādipurṣaṃ tam ahaṃ bhajāmi'])
    expect(found).toMatchObject({ id: 'vasantatilaka', issues: [{ line: 1 }] })
    expect(found?.issues[0].message).toContain('has 13 syllables where 14 are expected')
  })

  test('a hypermetric pāda is an issue, not a failure', () => {
    const found = identifyMetre(['vinayo jayaḥ satyasandho dāśārhaḥ sātvatāṃ patiḥ'])
    expect(found).toMatchObject({ id: 'anushtubh', perLine: 16, issues: [{ line: 0 }] })
    expect(found?.issues).toHaveLength(1)
    expect(found?.issues[0].message).toContain('has 17 syllables where 16 are expected; its first pāda seems to have 9 (hypermetric)')
  })

  test('a verse of three lines', () => {
    expect(identifyMetre([...SHUKLAM, SHUKLAM[0]])).toMatchObject({ id: 'anushtubh', perLine: 16, issues: [], confidence: 'high' })
  })

  test('names aparavaktra, with 11 and 12 syllables in a half verse', () => {
    const half = ['suragaṇapitṛyakṣasevitaṃ hyasuraniśācarasiddhavanditam', 'varakanakahutāśanaprabhaṃ tvam api manasy abhidhehi bhāskaram']
    expect(identifyMetre(half)).toMatchObject({ id: 'aparavaktra', perLine: 23, issues: [] })
  })

  test('gives up on prose and on nothing', () => {
    expect(identifyMetre([])).toBeNull()
    expect(identifyMetre(['|| 1 ||'])).toBeNull()
    expect(identifyMetre(['oṃ namo bhagavate vāsudevāya'])).toBeNull()
    expect(identifyMetre(['atha yogānuśāsanam yogaścittavṛttinirodhaḥ tadā draṣṭuḥ svarūpe'])).toBeNull()
  })
})
