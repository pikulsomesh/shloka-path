// Turns pasted Sanskrit, in any of four spellings, into the app's Roman spelling:
// lowercase IAST with plain e and o, ṃ, ṛ, ’ for avagraha, and | || for the bars.

export type Scheme = 'devanagari' | 'iast' | 'itrans' | 'hk'

type Table = Record<string, string>
type Warn = (message: string) => void

const VOWEL_LETTERS: Table = {
  अ: 'a', आ: 'ā', इ: 'i', ई: 'ī', उ: 'u', ऊ: 'ū', ऋ: 'ṛ', ॠ: 'ṝ', ऌ: 'ḷ', ॡ: 'ḹ',
  ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au',
}
const VOWEL_SIGNS: Table = {
  'ा': 'ā', 'ि': 'i', 'ी': 'ī', 'ु': 'u', 'ू': 'ū', 'ृ': 'ṛ', 'ॄ': 'ṝ', 'ॢ': 'ḷ', 'ॣ': 'ḹ',
  'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au',
}
const CONSONANTS: Table = {
  क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'ṅ', च: 'c', छ: 'ch', ज: 'j', झ: 'jh', ञ: 'ñ',
  ट: 'ṭ', ठ: 'ṭh', ड: 'ḍ', ढ: 'ḍh', ण: 'ṇ', त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n',
  प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', व: 'v',
  श: 'ś', ष: 'ṣ', स: 's', ह: 'h', ळ: 'ḻ',
}
const MARKS: Table = { 'ं': 'ṃ', 'ः': 'ḥ', 'ँ': 'm\u0310', ऽ: '’', ॐ: 'oṃ', '॰': '.' }
// Hindi, Marathi and southern vowels, read as the nearest Sanskrit one, always with a warning.
const FOREIGN_LETTERS: Table = { ऍ: 'e', ऎ: 'e', ऑ: 'o', ऒ: 'o', ॲ: 'a' }
const FOREIGN_SIGNS: Table = { 'ॅ': 'e', 'ॆ': 'e', 'ॉ': 'o', 'ॊ': 'o' }

const VIRAMA = '\u094d'
const NUKTA = '\u093c'
const VOWELS = 'aāiīuūṛṝḷḹeo'

const itself = (letters: string): Table => Object.fromEntries(letters.split(' ').map((x) => [x, x]))

// What ITRANS and Harvard-Kyoto spell the same way. '_' keeps two letters apart.
const ASCII_SHARED: Table = {
  ...itself('a i u e o ai au k kh g gh c j jh t th d dh n p ph b bh m y r l v s h'),
  A: 'ā', I: 'ī', U: 'ū', M: 'ṃ', H: 'ḥ', T: 'ṭ', Th: 'ṭh', D: 'ḍ', Dh: 'ḍh', N: 'ṇ',
  L: 'ḷ', OM: 'oṃ', _: '',
}
const HK: Table = {
  ...ASCII_SHARED,
  ch: 'ch', R: 'ṛ', RR: 'ṝ', lR: 'ḷ', lRR: 'ḹ', G: 'ṅ', J: 'ñ', z: 'ś', S: 'ṣ',
}
const ITRANS: Table = {
  ...ASCII_SHARED,
  aa: 'ā', ii: 'ī', ee: 'ī', uu: 'ū', oo: 'ū', AUM: 'oṃ',
  RRi: 'ṛ', 'R^i': 'ṛ', RRI: 'ṝ', 'R^I': 'ṝ', LLi: 'ḷ', 'L^i': 'ḷ', LLI: 'ḹ', 'L^I': 'ḹ',
  '.n': 'ṃ', '.m': 'ṃ', '.N': 'm\u0310', '.a': '’', '.h': '',
  '~N': 'ṅ', 'N^': 'ṅ', '~n': 'ñ', JN: 'ñ', GY: 'jñ', dny: 'jñ',
  // 'cch' is not official ITRANS, but is often typed, and 'c' + 'ch' would lose the breath.
  ch: 'c', chh: 'ch', Ch: 'ch', cch: 'cch', sh: 'ś', Sh: 'ṣ', shh: 'ṣ', w: 'v', x: 'kṣ',
}

const ACCENTS = /[\u0951-\u0954\u1cd0-\u1ce8\u1ced\u1cf4\u1cf7-\u1cf9\ua8e0-\ua8f1]/g
const ACCENT_WARNING = 'Vedic accent marks were dropped (reported once)'

