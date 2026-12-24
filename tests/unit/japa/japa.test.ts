import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { books, nameOfDay } from '../../../app/daily/name'
import { findItem, keyOf, suggestions } from '../../../app/japa/item'
import { names } from '../../../app/lib/text'
import { addDays } from '../../../app/progress/days'
import { emptyProgress, FormatError, parseProgress } from '../../../app/progress/format'
import { streak } from '../../../app/progress/streak'

const event = { id: 'a', at: 1, day: '2027-01-05', kind: 'japa', item: 'vsn-names-7/58', beads: 108 }

describe('what can be repeated', () => {
  test('every suggestion is in the texts', () => {
    for (const key of suggestions) expect(findItem(key)?.line, key).toBeDefined()
    expect(findItem(suggestions[0]!)?.roman).toBe('oṃ namo bhagavate vāsudevāya')
  })

  test('a name brings its meaning', () => {
    expect(findItem('vsn-names-7/58')).toMatchObject({ roman: 'kṛṣṇaḥ', name: 58, meaning: names[57]!.meaning })
  })

  test('an address that leads nowhere is refused', () => {
    for (const key of ['', 'vsn-names-7', 'vsn-names-7/59x', 'vsn-names-7/1', 'vsn-names-7/line-0', 'vsn-names-7/line-9', 'nothing/line-1', 'count']) {
      expect(findItem(key), key).toBeUndefined()
    }
  })

  test('a search result leads to the name or line it shows', () => {
    expect(keyOf({ kind: 'name', text: 'vsn', verse: 'vsn-names-7', title: '', name: 58, form: 'kṛṣṇaḥ' })).toBe('vsn-names-7/58')
    const line = findItem('vsn-names-7/line-2')!.roman
    expect(keyOf({ kind: 'verse', text: 'vsn', verse: 'vsn-names-7', title: '', line })).toBe('vsn-names-7/line-2')
  })
})

describe('the name of the day', () => {
  const from = (count: number) => Array.from({ length: count }, (_, i) => nameOfDay(addDays('2026-12-24', i)))

  test('every name can be repeated, has a meaning, and is one name', () => {
    for (const { key, roman, meaning, n } of books.flatMap((book) => book.map((name) => name()))) {
      expect(findItem(key), key).toMatchObject(n ? { name: n } : { roman })
      expect(meaning, key).toBeTruthy()
      expect(['and', 'also', 'thus', 'so'], key).not.toContain(meaning)
    }
  })

  test('a name said between oṃ and namaḥ brings the meaning of the name', () => {
    expect(findItem('hanuman-108-names-1/line-1')?.roman).toBe('oṃ āñjaneyāya namaḥ')
    expect(findItem('shiva-108-names-1/word-1')).toMatchObject({ roman: 'śivaḥ', meaning: 'the auspicious' })
  })

  test('is the same for one day, and comes from every book in turn', () => {
    expect(nameOfDay('2026-12-24')).toEqual(nameOfDay('2026-12-24'))
    const used = new Set(from(2 * books.length).map(({ text }) => text.id))
    expect(used.size).toBe(books.length)
    expect(nameOfDay('2020-01-01').roman).toBeTruthy()
  })

  test('changes its book every day, and a name does not come back before the others of its book', () => {
    const drawn = from(1500)
    drawn.slice(1).forEach(({ text }, i) => expect(text.id).not.toBe(drawn[i]!.text.id))
    const times = new Map<string, number>()
    for (const { key } of drawn) times.set(key, (times.get(key) ?? 0) + 1)
    // 1,500 days are 136 rounds, so they touch at most three passes through a list of about a hundred.
    expect(Math.max(...times.values())).toBeLessThanOrEqual(3)
  })
})

describe('a finished round', () => {
  const read = (change: object) => parseProgress({ ...emptyProgress(), events: [{ ...event, ...change }] })

  test('is kept in the progress and counts as practice', () => {
    expect(read({}).events).toEqual([event])
    expect(streak(read({}).events, '2027-01-05').practisedToday).toBe(true)
  })

  test('is refused when damaged', () => {
    for (const change of [{ item: '' }, { beads: 0 }, { beads: 1.5 }, { beads: '108' }]) expect(() => read(change)).toThrow(FormatError)
  })
})

describe('counting', () => {
  const key = suggestions[0]!
  const kept = new Map<string, string>()
  const saved = () => JSON.parse(kept.get('shloka-path-japa')!)

  async function open(record: () => Promise<unknown>) {
    vi.resetModules()
    vi.doMock('../../../app/progress/progress.svelte', () => ({ progress: { record, saved: { events: [] }, today: '2027-01-05' } }))
    return import('../../../app/japa/count.svelte')
  }

  beforeEach(() => {
    kept.clear()
    vi.stubGlobal('localStorage', { getItem: (name: string) => kept.get(name) ?? null, setItem: (name: string, value: string) => kept.set(name, value) })
  })
  afterEach(() => {
    vi.doUnmock('../../../app/progress/progress.svelte')
    vi.unstubAllGlobals()
  })

  test('108 counts save one round, and counts made meanwhile go on', async () => {
    let finish = () => {}
    const record = vi.fn(() => new Promise<void>((done) => { finish = done }))
    const { japa } = await open(record)
    const finished = Array.from({ length: 110 }, () => japa.add(key))
    expect(finished.indexOf(true)).toBe(107)
    expect(finished.filter(Boolean)).toHaveLength(1)
    expect(saved().open[key]).toBe(110) // Until the round is safely saved.
    finish()
    await vi.waitFor(() => expect(saved().open[key]).toBe(2))
    expect(record).toHaveBeenCalledExactlyOnceWith({ kind: 'japa', item: key, beads: 108 })
    japa.takeBack(key, 5)
    expect(japa.beads(key)).toBe(0)
  })

  test('a round that could not be saved is kept and tried again', async () => {
    const record = vi.fn().mockRejectedValueOnce(new Error('full')).mockResolvedValue(undefined)
    const { japa } = await open(record)
    for (let i = 0; i < 108; i++) japa.add(key)
    await vi.waitFor(() => expect(japa.failed).toBe(true))
    expect(saved().open[key]).toBe(108)
    japa.takeBack(key, 1)
    expect(saved().open[key]).toBe(108)
    japa.add(key)
    await vi.waitFor(() => expect(saved().open[key]).toBe(1))
    expect(japa.failed).toBe(false)
  })

  test('counting goes on in memory when the browser will not save', async () => {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => { throw new Error('full') } })
    const { japa } = await open(async () => {})
    for (let i = 0; i < 5; i++) japa.add(key)
    expect(japa.beads(key)).toBe(5)
  })

  test('damaged counts are left out', async () => {
    const { readJapa } = await open(async () => {})
    expect(readJapa('{"open":{"a":3,"b":-1,"c":"4","d":1.5},"vibrate":"no"}')).toEqual({ item: key, vibrate: true, open: { a: 3 } })
    for (const text of ['nonsense', 'null', '[]', '{"open":null}']) expect(readJapa(text).open).toEqual({})
  })
})
