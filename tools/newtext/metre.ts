// Checks the metre of a newly added text, to point at probable typos.

export type Issue = { line: number, message: string }
export type Metre = {
  id: string
  name: string
  // Syllables expected in one printed line. For āryā, which counts mātrās, those of the first line.
  perLine: number
  issues: Issue[]
  confidence: 'high' | 'medium' | 'low'
}

type Syllable = { text: string, heavy: boolean, startsWord: boolean }
type Line = { index: number, syllables: Syllable[] }
type Fit = Metre & { cost: number, checks: number }

const LONG = /^(ai|au|[āīūṝḹeo])$/
// Vowel, aspirate, or any other letter with its marks. ḷ before a vowel is the Vedic consonant.
const SOUND = /ai|au|[aāiīuūṛṝḹeo]|ḷ(?!h?[aāiīuūeo])|[kgcjṭḍtdpbḷ]h|\p{L}\p{M}*/gu
const VOWEL = /^(ai|au|[aāiīuūṛṝḷḹeo])$/

function parse(line: string): Syllable[] {
  const out: (Syllable & { after: number })[] = []
  let onset = ''
  for (const word of line.normalize('NFC').toLowerCase().split(/[^\p{L}\p{M}]+/u)) {
    let first = true
    const sounds = word.match(SOUND) ?? []
    sounds.forEach((sound, i) => {
      const last = out.at(-1)
      const next = sounds[i + 1]
      // A bare ḷ matches the vowel rule too, so look at what follows it.
      if (VOWEL.test(sound) && !(sound === 'ḷ' && next && VOWEL.test(next))) {
        out.push({ text: onset + sound, heavy: LONG.test(sound), startsWord: first, after: 0 })
        onset = ''
        first = false
      } else if (last && !onset && /^[ṃṁḥ]$/.test(sound)) {
        last.text += sound
        last.heavy = true
      } else if (last && !onset && sound === 'm̐') {
        // Candrabindu only nasalises the vowel: it is no consonant and adds no weight.
        last.text += sound
      } else {
        onset += sound
        if (last) last.after++
      }
    })
    // Word-final consonants close the syllable before them.
    const last = out.at(-1)
    if (last) {
      last.text += onset
      onset = ''
    }
  }
  return out.map(({ text, heavy, startsWord, after }, i) => (
    { text, heavy: heavy || after > 1 || (after > 0 && i === out.length - 1), startsWord }
  ))
}

export function syllables(line: string): string[] {
  return parse(line).map((s) => s.text)
}

export function weights(line: string): string {
  return weigh(parse(line))
}

function weigh(line: Syllable[]): string {
  return line.map((s) => (s.heavy ? 'G' : 'L')).join('')
}

const GANA: Record<string, string> = {
  y: 'LGG', m: 'GGG', t: 'GGL', r: 'GLG', j: 'LGL', bh: 'GLL', n: 'LLL', s: 'LLG', l: 'L', g: 'G',
}

// The last syllable of a pāda may be either weight, shown as x.
function pattern(ganas: string): string {
  return ganas.split(' ').map((g) => GANA[g]).join('').slice(0, -1) + 'x'
}

type Variant = { id: string, name: string, pattern: string }
type Family = { mixed?: { id: string, name: string }, variants: Variant[] }

function variant(id: string, name: string, ganas: string): Variant {
  return { id, name, pattern: pattern(ganas) }
}