/** Guesses the spelling. The letters that differ between ITRANS and Harvard-Kyoto decide. */
export function detectScheme(text: string): Scheme {
  // The bars, digits and ॐ do not count, since Roman texts borrow them.
  if (/[\u0900-\u094f\u0951-\u0963\u0970-\u097f]/.test(text)) return 'devanagari'
  if (/[a-z][\u0300-\u036f]/i.test(text.normalize('NFD'))) return 'iast'
  const count = (pattern: RegExp) => text.match(pattern)?.length ?? 0
  const itrans = count(/aa|ii|uu|ee|oo|[sS]h|~[nN]|[NRL]\^|RR[iI]|LL[iI]|\.[nmNah]|(?<!c)ch|GY|JN|dny|[wx]/g)
  const hk = count(/z|S(?!h)|G(?!Y)|J(?!N)|c(?!h)|cch|(?<!R)RR?(?![RiI^])/g)
  if (itrans !== hk) return itrans > hk ? 'itrans' : 'hk'
  // Without any telltale both readings agree, so this only picks the likelier name.
  return /[AIU]/.test(text) ? 'hk' : 'itrans'
}

/** Never throws: whatever could not be read stays in the text and is named in a warning. */
export function toIast(text: string, scheme: Scheme): { text: string, warnings: string[] } {
  const warnings: string[] = []
  let accented = false
  const lines = text.replace(/\r\n?/g, '\n').split('\n').map((raw, i) => {
    const warn: Warn = (message) => {
      if (message === ACCENT_WARNING) {
        if (accented) return
        accented = true
      }
      const full = `line ${i + 1}: ${message}`
      if (!warnings.includes(full)) warnings.push(full)
    }
    const tidied = tidy(raw, warn)
    const line = scheme === 'devanagari' ? tidied : tidied.replaceAll('ॐ', 'oṃ')
    const read = scheme === 'devanagari' ? readDevanagari(line, warn)
      : scheme === 'iast' ? readIast(line, warn)
        : readAscii(line, scheme, warn)
    const result = read.normalize('NFC')
    check(result, warn)
    return result
  })
  return { text: lines.join('\n'), warnings }
}

// Signs that turn up in every kind of source.
function tidy(line: string, warn: Warn): string {
  const plain = line.replace(ACCENTS, '')
  if (plain !== line) warn(ACCENT_WARNING)
  return plain
    .replace(/[\u00ad\u200b-\u200f\u2060\ufeff]/g, '')
    .replace(/[\u00a0\u2000-\u200a\u202f\u3000]/g, ' ')
    .replace(/[।ǀ]/g, '|')
    .replace(/[॥ǁ‖]/g, '||')
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966))
    .replace(/['‘ʼʹ′ऽ]/g, '’')
}

// Two letters written apart that Roman would run together, as in प्रउग or षट्हस्त.
function warnIfMerged(before: string, after: string, warn: Warn): void {
  const pair = /a$/.test(before) ? /^[iu]/.exec(after)
    : /[kgcjṭḍtdpb]$/.test(before) ? /^h/.exec(after) : null
  if (pair) warn(`"${before.at(-1)}" and "${pair[0]}" are separate letters here, but "${before.at(-1)}${pair[0]}" reads as one`)
}

function readDevanagari(line: string, warn: Warn): string {
  // NFD splits every nukta letter into a plain letter and a dot.
  const chars = [...line.normalize('NFD')]
  const latin = line.match(/[a-z]+/gi)
  if (latin) warn(`Latin letters in a Devanagari text: ${latin.join(' ')}`)
  let out = ''
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i]
    if (Object.hasOwn(CONSONANTS, c)) {
      warnIfMerged(out, CONSONANTS[c], warn)
      out += CONSONANTS[c]
      if (chars[i + 1] === NUKTA) {
        warn(`${c}${NUKTA} is not a Sanskrit letter, read as ${c}`)
        i++
      }
      const next = chars[i + 1] ?? ''
      const sign = VOWEL_SIGNS[next] ?? FOREIGN_SIGNS[next]
      if (sign) {
        if (next in FOREIGN_SIGNS) warn(`the vowel sign ${c}${next} is not Sanskrit, read as "${sign}"`)
        out += sign
        i++
      } else if (next === VIRAMA) {
        i++
        // ल्ँ is a nasal l, not l followed by a nasal vowel.
        if (chars[i + 1] === 'ँ') {
          out += '\u0310'
          i++
        }
      } else out += 'a'
    } else if (VOWEL_LETTERS[c] ?? FOREIGN_LETTERS[c]) {
      const vowel = VOWEL_LETTERS[c] ?? FOREIGN_LETTERS[c]
      if (c in FOREIGN_LETTERS) warn(`${c} is not a Sanskrit letter, read as "${vowel}"`)
      warnIfMerged(out, vowel, warn)
      out += vowel
    } else if (c === 'ᳵ' || c === 'ᳶ') {
      warn('a special visarga (before k or p) was read as plain ḥ')
      out += 'ḥ'
    } else {
      if (c === ':' && /\p{L}$/u.test(out)) warn('":" right after a letter, perhaps meant as visarga')
      out += MARKS[c] ?? c
    }
  }
  return out
}

