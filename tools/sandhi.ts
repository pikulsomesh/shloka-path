// Joins Sanskrit words by the regular sound changes, so that a split can be checked by putting it back together.
// It covers what the published verses need, and throws when it meets a case it does not know.
import { isConsonant, isVowel, toSounds } from '../app/lib/sanskrit.ts'

export interface Join {
  text: string
  /** What changed, in plain words, or null when the sounds simply meet. */
  change: string | null
}

const LONG: Record<string, string> = { a: 'ā', ā: 'ā', i: 'ī', ī: 'ī', u: 'ū', ū: 'ū' }
const VOICED: Record<string, string> = { k: 'g', ṭ: 'ḍ', t: 'd', p: 'b' }
const PLAIN: Record<string, string> = { bh: 'b', dh: 'd', gh: 'g' }
const HARD = new Set('k kh c ch ṭ ṭh t th p ph ś ṣ s'.split(' '))
const NASAL = new Set('ṅ ñ ṇ n m'.split(' '))

// Pairs that the text joins in its own way: [first, second, joined, what happens].
const IRREGULAR = [
  ['nyagrodhaḥ', 'udumbaraḥ', 'nyagrodhodumbaraḥ', 'aḥ + u becomes o here, against the usual rule'],
  // vartata idam would be regular. The metre merges the vowels a second time.
  ['vartate', 'idam', 'vartatedam', 'e + i becomes e (irregular)'],
  // The refrain pauses before om, so u does not become v.
  ['bhirakṣatu', 'om', 'bhirakṣatuom', 'u stays before om, because of the pause'],
  // śiraūru would be regular.
  ['śiras', 'ūru', 'śiroru', 'as + ū becomes o (irregular)'],
  // In the Veṅkaṭeśa Suprabhātam, each quarter ends with a pause, and the copies print the sounds unjoined there.
  ['govinda', 'uttiṣṭha', 'govindauttiṣṭha', 'a and u stay apart, because of the pause'],
  ['madhukaiṭabhāreḥ', 'vakṣovihāriṇi', 'madhukaiṭabhāreḥvakṣovihāriṇi', 'ḥ stays before v, because of the pause'],
  ['vāsavādyāḥ', 'traivikramādicaritam', 'vāsavādyāḥtraivikramādicaritam', 'ḥ stays before t, because of the pause'],
  ['ārāt', 'śeṣādriśekharavibho', 'ārātśeṣādriśekharavibho', 't stays before ś, because of the pause'],
  ['śatapatragatālivargāḥ', 'hartum', 'śatapatragatālivargāḥhartum', 'ḥ stays before h, because of the pause'],
  ['prahṛṣṭāḥ', 'tiṣṭhanti', 'prahṛṣṭāḥtiṣṭhanti', 'ḥ stays before t, because of the pause'],
  // saptarṣayaḥ would be regular. The metre needs the extra syllable, and grammar allows it before ṛ.
  ['sapta', 'ṛṣayaḥ', 'saptaṛṣayaḥ', 'a and ṛ stay apart, which is allowed before ṛ'],
  ['rājan', 'tasya', 'rājantasya', 'n stays before t (irregular; usually ṃs)'],
  // In the Āditya Hṛdayam these stay apart, because the metre needs both syllables.
  ['mārtāṇḍaḥ', 'aṃśumān', 'mārtāṇḍaaṃśumān', 'ḥ drops, and the two vowels stay apart to keep the metre (irregular)'],
  ['tamobhedī', 'ṛgyajuḥsāmapāragaḥ', 'tamobhedīṛgyajuḥsāmapāragaḥ', 'ī and ṛ stay apart, because of the pause'],
  ['sahasrāṃśo', 'ādityāya', 'sahasrāṃśoādityāya', 'o stays before ā, because of the pause'],
  // Tulsīdās keeps ṃ here, because the metre needs the long syllable.
  ['akhaṇḍam', 'ajam', 'akhaṇḍaṃajam', 'm becomes ṃ before a, against the usual rule, to keep the metre'],
  // Pauses in the hymns to Gaṇeśa and the guru, where the metre needs both syllables.
  ['ca', 'ekadantam', 'caekadantam', 'a and e stay apart, because of the pause'],
  ['sarve', 'ūcuḥ', 'sarveūcuḥ', 'e stays before ū, because of the pause'],
  ['ca', 'ṛṣīṇām', 'caṛṣīṇām', 'a and ṛ stay apart, which is allowed before ṛ'],
  ['ca', 'ṛṇahartā', 'caṛṇahartā', 'a and ṛ stay apart, because of the pause'],
  ['tridhā', 'ṛgyajuḥsāmamūrtiḥ', 'tridhāṛgyajuḥsāmamūrtiḥ', 'ā and ṛ stay apart, which is allowed before ṛ'],
  // Printed joined in the Subrahmaṇya Bhujaṅgam, where other texts print the n unchanged.
  ['hatendrāriṣaṇḍān', 'jagattrāṇaśauṇḍān', 'hatendrāriṣaṇḍāñjagattrāṇaśauṇḍān', 'n before j becomes ñ'],
  ['pracaṇḍān', 'śraye', 'pracaṇḍāñśraye', 'n before ś becomes ñ'],
  ['jayānandabhūman', 'jaya', 'jayānandabhūmañjaya', 'n before j becomes ñ'],
  ['jayāpāradhāman', 'jaya', 'jayāpāradhāmañjaya', 'n before j becomes ñ'],
  ['chāyā', 'churaṇa', 'chāyācchuraṇa', 'ch may become cch after a long vowel too'],
  // The vowels that ai leaves behind. No other word in these texts needs it.
  ['kasyai', 'unnatyai', 'kasyāunnatyai', 'ai before u becomes ā'],
  ['mahimnaḥ', 'stavapāṭhasya', 'mahimnastavapāṭhasya', 'ḥ may drop before st'],
  ['om', 'asya', 'oṃasya', 'oṃ keeps its ṃ, because of the pause'],
  // In the Devī hymns.
  ['devi', 'ādyaśakti', 'deviādyaśakti', 'i stays before ā, because of the pause'],
  ['mahāduḥkhabhīruḥ', 'papāta', 'mahāduḥkhabhīrupapāta', 'ḥ is missing before p, as the copies print it (irregular)'],
  ['nakhān', 'śūleśvarī', 'nakhāñchūleśvarī', 'n + ś becomes ñch'],
  // In the Nārāyaṇa Kavaca the metre needs a single ch here.
  ['mama', 'chindhi', 'mamachindhi', 'ch stays single after a short vowel here, to keep the metre'],
  ['chindhi', 'chindhi', 'chindhichindhi', 'ch stays single after a short vowel here, to keep the metre'],
  ['chatacandra', 'chādaya', 'chatacandrachādaya', 'ch stays single after a short vowel here, to keep the metre'],
  ['carman', 'śatacandra', 'carmañchatacandra', 'n + ś becomes ñch'],
  ['prahāpayan', 'lokabhayam', 'prahāpayaṃllokabhayam', 'n before l becomes a nasal l, written ṃl'],
  ['asatā', 'chāyayā', 'asatācchāyayā', 'ch may become cch after a long vowel too'],
  ['nānā', 'chidra', 'nānācchidra', 'ch may become cch after a long vowel too'],
  // Printed with n unchanged before l, which is allowed.
  ['devāsuragaṇān', 'lokān', 'devāsuragaṇānlokān', null],
  ['bhavān', 'lokatātaḥ', 'bhavānlokatātaḥ', null],
  // The edition writes n before st as it is written before t.
  ['amuṣmin', 'stave', 'amuṣmiṃstave', 'n before st becomes ṃ here (irregular)'],
] as const
/**
 * Pairs around the pause in the middle of a line, mostly of the Śiva Sahasranāma, where the metre needs both vowels. The value
 * is what a final aḥ turns into there.
 */