// Variants within one family may be mixed pāda by pāda.
const FAMILIES: Family[] = [
  {
    mixed: { id: 'trishtubh', name: 'triṣṭubh (upajāti)' },
    variants: [
      variant('trishtubh', 'triṣṭubh (indravajrā)', 't t j g g'),
      variant('trishtubh', 'triṣṭubh (upendravajrā)', 'j t j g g'),
    ],
  },
  {
    mixed: { id: 'vamshastha', name: 'upajāti of vaṃśastha and indravaṃśā' },
    variants: [
      variant('vamshastha', 'vaṃśastha', 'j t j r'),
      variant('indravamsha', 'indravaṃśā', 't t j r'),
    ],
  },
  ...[
    variant('shalini', 'śālinī', 'm t t g g'),
    variant('rathoddhata', 'rathoddhatā', 'r n r l g'),
    variant('svagata', 'svāgatā', 'r n bh g g'),
    variant('dodhaka', 'dodhaka', 'bh bh bh g g'),
    variant('shuddhakamada', 'śuddhakāmadā', 'n r r l g'),
    variant('bhujangaprayata', 'bhujaṅgaprayāta', 'y y y y'),
    variant('totaka', 'toṭaka', 's s s s'),
    variant('drutavilambita', 'drutavilambita', 'n bh bh r'),
    variant('sragvini', 'sragviṇī', 'r r r r'),
    variant('praharshini', 'praharṣiṇī', 'm n j r g'),
    variant('manjubhashini', 'mañjubhāṣiṇī', 's j s j g'),
    variant('vasantatilaka', 'vasantatilakā', 't bh j j g g'),
    variant('rucira', 'rucirā', 'j bh s j g'),
    variant('malini', 'mālinī', 'n n m y y'),
    variant('tunaka', 'tūṇaka', 'r j r j r'),
    variant('panchachamara', 'pañcacāmara', 'j r j r j g'),
    variant('shikharini', 'śikhariṇī', 'y m n s bh l g'),
    variant('mandakranta', 'mandākrāntā', 'm bh n t t g g'),
    variant('prithvi', 'pṛthvī', 'j s j s y l g'),
    variant('harini', 'hariṇī', 'n s m r s l g'),
    variant('charchari', 'carcarī', 'r s j j bh r'),
    variant('shardulavikridita', 'śārdūlavikrīḍita', 'm s j s t t g'),
    variant('sragdhara', 'sragdharā', 'm r bh n y y y'),
    variant('ayigiri', 'ayi giri (the beat of the Mahiṣāsura Mardinī)', 'n l bh bh bh bh bh bh g'),
  ].map((v) => ({ variants: [v] })),
]

const ORDINAL = ['first', 'second', 'third', 'fourth']

function place(line: Line, pada: number, padas: number): string {
  return `line ${line.index + 1}${padas > 1 ? `, ${ORDINAL[pada]} pāda` : ''}`
}

function wrongCount(line: Line, expected: number): string {
  const n = line.syllables.length
  return `line ${line.index + 1} has ${n} syllables where ${expected} are expected`
}

function shouldBe(syllable: Syllable, number: number): string {
  return `syllable ${number} (${syllable.text}) should normally be ${syllable.heavy ? 'light' : 'heavy'}`
}

function differs(weight: string, wanted: string): boolean {
  return wanted !== 'x' && weight !== wanted
}

function editDistance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      const swap = row[j - 1] + (differs(a[i - 1], b[j - 1]) ? 1 : 0)
      next.push(Math.min(swap, row[j] + 1, next[j - 1] + 1))
    }
    row = next
  }
  return row[b.length]
}

// Every way of filling count places from the choices.
function sequences<T>(choices: T[], count: number): T[][] {
  if (count === 0) return [[]]
  return sequences(choices, count - 1).flatMap((rest) => choices.map((c) => [...rest, c]))
}

