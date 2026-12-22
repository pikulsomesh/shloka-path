import { describe, expect, test } from 'vitest'
import { buildIndex, search, type SearchableVerse } from '../../app/reader/search'
import { scripts, toScript, type Script } from '../../app/lib/scripts'
import { names } from '../../app/lib/text'

const verses: SearchableVerse[] = [
  {
    id: 'one', number: 1, text: 'vsn', title: 'Verse',
    lines: [{
      printed: 'viśvaṃ viṣṇurvaṣaṭkāro bhūtabhavyabhavatprabhuḥ',
      words: [
        { name: 1, form: 'viśvam', meaning: 'The universe' },
        { name: 2, form: 'viṣṇuḥ', meaning: 'He who pervades everything' },
        { name: 3, form: 'vaṣaṭkāraḥ' },
      ],
    }],
  },
  {
    id: 'six', number: 6, text: 'vsn', title: 'Verse',
    lines: [{ printed: 'aprameyo hṛṣīkeśaḥ padmanābho’maraprabhuḥ', words: [{ name: 47, form: 'hṛṣīkeśaḥ' }] }],
  },
  {
    id: 'last', number: 107, text: 'vsn', title: 'Verse',
    lines: [
      { printed: 'śaṅkhabhṛnnandakī cakrī śārṅgadhanvā gadādharaḥ', words: [{ name: 993, form: 'śaṅkhabhṛt' }, { name: 995, form: 'cakrī' }] },
      { printed: 'rathāṅgapāṇirakṣobhyaḥ sarvapraharaṇāyudhaḥ', words: [{ name: 999, form: 'akṣobhyaḥ' }] },
    ],
  },
  {
    id: 'mixed', number: 63, text: 'vsn', title: 'Verse',
    lines: [{
      printed: 'keśavo jñānaṃ siṃho’cyutaḥ paramātmā saṅkarṣaṇo’cyuta īśvaraḥ',
      words: [
        { name: 23, form: 'keśavaḥ' }, { name: 454, form: 'jñānamuttamam' }, { name: 200, form: 'siṃhaḥ' }, { name: 100, form: 'acyutaḥ' },
        { name: 11, form: 'paramātmā' }, { name: 552, form: 'saṅkarṣaṇo’cyutaḥ' }, { name: 74, form: 'īśvaraḥ' },
        { name: 40, form: 'ādityaḥ', meaning: 'The Sun' }, { name: 791, form: 'sundaraḥ', meaning: 'Handsome' }, { name: 942, form: 'lakṣmīḥ' },
      ],
    }],
  },
  { id: 'prayer', number: 1, text: 'vsn', title: 'Opening prayers, verse 1', lines: [{ printed: 'śuklāmbaradharaṃ devam', words: [{ form: 'devam' }] }] },
  { id: 'extra', text: 'vsn', title: 'Closing verse', lines: [{ printed: 'saṅkaṭaṃ duḥkham', words: [{ form: 'saṅkaṭam' }] }] },
]
const index = buildIndex(verses)
const first = (query: string) => search(index, query).hits[0]

describe('jumping by number', () => {
  test('a bare number offers the verse, then the name', () => {
    expect(search(index, '1').hits).toMatchObject([
      { kind: 'verse', verse: 'one' },
      { kind: 'verse', verse: 'prayer' },
      { kind: 'name', name: 1 },
    ])
    expect(search(index, '१').hits).toHaveLength(3)
  })
  test.each([['name 999', { name: 999 }], ['#999', { name: 999 }], ['verse 107', { verse: 'last' }], ['Shloka 6', { verse: 'six' }], ['verse no. 6', { verse: 'six' }],
    ['श्लोक ६', { verse: 'six' }], ['नाम ९९९', { name: 999 }], ['107.', { verse: 'last' }]])('%s', (query, hit) => {
    expect(search(index, query)).toMatchObject({ total: 1, hits: [hit] })
  })
  test('a number that does not exist finds nothing', () => {
    expect(search(index, '5000').total).toBe(0)
  })
})