const APART: Record<string, '' | 'a' | 'o'> = {
  'hāṭakanibhapītāmbara abhayam': '',
  // Each name of the Nāma Rāmāyaṇam ends with a pause.
  'rāma avanītanayākāmita': '',
  'rāma agastyānugrahavardhita': '',
  'rāma ahimahirāvaṇacāraṇa': '',
  'rāma abhiṣiktavibhīṣaṇanuta': '',
  'rāma aśvamedhakratudīkṣita': '',
  'rāma āyodhyakajanamuktida': '',
  'jñātvā antakāle': '',
  'ca udagraḥ': '',
  'ca ārdracarmāmbarāvṛtaḥ': '',
  'vibhāgajñaḥ atulyaḥ': 'o',
  'śriyāvāsī upadeśakaraḥ': '',
  'ca atidīptaḥ': '',
  'bījakartā adhyātmānugataḥ': '',
  'mahājvālaḥ atidhūmraḥ': 'o',
  'ca indriyam': '',
  // In the Devī Kavacam.
  'devī īśvarī': '',
  'aindrī āgneyyām': '',
  'kaumārī aiśānyām': '',
  'ca uttaroṣṭhe': '',
  'devī udare': '',
  'eva ajitaḥ': '',
  'ca abhigamyaḥ': '',
  'devaḥ anukārī': 'a',
  'vṛddhaḥ ativṛddhaḥ': 'o',
  'karasthālī ūrdhvasaṃhananaḥ': '',
  'sūkṣmātmā amṛtaḥ': '',
  // The same pause in the hymns to Śiva.
  'ca acchidraiḥ': '',
  'kariṣyāmi ekabilvam': '',
  'dṛṣṭvā ekabilvam': '',
  'koṭidānāni aśvamedhaśatāni': '',
  'dantyaśvakoṭidānāni aśvamedhaśatāni': '',
  'yajñakoṭisahasrāṇi ekabilvam': '',
  'āyātu ekabilvam': '',
  'eva oṅkārāya': '',
  'namanti ṛṣayaḥ': '',
  'pāhi āpanna': '',
  'apekṣante indram': '',
  // Hymn of the names of Durgā.
  'jayā ādyā': '',
  'ca anekāstrasya': '',
  'ca anantā': '',
}
/** Words whose ḥ stands for an older r, which returns before a soft sound. The second kind are only whole words. */
const HIDDEN_R = /(punaḥ|jaganmātaḥ)$/
const HIDDEN_R_WORDS = new Set(['prātaḥ', 'mātaḥ', 'bhrātaḥ'])