function fitFamily(lines: Line[], family: Family, padas: number): Fit {
  const size = family.variants[0].pattern.length
  const options = sequences(family.variants, padas)
  const issues: Issue[] = []
  const used = new Set<Variant>()
  let cost = 0
  for (const line of lines) {
    const got = weigh(line.syllables)
    const extra = got.length - size * padas
    if (Math.abs(extra) > 2) {
      cost += (size * padas) / 2
      issues.push({ line: line.index, message: `${wrongCount(line, size * padas)}: check it` })
      continue
    }
    // A line of the wrong length pays twice: sliding it along the pattern makes chance matches easy.
    const ranked = options.map((option) => {
      const want = option.map((v) => v.pattern).join('')
      const off = [...got].flatMap((w, i) => (differs(w, want[i] ?? 'x') ? [i] : []))
      return { option, off, cost: extra ? editDistance(got, want) + Math.abs(extra) : off.length }
    })
    const best = ranked.reduce((a, b) => (b.cost < a.cost ? b : a))
    best.option.forEach((v) => used.add(v))
    cost += best.cost
    if (extra) {
      const at = best.off[0]
      const where = at === undefined ? '' : `; the pattern first breaks at syllable ${at + 1} (${line.syllables[at].text})`
      const message = `${wrongCount(line, size * padas)}${where}: check for ${extra > 0 ? 'an extra' : 'a missing'} vowel at or before it`
      issues.push({ line: line.index, message: at === undefined ? message.replace(' at or before it', '') : message })
      continue
    }
    for (const i of best.off) {
      const pada = Math.floor(i / size)
      issues.push({
        line: line.index,
        message: `${place(line, pada, padas)}, ${shouldBe(line.syllables[i], (i % size) + 1)}: check it`,
      })
    }
  }
  const { id, name } = (used.size > 1 && family.mixed) || [...used][0] || family.variants[0]
  return { id, name, perLine: size * padas, issues, confidence: 'low', cost, checks: (size - 1) * padas * lines.length }
}

// The forms allowed in an odd pāda: syllables 5-7, and what syllables 2-4 should then be.
const ODD_PADA: [RegExp, string][] = [
  [/^.{4}LGG/, 'pathyā'],
  [/^...GLLL/, 'na-vipulā'],
  [/^...GGLL/, 'bha-vipulā'],
  [/^.GLGGGG/, 'ma-vipulā'],
  [/^...GGLG/, 'ra-vipulā'],
]

function shlokaPada(pada: Syllable[], odd: boolean): string[] {
  const got = weigh(pada)
  const found: string[] = []
  if (pada.length === 8 && got.slice(1, 3) === 'LL') {
    found.push(`syllables 2 and 3 (${pada[1].text}, ${pada[2].text}) should not normally both be light`)
  }
  // With a syllable too many or too few, only the cadence of an even pāda can still be checked.
  if (odd && pada.length !== 8) return found
  const start = pada.length - 4
  const want = odd ? 'LGG' : 'LGL'
  const off = [0, 1, 2].filter((i) => got[start + i] !== want[i]).map((i) => shouldBe(pada[start + i], start + i + 1))
  if (!odd) found.push(...off)
  else if (!ODD_PADA.some(([form]) => form.test(got))) {
    found.push(`${off.join(', ')} (this is neither pathyā nor a usual vipulā)`)
  }
  return found
}

function fitShloka(lines: Line[], padas: number): Fit {
  const issues: Issue[] = []
  let cost = 0
  lines.forEach((line, at) => {
    const n = line.syllables.length
    const extra = n - 8 * padas
    if (Math.abs(extra) > Math.min(2, padas)) {
      cost += 2 * padas
      issues.push({ line: line.index, message: `${wrongCount(line, 8 * padas)}: check it` })
      return
    }
    // Only a line of the wrong length can have a pāda of the wrong length.
    const splits = sequences(extra ? [8, 7, 9] : [8], padas).filter((s) => s.reduce((a, b) => a + b, 0) === n)
    const ranked = splits.map((sizes) => {
      const messages: string[] = []
      const uneven = sizes.flatMap((s, p) => (s === 8 ? [] : [`${ORDINAL[p]} pāda seems to have ${s}${s > 8 ? ' (hypermetric)' : ''}`]))
      if (extra) {
        const which = padas > 1 ? `; its ${uneven.join(', its ')}` : ''
        messages.push(`${wrongCount(line, 8 * padas)}${which}: check it, though old texts do have such lines`)
      }
      let score = sizes.reduce((sum, s) => sum + Math.abs(s - 8), 0)
      let from = 0
      sizes.forEach((size, p) => {
        const odd = (at * padas + p) % 2 === 0
        const found = shlokaPada(line.syllables.slice(from, from + size), odd)
        messages.push(...found.map((f) => `${place(line, p, padas)}, ${f}: check it`))
        // Pādas more often break between words, which settles where an extra syllable sits.
        score += found.length + (line.syllables[from].startsWord ? 0 : 0.1)
        from += size
      })
      return { messages, score }
    })
    const best = ranked.reduce((a, b) => (b.score < a.score ? b : a))
    cost += extra ? best.score : best.messages.length
    issues.push(...best.messages.map((message) => ({ line: line.index, message })))
  })
  return {
    id: 'anushtubh', name: 'anuṣṭubh (śloka)', perLine: 8 * padas, issues, confidence: 'low', cost, checks: 4 * padas * lines.length,
  }
}

