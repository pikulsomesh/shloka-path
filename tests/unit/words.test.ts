import { expect, test } from 'vitest'
import { texts } from '../../app/lib/text'
import { wordClips, type WordClip } from '../../app/reader/words'
import { longWords } from '../../tools/words/list'

const lists = import.meta.glob<WordClip[]>('../../content/audio/words.json', { eager: true, import: 'words' })
const made = Object.values(lists).flat()

test('every long word of the name verses is listed once', () => {
  const jobs = longWords()
  expect(new Set(jobs.map((job) => job.id)).size).toBe(jobs.length)
  expect(new Set(jobs.map((job) => job.text)).size).toBe(jobs.length)
  expect(jobs.map((job) => job.text)).toContain('rathāṅgapāṇirakṣobhyaḥ')
})

test('a tapped word finds its recording, unless that failed its check', () => {
  const line = texts.flatMap((text) => text.verses).find((verse) => verse.id === 'vsn-names-107')!.lines[1]!
  const clip = (result: WordClip['screen']['result']): WordClip => ({ id: 'w', text: 'rathāṅgapāṇirakṣobhyaḥ', src: 'audio/w.mp3', sha256: 'a'.repeat(64), screen: { result } })
  const [ratha, , sarva] = line.words
  expect(wordClips(line, [ratha!], [clip('pass')])).toHaveLength(1)
  expect(wordClips(line, [ratha!], [clip('mismatch')])).toHaveLength(0)
  expect(wordClips(line, [sarva!], [clip('pass')])).toHaveLength(0)
})

test('each published recording is of a long word in the current text', () => {
  const jobs = new Map(longWords().map((job) => [job.id, job.text]))
  for (const { id, text, src, sha256 } of made) {
    expect(jobs.get(id), id).toBe(text)
    expect(src).toBe(`audio/${id}.mp3`)
    expect(sha256).toMatch(/^[0-9a-f]{64}$/)
  }
})