const isSoft = (sound: string) => isVowel(sound) || (isConsonant(sound) && !HARD.has(sound))

function joinVowels(a: string, b: string): string {
  if (LONG[a] && LONG[a] === LONG[b]) return LONG[a]
  if (a === 'a' || a === 'ā') {
    const merged = { i: 'e', ī: 'e', u: 'o', ū: 'o', ṛ: 'ar', e: 'ai', ai: 'ai', o: 'au', au: 'au' }[b]
    if (merged) return merged
  }
  const glide = { i: 'y', ī: 'y', u: 'v', ū: 'v', ṛ: 'r' }[a]
  if (glide) return glide + b
  throw new Error(`No rule for ${a} + ${b}`)
}

/** `word` is the last word of `first`, for when `first` is a longer stretch of the line. */
export function join(first: string, second: string, word = first): Join {
  const a = toSounds(first)
  const b = toSounds(second)
  const last = a.at(-1)!
  const before = a.at(-2)
  const next = b[0]!
  const make = (end: string, start: string, change: string | null): Join => ({
    text: a.slice(0, end === last ? undefined : -1).join('') + (end === last ? '' : end) + start + b.slice(1).join(''),
    change,
  })
  const same = make(last, next, null)

  for (const [one, two, joined, change] of IRREGULAR)
    if (first.endsWith(one) && second === two) return { text: first.slice(0, -one.length) + joined, change }

  for (const [pair, apart] of Object.entries(APART)) {
    const [one, two] = pair.split(' ') as [string, string]
    if (second !== two || (word !== one && !first.endsWith(one))) continue
    return { text: (apart ? a.slice(0, -2).join('') + apart : first) + second, change: 'the two vowels stay apart, because of the pause' }
  }

  if (isVowel(last)) {
    if (next === 'ch' && !'āīūeo'.includes(last)) return make(last, 'cch', 'ch after a short vowel becomes cch')
    if (!isVowel(next)) return same
    if (word === 'no' && next !== 'a') return same // na + u, whose o never changes
    if ((last === 'e' || last === 'o') && next === 'a') return make(`${last}’`, '', `after ${last}, the a falls silent`)
    if (last === 'e' && next !== 'a') return make('a', next, `e before ${next} becomes a`)
    if (last === 'au') return make('āv', next, `au before ${next} becomes āv`)
    const merged = joinVowels(last, next)
    return make(merged, '', `${last} + ${next} becomes ${merged}`)
  }

  if (last === 'ḥ') {
    if (word === 'saḥ' && isConsonant(next)) return { text: `${first.slice(0, -1)}${second}`, change: 'saḥ loses its ḥ before a consonant' }
    if (word === 'eṣaḥ' && isConsonant(next)) return make('', next, `ḥ drops before ${next}`)
    if (HARD.has(next)) {
      const hiss = next === 't' || next === 'th' ? 's' : next === 'c' || next === 'ch' ? 'ś' : null
      return hiss ? make(hiss, next, `ḥ before ${next} becomes ${hiss}`) : same
    }
    const stem = a.slice(0, -2).join('')
    const rest = b.slice(1).join('')
    if (HIDDEN_R.test(first) || HIDDEN_R_WORDS.has(word)) return make('r', next, `ḥ before ${next} becomes r`)
    if (before === 'a') {
      if (next === 'a') return { text: `${stem}o’${rest}`, change: 'aḥ + a becomes o, and the a falls silent' }
      if (isVowel(next)) return { text: `${stem}a${next}${rest}`, change: `ḥ drops before ${next}` }
      return { text: `${stem}o${next}${rest}`, change: `aḥ before ${next} becomes o` }
    }
    if (before === 'ā') return make('', next, `ḥ drops before ${next}`)
    if (next === 'r') return { text: a.slice(0, -2).join('') + (LONG[before!] ?? before) + second, change: 'ḥ drops before r' }
    return make('r', next, `ḥ before ${next} becomes r`)
  }

  // Stems in -as, -us and -is inside a compound, such as tapas and dhanus, and r before a hiss, as in antar.
  if (last === 's' && isConsonant(next) && next !== 't' && next !== 'th') {
    if (isSoft(next) && before === 'a') return { text: a.slice(0, -2).join('') + 'o' + second, change: `as before ${next} becomes o` }
    if (isSoft(next)) return make('r', next, `s before ${next} becomes r`)
    if (next === 's') return make('ḥ', next, 's before s becomes ḥ')
    if (before !== 'a' && 'k kh p ph'.split(' ').includes(next)) return make('ṣ', next, `s before ${next} becomes ṣ`)
    throw new Error(`No rule for ${first} + ${second}`)
  }
  if (last === 's' && before === 'a' && next === 'a')
    return { text: `${a.slice(0, -2).join('')}o’${b.slice(1).join('')}`, change: 'as + a becomes o, and the a falls silent' }
  if (last === 'r' && next === 's') return make('ḥ', next, 'r before s becomes ḥ')

  if (last === 'm') return isVowel(next) ? same : make('ṃ', next, `m before ${next} becomes ṃ`)

  if (last === 't') {
    if (NASAL.has(next)) return make('n', next, `t before ${next} becomes n`)
    if (next === 'c' || next === 'j' || next === 'l' || next === 'ṭ' || next === 'ḍ') return make(next, next, `t before ${next} becomes ${next}`)
    if (next === 'ch') return make('c', 'ch', 't before ch becomes c')
    if (next === 'ś') return make('c', 'ch', 't + ś becomes cch')
    if (next === 'h') return make('d', 'dh', 't + h becomes ddh')
  }
  if (last === 'k' && next === 'h') return make('g', 'gh', 'k + h becomes ggh')
  if (last === 'k' && NASAL.has(next)) return make('ṅ', next, `k before ${next} becomes ṅ`)
  if (last === 'ṭ' && NASAL.has(next)) return make('ṇ', next, `ṭ before ${next} becomes ṇ`)
  // A final n doubles here in general, but the parts of padam + an + uttamam look the same, so only this word is listed.
  if (first.endsWith('śrīman') && isVowel(next)) return make('nn', next, `n after a short vowel doubles before ${next}`)
  const soft = VOICED[last]
  if (soft) return isSoft(next) ? make(soft, next, `${last} before ${next} becomes ${soft}`) : same
  const plain = PLAIN[last]
  if (plain && isConsonant(next)) return make(plain, next, `${last} before ${next} becomes ${plain}`)
  if (last === 'n' && next === 'j') return make('ñ', next, 'n before j becomes ñ')
  if (last === 'n' && (next === 'c' || next === 'ch')) return make('ṃś', next, `n before ${next} becomes ṃś`)
  // Not in compounds such as an + ādi, where the first part is no word of its own.
  if (last === 'n' && word !== 'an' && 'aiu'.includes(before!) && isVowel(next)) return make('nn', next, `n doubles between a short vowel and ${next}`)
  if (last === 'n' && (next === 't' || next === 'th')) return make('ṃs', next, `n before ${next} becomes ṃs`)
  if (last === 'n' && (next === 'j' || next === 'jh')) return make('ñ', next, `n before ${next} becomes ñ`)
  if (last === 'n' && next === 'l') return make('ṃl', next, 'n before l becomes a nasal l, written ṃl')
  return same
}