describe('finding words', () => {
  test.each([
    ['vishnu', 2], ['Viṣṇuḥ', 2], ['विष्णु', 2], ['vishnoo', 2],
    ['hrishikesh', 47], ['hrushikesha', 47],
    ['chakri', 995], ['akshobhya', 999], ['akṣobhyaḥ', 999],
    ['shankha', 993], ['universe', 1], ['sun', 40], ['the sun', 40],
    // Other languages: Bengali and Odia, Hindi, Telugu, Tamil, and accents left out.
    ['bishnu', 2], ['keshab', 23], ['gyan', 454], ['parmatma', 11], ['lakhmi', 942], ['singh', 200],
    ['keshavaha', 23], ['vishnuhu', 2], ['kesavan', 23], ['hrsikesa', 47], ['achuta', 100], ['easwara', 74], ['sankarshana', 552], ['संकर्षण', 552],
    ['pervades every', 2],
  ])('%s', (query, name) => {
    expect(first(query)).toMatchObject({ kind: 'name', name })
  })

  test('words that the line joins together are still found', () => {
    expect(first('vishvam vishnuh')).toMatchObject({ kind: 'verse', verse: 'one' })
  })

  test('words without a name number are found through their verse', () => {
    expect(first('sankatam')).toMatchObject({ kind: 'verse', verse: 'extra' })
    expect(first('duhkha')).toMatchObject({ kind: 'verse', verse: 'extra' })
  })

  test('nothing useful typed gives nothing', () => {
    for (const query of ['', ' ', 'a', '((', '.*', 'zzzz']) expect(search(index, query)).toEqual({ hits: [], total: 0 })
  })

  test('the total counts what is not shown', () => {
    const found = search(index, 'ra', 1)
    expect(found.hits).toHaveLength(1)
    expect(found.total).toBeGreaterThan(1)
  })
})

test('every one of the thousand names is found in Devanagari, with accents, without them, and with b for v', () => {
  const all = names.map(({ n, verse, roman, devanagari }) => ({ n, verse, form: roman, devanagari }))
  const whole = buildIndex(all.map(({ n, verse, form }) => ({ id: `v${verse}-${n}`, text: 'vsn', title: 'Verse', lines: [{ printed: form, words: [{ name: n, form }] }] })))
  const bare = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '')
  for (const { n, form, devanagari } of all) {
    for (const query of [devanagari, form, bare(form), bare(form).replace(/v/gi, 'b')]) {
      const found = search(whole, query, Infinity).hits.some((hit) => hit.kind === 'name' && hit.name === n)
      expect(found, `${query} should find name ${n}`).toBe(true)
    }
  }
})

describe('other Indian scripts', () => {
  test.each([
    ['విష్ణు', 2], ['ವಿಷ್ಣು', 2], ['বিষ্ণু', 2], ['ବିଷ୍ଣୁ', 2], ['വിഷ്ണു', 2], ['વિષ્ણુ', 2], ['விஷ்ணு', 2],
    // Everyday Tamil spelling, without raised numbers.
    ['கேசவன்', 23], ['சக்ரீ', 995],
  ])('%s', (query, name) => {
    expect(first(query)).toMatchObject({ kind: 'name', name })
  })

  test('numbers in their own digits', () => {
    for (const query of ['౬', '೬', '௬', '୬', '৬']) expect(first(query)).toMatchObject({ verse: 'six' })
  })

  test('every one of the thousand names is found in every script', () => {
    // In groups of 100, because this makes nine thousand searches.
    const groups = Array.from({ length: 10 }, (_, i) =>
      buildIndex(names.slice(i * 100, i * 100 + 100).map(({ n, roman }) => ({
        id: `v${n}`, text: 'vsn', title: 'Verse', lines: [{ printed: roman, words: [{ name: n, form: roman }] }],
      }))),
    )
    const has = (query: string, n: number) =>
      search(groups[Math.floor((n - 1) / 100)]!, query, Infinity).hits.some((hit) => hit.kind === 'name' && hit.name === n)
    for (const { n, roman } of names) {
      for (const script of Object.keys(scripts) as Script[]) {
        const query = script === 'roman' ? roman : toScript(roman, script)
        expect(has(query, n), `${query} should find name ${n}`).toBe(true)
      }
      const plain = toScript(roman, 'tamil').replace(/[²³⁴ʼ]/g, '')
      expect(has(plain, n), `${plain} should find name ${n}`).toBe(true)
    }
  })
})

test('the text being read comes first, for numbers and for words', () => {
  const line = { printed: 'śrīmātā viṣṇuḥ', words: [{ name: 1, form: 'śrīmātā' }, { name: 2, form: 'viṣṇuḥ' }] }
  const both = buildIndex(['vsn', 'lsn'].map((text) => ({ id: `${text}-1`, text, title: text, number: 1, lines: [line] })))
  for (const text of ['vsn', 'lsn']) {
    for (const query of ['1', 'name 1', 'vishnu']) expect(search(both, query, 40, text).hits[0], query).toMatchObject({ text })
  }
})