const ARYA: Record<string, [string, string]> = {
  '30/27': ['arya', 'āryā'],
  '30/30': ['giti', 'gīti (āryā class)'],
  '27/27': ['upagiti', 'upagīti (āryā class)'],
  '27/30': ['udgiti', 'udgīti (āryā class)'],
}

// Mātrās of a half verse, 30 or 27 if it divides into the proper feet, else null.
function aryaHalf(half: Syllable[]): number | null {
  const got = weigh(half).slice(0, -1) + 'G'
  for (const [total, feet] of [[30, [4, 4, 4, 4, 4, 4, 4, 2]], [27, [4, 4, 4, 4, 4, 1, 4, 2]]] as const) {
    let rest = got
    const ok = feet.every((mora, i) => {
      let foot = ''
      while (rest && count(foot) < mora) {
        foot += rest[0]
        rest = rest.slice(1)
      }
      // The odd feet may not be light-heavy-light; a full sixth foot must be that or all light.
      return count(foot) === mora && !(i % 2 === 0 && foot === 'LGL') && !(i === 5 && mora === 4 && !/^(LGL|LLLL)$/.test(foot))
    })
    if (ok && !rest) return total
  }
  return null
}

function count(got: string): number {
  return got.length + (got.match(/G/g)?.length ?? 0)
}

function fitArya(lines: string[]): Fit | null {
  // Printed as four pādas, the halves still scan as continuous lines.
  const halves = lines.length === 4 ? [`${lines[0]} ${lines[1]}`, `${lines[2]} ${lines[3]}`] : lines
  if (halves.length !== 2) return null
  const parsed = halves.map(parse)
  const perLine = parse(lines[0]).length
  const fitted = ARYA[parsed.map(aryaHalf).join('/')]
  if (fitted) return { id: fitted[0], name: fitted[1], perLine, issues: [], confidence: 'high', cost: 0, checks: 1 }
  // Otherwise only plain āryā, with one half right and the other a mātrā or so out.
  const issues = parsed.flatMap((half, i) => {
    const want = [30, 27][i]
    if (aryaHalf(half) === want) return []
    const got = count(weigh(half).slice(0, -1) + 'G')
    const where = lines.length === 4 ? `lines ${2 * i + 1}-${2 * i + 2}` : `line ${i + 1}`
    const fault = got === want ? `has ${got} mātrās, but they do not fall into the usual feet` : `has ${got} mātrās where ${want} are expected`
    return Math.abs(got - want) > 2 ? [null] : [{ line: lines.length === 4 ? 2 * i : i, message: `${where} ${fault}: check the vowel lengths` }]
  })
  if (issues.length !== 1 || !issues[0]) return null
  return { id: 'arya', name: 'āryā', perLine, issues: [issues[0]], confidence: 'medium', cost: 1, checks: 1 }
}

/**
 * Mātrāsamaka: two half verses, each with two quarters of 16 mātrās. The last syllable of a quarter may be
 * light and still counts as heavy. Only an exact fit counts, because the metre fixes nothing else to check.
 */