// Changes that belong to one compound and not to every meeting of the same sounds.
const SPECIAL: Record<string, Join> = {
  'parame sthī': { text: 'parameṣṭhī', change: 's after e becomes ṣ, and the th after it becomes ṭh' },
  'su senaḥ': { text: 'suṣeṇaḥ', change: 's after u becomes ṣ, and the n after it becomes ṇ' },
  'dviṣaṭ netraḥ': { text: 'dviṣaṇṇetraḥ', change: 'ṭ before n becomes ṇ, and turns the n after it into ṇ too' },
  'para ayanam': { text: 'parāyaṇam', change: 'a + a becomes ā, and the r turns n into ṇ' },
  'mahā oṣṭhaḥ': { text: 'mahoṣṭhaḥ', change: 'ā + o becomes o before oṣṭha, lip, which is allowed' },
  'lambita oṣṭhaḥ': { text: 'lambitoṣṭhaḥ', change: 'a + o becomes o before oṣṭha, lip, which is allowed' },
  'tāmra oṣṭhaḥ': { text: 'tāmroṣṭhaḥ', change: 'a + o becomes o before oṣṭha, lip, which is allowed' },
  'uttara oṣṭhe': { text: 'uttaroṣṭhe', change: 'a + o becomes o before oṣṭha, lip, which is allowed' },
  'jvalita oṣṭham': { text: 'jvalitoṣṭham', change: 'a + o becomes o before oṣṭha, lip, which is allowed' },
  'yaśas karam': { text: 'yaśaskaram', change: null },
  'namas kṛtām': { text: 'namaskṛtām', change: null },
  'namas karomi': { text: 'namaskaromi', change: null },
  'manas karam': { text: 'manaskaram', change: null },
  'vācaḥ patiḥ': { text: 'vācaspatiḥ', change: 'ḥ before p becomes s in this title' },
}

/** Joins several parts and lists every change. */
export function joinAll(parts: string[]): { text: string; changes: string[] } {
  let text = parts[0]!
  const changes: string[] = []
  for (const [i, part] of parts.slice(1).entries()) {
    const previous = parts[i]!
    const special = SPECIAL[`${previous} ${part}`]
    const joined = special ? { ...special, text: text.slice(0, -previous.length) + special.text } : join(text, part, previous)
    text = joined.text
    if (joined.change) changes.push(joined.change)
  }
  return { text, changes }
}

/**
 * Removes spaces and hyphens, and treats ṃ and a nasal of the same class as one spelling. So is a final m that is printed
 * ṃ because the next line starts with a consonant, and an avagraha that only marks a merged ā, as in vā’pi.
 */
export const comparable = (text: string): string =>
  text.replace(/[\s-]/g, '').replace(/ā’+/g, 'ā').replace(/m$/, 'ṃ').replace(/ṅ(?=[kg])|ñ(?=[cj])|ṇ(?=[ṭḍ])|n(?=[td])|m(?=[pb])/g, 'ṃ')
