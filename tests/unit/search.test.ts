import { describe, expect, test } from 'vitest'
import { buildIndex, search, type SearchableVerse } from '../../app/reader/search'

const verses: SearchableVerse[] = [
  {
    id: 'one', number: 1, place: 'Name verse',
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
    id: 'six', number: 6, place: 'Name verse',
    lines: [{ printed: 'aprameyo hṛṣīkeśaḥ padmanābho’maraprabhuḥ', words: [{ name: 47, form: 'hṛṣīkeśaḥ' }] }],
  },
  {
    id: 'last', number: 107, place: 'Name verse',
    lines: [
      { printed: 'śaṅkhabhṛnnandakī cakrī śārṅgadhanvā gadādharaḥ', words: [{ name: 993, form: 'śaṅkhabhṛt' }, { name: 995, form: 'cakrī' }] },
      { printed: 'rathāṅgapāṇirakṣobhyaḥ sarvapraharaṇāyudhaḥ', words: [{ name: 999, form: 'akṣobhyaḥ' }] },
    ],
  },
  { id: 'extra', place: 'Closing verse', lines: [{ printed: 'saṅkaṭaṃ duḥkham', words: [{ form: 'saṅkaṭam' }] }] },
]
const index = buildIndex(verses)
const first = (query: string) => search(index, query).hits[0]

describe('jumping by number', () => {
  test('a bare number offers the verse, then the name', () => {
    expect(search(index, '1').hits).toMatchObject([{ kind: 'verse', verse: 'one' }, { kind: 'name', name: 1 }])
    expect(search(index, '१').hits).toHaveLength(2)
  })
  test.each([['name 999', { name: 999 }], ['#999', { name: 999 }], ['verse 107', { verse: 'last' }], ['Shloka 6', { verse: 'six' }]])('%s', (query, hit) => {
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
    ['shankha', 993], ['universe', 1], ['pervades every', 2],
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