function fitMatrasamaka(lines: Line[]): Metre | null {
  if (lines.length !== 2) return null
  for (const { syllables } of lines) {
    const ends = [0]
    let time = 0
    syllables.forEach((s, i) => {
      if (time + 2 === 16 * ends.length && (s.heavy || (syllables[i + 1]?.startsWord ?? true))) {
        ends.push(i + 1)
        time += 2
      } else time += s.heavy ? 2 : 1
    })
    if (ends.length !== 3 || ends[2] !== syllables.length) return null
  }
  return { id: 'matrasamaka', name: 'mātrāsamaka (16 mātrās a quarter)', perLine: lines[0]!.syllables.length, issues: [], confidence: 'medium' }
}

/** Metres whose half verse has a shorter quarter and then a longer one. Only an exact fit counts. */
const UNEVEN = [
  { id: 'pushpitagra', name: 'puṣpitāgrā', quarters: ['n n r y', 'n j j r g'] },
  { id: 'malabharini', name: 'mālabhāriṇī', quarters: ['s s j g g', 's bh r y'] },
  { id: 'viyogini', name: 'viyoginī', quarters: ['s s j g', 's bh r l g'] },
  { id: 'aparavaktra', name: 'aparavaktra', quarters: ['n n r l g', 'n j j r'] },
]

function fitUneven(lines: Line[]): Metre | null {
  for (const { id, name, quarters } of UNEVEN) {
    const half = quarters.map((ganas) => pattern(ganas)).join('')
    const fits = lines.every(({ syllables }) => syllables.length === half.length && ![...weigh(syllables)].some((weight, i) => differs(weight, half[i]!)))
    if (fits) return { id, name, perLine: half.length, issues: [], confidence: 'high' }
  }
  return null
}

/** Halves a line that holds twice as many syllables as the shortest one, because some verses print two quarters together where a word runs on. */
function evenLines(lines: Line[]): Line[] {
  const quarter = Math.min(...lines.map(({ syllables }) => syllables.length))
  return lines.flatMap(({ index, syllables }) =>
    syllables.length === 2 * quarter ? [{ index, syllables: syllables.slice(0, quarter) }, { index, syllables: syllables.slice(quarter) }] : [{ index, syllables }])
}

/** Finds the metre of one verse from its printed lines (half verses, or one pāda each). */
export function identifyMetre(padasOrLines: string[]): Metre | null {
  const printed = padasOrLines.map((text, index) => ({ index, syllables: parse(text) })).filter((l) => l.syllables.length)
  const lines = evenLines(printed)
  if (!lines.length) return null
  const exact = fitUneven(lines)
  if (exact) return exact
  const arya = printed.length === padasOrLines.length ? fitArya(padasOrLines) : null
  const fits = [1, 2, 4].flatMap((padas) => [fitShloka(lines, padas), ...FAMILIES.map((f) => fitFamily(lines, f, padas))])
  // Real verses rarely break a quarter of the rules; beyond that the match is chance.
  const usable = fits.filter((f) => f.cost / f.checks <= 0.25)
  let best = usable.length ? usable.reduce((a, b) => (b.cost < a.cost ? b : a)) : null
  // Āryā has no fixed syllable count, so it only counts when nothing else fits cleanly.
  if (arya && (!best || (best.cost > 0 && arya.cost === 0))) best = arya
  // Mātrāsamaka allows so much that a regular metre comes first, but not one that needs exceptions.
  const timed = (!best || best.cost > 0) && printed.length === padasOrLines.length ? fitMatrasamaka(printed) : null
  if (timed || !best) return timed
  const { id, name, perLine, issues, cost, checks } = best
  const share = cost / checks
  const confidence = best === arya ? arya.confidence : share <= 0.07 ? 'high' : share <= 0.15 ? 'medium' : 'low'
  return { id, name, perLine, issues, confidence }
}