function readIast(line: string, warn: Warn): string {
  // Work on bare letters plus marks, so that every way of stacking the marks looks alike.
  return line.toLowerCase().normalize('NFD')
    .replace(/([rl])\u0325/g, '$1\u0323')
    .replace(/([aeiou]|[rl]\u0323)([\u0300\u0301\u0304\u030d\u0331]+)/g, (_, letter: string, marks: string) => {
      if (/[^\u0304]/.test(marks)) warn(ACCENT_WARNING)
      return letter + (marks.includes('\u0304') ? '\u0304' : '')
    })
    .replace(/([eo])\u0304/g, '$1')
    .replace(/m\u0307/g, 'm\u0323')
    // Two dots mark a separate vowel, as in praüga.
    .replace(/(.?)([iu])\u0308/gu, (_, before: string, vowel: string) => {
      warnIfMerged(before, vowel, warn)
      return before + vowel
    })
}

function readAscii(line: string, scheme: 'itrans' | 'hk', warn: Warn): string {
  const table = scheme === 'hk' ? HK : ITRANS
  let rest = line
  if (scheme === 'itrans') {
    rest = rest.replace(/\\["'_]/g, '')
    if (rest !== line) warn(ACCENT_WARNING)
  }
  let out = ''
  let apart = false
  let last = ''
  while (rest) {
    // Longest spelling first, so that 'chh' is not read as 'ch' + 'h'.
    const key = [3, 2, 1].map((n) => rest.slice(0, n)).find((k) => Object.hasOwn(table, k))
    const c = key ?? String.fromCodePoint(rest.codePointAt(0)!)
    rest = rest.slice(c.length)
    let piece = key === undefined ? c : table[key]
    if (/^[A-Z]$/.test(c) && key === undefined) {
      warn(`"${c}" means nothing in ${scheme === 'hk' ? 'Harvard-Kyoto' : 'ITRANS'}, read as "${c.toLowerCase()}"`)
      piece = c.toLowerCase()
    }
    // A lone dot is a bar in ITRANS, but not in a verse number such as 1.2.
    if (scheme === 'itrans' && c === '.' && !/\d/.test(last) && !/^\d/.test(rest)) piece = '|'
    if (apart) warnIfMerged(out, piece, warn)
    apart = piece === ''
    out += piece
    last = c
  }
  return out
}

function check(line: string, warn: Warn): void {
  const strange = line.replace(/m\u0310|[aāiīuūṛṝḷḹeokgṅcjñṭḍṇtdnpbmyrlvśṣshṃḥḻ’|0-9\s\-–—,.;:?!()[\]"“”/*…]/g, '')
  if (strange) {
    const names = [...new Set(strange)].map((c) =>
      `${/\p{M}/u.test(c) ? `◌${c}` : c} (U+${c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')})`)
    warn(`not Sanskrit letters or signs: ${names.join(', ')}`)
  }
  if (/[sśṣ]h/.test(line)) warn('"sh" is not a Sanskrit sound pair, perhaps ś or ṣ was meant')
  // After an avagraha the vowel is only dropped, as in te 'ṃśāḥ.
  if (new RegExp(`(^|[^${VOWELS}’])[ṃḥ]`).test(line)) warn('ṃ or ḥ does not follow a vowel')
  if (new RegExp(`ḻ|[${VOWELS}]ḷ|ḷ[${VOWELS}]`).test(line)) warn('the app cannot show the consonant ळ yet: classical texts write l instead')
}
