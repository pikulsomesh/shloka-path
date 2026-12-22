import { describe, expect, test, vi } from 'vitest'

vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
vi.stubGlobal('$state', <T>(value: T) => value)
const { asText, findSubject, toShare } = await import('../../../app/saved/subject')
const { nameId } = await import('../../../app/saved/format')
const { names, namesOf, texts } = await import('../../../app/lib/text')

const options = { breaks: true, meaning: true, script: 'roman' } as const
const verses = texts.flatMap((text) => text.verses)

describe('a shared verse', () => {
  test('says what is unreviewed, who wrote the meanings, the licence and the address', () => {
    const text = asText(toShare(findSubject('vsn-names-7')!, options))
    expect(text).toContain('Viṣṇu Sahasranāma, verse 7')
    expect(text).toContain('Unreviewed: word breaks and meanings not checked by a person yet.')
    expect(text).toContain('R. A. Sastry, 1927')
    expect(text).toContain('Licence: CC BY-SA 4.0')
    expect(text).toContain('https://pikulsomesh.github.io/shloka-path/#/verse/vsn-names-7')
  })

  test('as printed has no added breaks, and the label covers only what is there', () => {
    const subject = findSubject('vsn-names-7')!
    const printed = toShare(subject, { ...options, breaks: false })
    expect(printed.unreviewed).toBe('Unreviewed: meanings not checked by a person yet.')
    expect(printed.lines.flat().join('')).not.toContain('-')
    const bare = toShare(subject, { ...options, breaks: false, meaning: false })
    expect(bare.unreviewed).toBeUndefined()
    expect(bare.words).toEqual([])
    expect(toShare(subject, { ...options, meaning: false }).unreviewed).toBe('Unreviewed: word breaks not checked by a person yet.')
  })

  test('holds every line of every verse', () => {
    for (const verse of verses) {
      const text = asText(toShare(findSubject(verse.id)!, options))
      for (const line of verse.lines) expect(text, verse.id).toContain(line.easy)
    }
  })

  test('has a meaning wherever the text has one', () => {
    for (const verse of verses) {
      const known = verse.meaning || verse.lines.some(({ words }) => words.some((word) => word.name || word.meaning))
      const share = toShare(findSubject(verse.id)!, options)
      if (known) expect(share.meaning || share.words.length, verse.id).toBeTruthy()
    }
  })
})

test('every numbered name of every text can be shared, and none is mistaken for one in another text', () => {
  const ids = new Set<string>()
  const lists = texts.filter(({ id }) => namesOf(id).length > 0)
  expect(lists.length).toBeGreaterThan(1)
  for (const text of lists) {
    for (const name of namesOf(text.id)) {
      const id = nameId(text.id, name.n)
      ids.add(id)
      const subject = findSubject(id)
      expect(subject, `${text.id} ${name.roman}`).toBeDefined()
      const share = toShare(subject!, options)
      expect(share.title).toBe(`${text.title}, name ${name.n}`)
      expect(share.meaning).toBe(name.meaning)
      expect(share.unreviewed).toBeDefined()
    }
  }
  expect(ids.size).toBe(lists.flatMap(({ id }) => namesOf(id)).length)
})

test('a meaning says who wrote it', () => {
  const by = (id: string) => toShare(findSubject(id)!, options).by
  const nameWith = (source?: string) => `name/${names.find(({ meaningSource }) => meaningSource === source)!.n}`
  expect(by(nameWith())).toBe('Meaning by R. A. Sastry, 1927')
  expect(by(nameWith('editorial-from-sastry'))).toBe('Meaning by Claude (AI), from R. A. Sastry, 1927')
  expect(by(nameWith('editorial'))).toBe('Meaning by Claude (AI)')
  expect(by('pancayudha-1')).toBe('Meaning by Claude (AI)')
})

test('an address the texts no longer have is not found', () => {
  for (const id of ['vsn-names-999', 'name/0', 'name/1001', 'name/x', 'name/lsn/0', 'name/none/1', 'name/', '']) expect(findSubject(id)).toBeUndefined()
})
