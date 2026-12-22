import { beforeEach, describe, expect, test, vi } from 'vitest'
import { between, buildCatalog, describeRange, soundOf, halfWord, setsOfTen, type PlayerItem, type PlayerVerse } from '../../app/player/catalog'
import { Drone, SA, droneRound } from '../../app/player/drone'
import { forEnglishVoice, piecesOf, Teller, voiceFor } from '../../app/player/speak'
import { chanting } from '../../app/lib/chanting.svelte'
import { listItems, movePart, readyLists } from '../../app/player/lists'
import { Player } from '../../app/player/player.svelte'
import { loadPreferences } from '../../app/player/preferences'
import { cueAt, joinVerses, layOut, makeLongTrack, placeholderTones, playingSeconds, quietBefore, turnSeconds, turnText, wordAt, type Track } from '../../app/player/sound'
import { wavOf } from '../../app/lib/wav'

vi.mock('../../app/lib/this-device.svelte', () => ({ thisDevice: { now: { system: 'android' } } }))

const verse = (id: string, section = 'Names'): PlayerVerse => ({
  id,
  label: id,
  text: { id: 'vsn', title: 'The text' },
  sectionId: section.toLowerCase(),
  section,
  lines: [{ printed: 'viśvaṃ viṣṇur', easy: 'viśvaṃ viṣṇur' }, { printed: 'vaṣaṭkāro', easy: 'vaṣaṭ-kāro' }],
  audioReview: 'unreviewed',
})
const clip = (id: string, line: number, more = {}) => ({ id: `${id}-${line + 1}`, verse: id, line, src: `audio/${id}-${line + 1}.mp3`, ...more })

describe('catalog', () => {
  test('uses test tones only while there is no chanting at all', () => {
    const none = buildCatalog([verse('a'), verse('b')], [])
    expect(none.placeholder).toBe(true)
    expect(none.items.map((item) => item.lines.length)).toEqual([2, 2])
    const some = buildCatalog([verse('a'), verse('b')], [clip('a', 0)])
    expect(some.placeholder).toBe(false)
    expect(some.items.map((item) => item.lines.length)).toEqual([1, 0])
  })

  test('says how much of a text can be heard, and never counts test tones', () => {
    const [a, b] = [verse('a'), { ...verse('b'), text: { id: 'other', title: 'Another' } }]
    expect(soundOf(buildCatalog([a, b], []), 'vsn')).toEqual({ heard: 0, all: 2 })
    const some = buildCatalog([a, b], [clip('a', 0)])
    expect([soundOf(some, 'vsn'), soundOf(some, 'other')]).toEqual([{ heard: 1, all: 2 }, { heard: 0, all: 2 }])
    expect(soundOf(buildCatalog([a, b], [clip('a', 0), clip('a', 1)]), 'vsn')).toEqual({ heard: 2, all: 2 })
  })

  test('leaves out clips that failed their check or no longer match the text', () => {
    const lines = buildCatalog(
      [verse('a'), verse('b')],
      [
        clip('a', 0, { screen: { result: 'mismatch' } }),
        clip('a', 1, { screen: { result: 'pass' }, text: 'vaṣaṭkāro' }),
        clip('b', 0, { screen: { result: 'unscreened' } }),
        clip('b', 1, { screen: { result: 'pass' }, text: 'an older spelling' }),
      ],
    ).items.map((item) => item.lines.map(({ line }) => line))
    expect(lines).toEqual([[1], [0]])
  })

  test('uses word times only for the very clip and text they were made from', () => {
    const times = (sha256: string, words: number[]) =>
      buildCatalog([verse('a')], [clip('a', 0, { sha256: 'abcdef0123' })], { 'a-1': { sha256, words } }).items[0]!.lines[0]!.words
    expect(times('abcdef01', [0.1, 1])).toEqual([0.1, 1])
    expect(times('99999999', [0.1, 1])).toBeUndefined()
    expect(times('abcdef01', [0.1, 1, 2])).toBeUndefined()
  })

  test('makes sets of ten inside each section', () => {
    const verses = [
      ...Array.from({ length: 13 }, (_, i) => verse(`o${i + 1}`, 'Opening')),
      ...Array.from({ length: 11 }, (_, i) => verse(`n${i + 1}`)),
    ]
    expect(setsOfTen(verses).map(({ label }) => label)).toEqual([
      'Opening, o1 to o10',
      'Opening, o11 to o13',
      'Names, n1 to n10',
      'Names, n11',
    ])
  })

  test('a range works in either direction', () => {
    const { items } = buildCatalog(['a', 'b', 'c', 'd'].map((id) => verse(id)), [])
    expect(between(items, 'c', 'b').map((item) => item.verse.id)).toEqual(['b', 'c'])
    expect(between(items, 'a', 'gone')).toEqual([])
  })

  test('says which verses a range covers', () => {
    expect(describeRange(verse('n1'), verse('n1'))).toBe('Names, n1')
    expect(describeRange(verse('o9', 'Opening'), verse('n2'))).toBe('Opening, o9 to Names, n2')
  })
})

describe('track layout', () => {
  const lines = [{ line: 0, seconds: 5 }, { line: 1, seconds: 4 }]

  test('leaves time to repeat each line, or the whole shloka', () => {
    expect(layOut(lines, 'none').map((cue) => cue.kind)).toEqual(['line', 'gap', 'line', 'gap'])
    const half = layOut(lines, 'half')
    expect(half.map((cue) => cue.kind)).toEqual(['line', 'turn', 'gap', 'line', 'turn', 'gap'])
    expect(half[1]!.end - half[1]!.start).toBeCloseTo(turnSeconds(5))
    const whole = layOut(lines, 'shloka')
    expect(whole.map((cue) => cue.kind)).toEqual(['line', 'gap', 'line', 'turn', 'gap'])
    expect(whole[3]!.end - whole[3]!.start).toBeGreaterThan(9)
  })

  test('learning by ear builds up from one line to all of them', () => {
    const cues = layOut([...lines, { line: 2, seconds: 3 }], 'ear').filter((cue) => cue.kind !== 'gap')
    expect(cues.map((cue) => (cue.kind === 'line' ? cue.line : `say ${cue.times ?? 1}`))).toEqual([
      0, 'say 2', 1, 'say 2', 0, 1, 'say 1', 2, 'say 2', 0, 1, 2, 'say 1',
    ])
    expect(cues[1]!.end - cues[1]!.start).toBeCloseTo(2 * turnSeconds(5))
    expect(cues[6]!.end - cues[6]!.start).toBeGreaterThan(turnSeconds(9))
  })

  test('learning by ear takes a line in halves where it can', () => {
    const cues = layOut([{ line: 0, seconds: 5, words: [0, 1, 2.6, 4], cut: { word: 2, at: 2.5 } }], 'ear')
    const spoken = cues.filter((cue) => cue.kind !== 'gap')
    expect(spoken.map((cue) => (cue.kind === 'line' ? cue.end - cue.start : turnText(cue)))).toEqual([
      2.5, 'Your turn. Say the first half twice.', 2.5, 'Your turn. Say the second half twice.', 5, 'Your turn. Say it aloud.',
    ])
    const second = spoken[2]!
    expect(second.from).toBe(2.5)
    expect([0, 1.4, 1.6].map((time) => wordAt(second, second.start + time))).toEqual([2, 2, 3])
    // Every other way of pausing sings the whole line.
    expect(layOut([{ line: 0, seconds: 5, cut: { word: 2, at: 2.5 } }], 'half')[0]!.end).toBe(5)
  })

  test('halves a line only where a word begins', () => {
    expect(halfWord('śuklāmbaradharaṃ viṣṇuṃ śaśivarṇaṃ caturbhujam', 8)).toBe(2)
    expect(halfWord('anādinidhanaṃ viṣṇuṃ sarvalokamaheśvaram', 8)).toBe(2)
    expect(halfWord('bhūtakṛdbhūtabhṛdbhāvo bhūtātmā bhūtabhāvanaḥ', 8)).toBe(1)
    expect(halfWord('viśvaṃ viṣṇur', 8)).toBeUndefined() // too short to be two quarters
    expect(halfWord('śuklāmbaradharaṃ viṣṇuṃ śaśivarṇaṃ caturbhujam', 16)).toBeUndefined() // one quarter of a longer metre
    expect(halfWord('yasya smaraṇamātreṇajanma saṃsārabandhanāt', 8)).toBeUndefined() // the quarter ends inside a word
  })

  test('cuts at the quietest moment before a word', () => {
    const samples = new Float32Array(24000).fill(0.5)
    samples.fill(0, 10800, 11400) // silent from 0.45 to 0.475
    expect(quietBefore(samples, 0.55)).toBeCloseTo(0.46, 2)
    expect(quietBefore(samples, 0.9)).toBeCloseTo(0.9)
  })

  test('is never too short for lock-screen controls', () => {
    expect(layOut([{ line: 0, seconds: 1 }], 'none').at(-1)!.end).toBeGreaterThan(5)
  })

  test('says how long a playlist takes, once every length is known', () => {
    const items = (seconds?: number) =>
      buildCatalog([verse('a')], [clip('a', 0, { seconds: 5 }), clip('a', 1, { seconds })]).items
    const once = layOut([{ line: 0, seconds: 5 }, { line: 1, seconds: 4 }], 'half').at(-1)!.end
    expect(playingSeconds(items(4), { pause: 'half', repeats: 3, speed: 0.75 })).toBeCloseTo((once * 3) / 0.75)
    expect(playingSeconds(items(), { pause: 'none', repeats: 1, speed: 1 })).toBeUndefined()
  })

  test('finds what is playing', () => {
    const cues = layOut(lines, 'none')
    expect(cueAt(cues, 0)?.line).toBe(0)
    expect(cueAt(cues, 5.6)?.line).toBe(1)
    expect(cueAt(cues, 999)?.kind).toBe('gap')
  })

  test('finds the word that is heard, but never guesses one', () => {
    const cues = layOut([{ line: 0, seconds: 5, words: [0.1, 2] }, { line: 1, seconds: 4 }], 'half')
    expect([0, 1.9, 2.1].map((time) => wordAt(cues[0], time))).toEqual([0, 0, 1])
    expect(wordAt(cues[1], 6)).toBeUndefined() // the learner's turn
    expect(wordAt(cues[3], cues[3]!.start)).toBeUndefined() // a line whose words are not timed
    const second = layOut([{ line: 0, seconds: 5 }, { line: 1, seconds: 4, words: [0, 1] }], 'none')[2]!
    expect(second.words).toEqual([second.start, second.start + 1])
    const byEar = layOut([{ line: 0, seconds: 5, words: [0, 2] }, { line: 1, seconds: 4, words: [0, 1] }], 'ear')
    const sung = byEar.filter(({ kind }) => kind === 'line')
    expect(sung.map(({ line }) => line)).toEqual([0, 1, 0, 1])
    expect(sung.map(({ start, words }) => words![1]! - start)).toEqual([2, 1, 2, 1].map((time) => expect.closeTo(time)))
  })

  test('writes a valid sound file', async () => {
    const samples = placeholderTones(16)
    const pcm = Int16Array.from(samples, (sample) => sample * 32767)
    const view = new DataView(await wavOf([pcm.slice(0, 1000), pcm.slice(1000)], 24000).arrayBuffer())
    expect(view.byteLength).toBe(44 + samples.length * 2)
    expect(view.getUint32(40, true)).toBe(samples.length * 2)
    expect(view.getInt16(44 + 2 * 1500, true)).toBe(pcm[1500])
    expect(view.getUint32(4, true)).toBe(view.byteLength - 8)
    expect(samples.some((sample) => Math.abs(sample) > 0.05)).toBe(true)
  })
})

describe('a track of several verses', () => {
  test('keeps every word at its own moment, to the sample', async () => {
    const { items } = buildCatalog(['a', 'b', 'c'].map((id) => verse(id)), [])
    let file: Blob | undefined
    vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => ((file = blob as Blob), 'blob:long'))
    const { cues, spans } = await makeLongTrack(items, 'none')
    const samples = new Int16Array((await file!.arrayBuffer()).slice(44))
    expect(spans!.map(({ index }) => index)).toEqual([0, 1, 2])
    expect(samples.length).toBe(Math.round(spans!.at(-1)!.end * 24000))
    const sung = cues.filter(({ kind }) => kind === 'line')
    expect(sung.length).toBe(6)
    for (const { start, words } of sung) {
      for (const time of words!) {
        // Each tone begins from silence, so there is sound just after the word's time and none exactly at it.
        const at = Math.round(time * 24000)
        expect(Math.abs(samples[at]!)).toBeLessThan(200)
        expect(Math.max(...samples.slice(at + 600, at + 1200).map(Math.abs))).toBeGreaterThan(3000)
      }
      if (start > 0) expect(Math.max(...samples.slice(Math.round(start * 24000) - 6000, Math.round(start * 24000) - 10).map(Math.abs))).toBe(0)
    }
  })

  test('leaves out a verse that cannot be loaded, and fails when none can', async () => {
    const { items } = buildCatalog(['a', 'b', 'c'].map((id) => verse(id)), [])
    const own = (load: () => Promise<Float32Array>): PlayerItem => ({ ...items[1]!, lines: [{ line: 0, source: { kind: 'own', seconds: 1, load } }] })
    const broken = own(() => Promise.reject(new Error('gone')))
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:long')
    expect((await makeLongTrack([items[0]!, broken, items[2]!], 'none')).spans!.map(({ index }) => index)).toEqual([0, 2])
    await expect(makeLongTrack([broken, broken], 'none')).rejects.toThrow('gone')
  })
})

describe('lists', () => {
  const { items } = buildCatalog(['a', 'b', 'c', 'd'].map((id) => verse(id)), [])
  const list = { id: 'own-1', name: 'Evening', parts: [{ from: 'c', to: 'd' }, { from: 'gone', to: 'b' }, { from: 'a', to: 'a' }] }

  test('play in their own order and pass over verses that are gone', () => {
    expect(listItems(items, list).map((item) => item.verse.id)).toEqual(['c', 'd', 'a'])
  })

  test('parts move up and down, and stop at the ends', () => {
    const order = (moved: typeof list) => moved.parts.map(({ to }) => to)
    expect(order(movePart(list, 2, -1))).toEqual(['d', 'a', 'b'])
    expect(order(movePart(list, 0, 1))).toEqual(['b', 'd', 'a'])
    expect(order(movePart(list, 0, -1))).toEqual(['d', 'b', 'a'])
  })

  test('ready-made ones wait until every section has sound', () => {
    const verses = [verse('m', 'Dhyana'), verse('n', 'Names')]
    expect(readyLists(buildCatalog(verses, [clip('n', 0)]).items).map(({ id }) => id)).toEqual(['ready-names'])
    expect(readyLists(buildCatalog(verses, []).items).map(({ id }) => id)).toEqual(['ready-names', 'ready-short'])
  })
})

test('damaged or unknown preferences fall back', () => {
  const read = (value: string | null) => loadPreferences({ getItem: () => value })
  expect(read(null)).toMatchObject({ kind: 'whole', speed: 1, repeats: 1, pause: 'none', loop: false })
  expect(read('{oops')).toMatchObject({ kind: 'whole' })
  expect(read('{"places":{"vsn":"a","x":4}}')).toMatchObject({ places: { vsn: 'a' } })
  expect(read('{"lists":[{"id":"x","name":"y","parts":[{"from":"a","to":"b"},{"from":1}]},{"id":3}]}').lists).toEqual([
    { id: 'x', name: 'y', parts: [{ from: 'a', to: 'b' }], how: { speed: 1, repeats: 1, pause: 'none', loop: false } },
  ])
  expect(read('{"speed":9,"repeats":3,"pause":"x"}')).toMatchObject({ speed: 1, repeats: 3, pause: 'none' })
})

/** Stands in for the browser's audio element, and lets a test decide when a sound ends. */
class FakeAudio extends EventTarget {
  src = ''
  loop = false
  paused = true
  ended = false
  currentTime = 0
  playbackRate = 1
  defaultPlaybackRate = 1
  preload = ''
  play() {
    this.paused = false
    this.ended = false
    return Promise.resolve()
  }
  pause() {
    this.paused = true
    this.dispatchEvent(new Event('pause'))
  }
  end() {
    this.paused = true
    this.ended = true
    this.dispatchEvent(new Event('pause'))
    this.dispatchEvent(new Event('ended'))
  }
}

describe('player', () => {
  const settle = () => new Promise((done) => setTimeout(done))
  const items: PlayerItem[] = buildCatalog(['a', 'b', 'c', 'd', 'e'].map((id) => verse(id)), []).items
  const options = { speed: 1, repeats: 1, pause: 'none' as const, loop: false }
  let audio: FakeAudio
  let broken: Set<string>
  let made: string[]
  let revoked: string[]
  let player: Player

  beforeEach(() => {
    audio = new FakeAudio()
    broken = new Set()
    made = []
    revoked = []
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:silence')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation((url) => void revoked.push(url))
    player = new Player(audio as unknown as HTMLAudioElement, async (item, pause): Promise<Track> => {
      if (broken.has(item.verse.id)) throw new Error('no connection')
      const url = `blob:${item.verse.id}/${pause}/${made.length}`
      made.push(url)
      return { url, cues: layOut([{ line: 0, seconds: 5, words: [0.1, 2] }], pause) }
    })
  })

  const playing = () => audio.src.replace(/^blob:/, '').split('/')[0]

  test('tries a sound again that the browser refuses, and passes over it only after three refusals', async () => {
    vi.useFakeTimers()
    try {
      player.configure(options)
      player.start(items)
      await vi.advanceTimersByTimeAsync(0)
      const first = audio.src
      const refuse = async () => {
        audio.paused = true
        audio.dispatchEvent(new Event('error'))
        await vi.advanceTimersByTimeAsync(400)
      }
      audio.currentTime = 4
      await refuse()
      expect([player.index, audio.src, audio.paused, audio.currentTime]).toEqual([0, first, false, 4])
      await refuse()
      expect([player.index, audio.src, audio.paused]).toEqual([0, first, false])
      await refuse()
      expect(player.index).toBe(1)
      expect(player.skipped).toHaveLength(1)
    } finally {
      vi.useRealTimers()
    }
  })

  test('starts sound inside the tap, then plays to the end with no further tap', async () => {
    player.start(items)
    expect(audio.paused).toBe(false)
    expect(audio.src).toBe('blob:silence')
    const heard: (string | undefined)[] = []
    for (let i = 0; i < items.length; i++) {
      await settle()
      heard.push(playing())
      expect(audio.paused).toBe(false)
      audio.end()
    }
    expect(heard).toEqual(['a', 'b', 'c', 'd', 'e'])
    expect(player.state).toBe('finished')
  })

  test('goes straight to the next verse when it is ready', async () => {
    player.start(items)
    await settle()
    audio.end()
    expect(playing()).toBe('b')
  })

  test('repeats, then moves on', async () => {
    player.configure({ ...options, repeats: 3 })
    player.start(items)
    await settle()
    audio.end()
    audio.end()
    expect([playing(), player.round]).toEqual(['a', 3])
    audio.end()
    expect([playing(), player.round]).toEqual(['b', 1])
  })

  test('a tapped word plays from there, even while loading or paused, and keeps the repeat', async () => {
    const [first, second] = items[0]!.verse.lines as [object, object]
    player.configure({ ...options, repeats: 2 })
    player.start(items)
    expect(chanting.lines).toEqual([first, second])
    chanting.playFrom(first, 1)
    await settle()
    expect([audio.currentTime, player.word, chanting.word]).toEqual([2, 1, 1])
    expect(chanting.line).toBe(first)
    audio.end()
    player.pause()
    chanting.playFrom(first, 0)
    expect([audio.currentTime, player.word, player.round, player.state]).toEqual([0, 0, 2, 'playing'])
    chanting.playFrom({}, 1)
    expect(audio.currentTime).toBe(0)
    player.stop()
    expect([chanting.line, chanting.lines.length]).toEqual([undefined, 0])
  })

  test('starts again at the end when asked, even with one verse', async () => {
    player.configure({ ...options, loop: true })
    player.start(items.slice(0, 1))
    await settle()
    for (let i = 0; i < 4; i++) {
      audio.end()
      await settle()
      expect([playing(), player.state]).toEqual(['a', 'playing'])
    }
  })

  test('passes over a verse that cannot be loaded, and says so', async () => {
    broken.add('b')
    player.start(items)
    await settle()
    audio.end()
    await settle()
    expect(playing()).toBe('c')
    expect(player.skipped).toEqual(['b'])
  })

  test('gives up when nothing can be loaded', async () => {
    for (const { verse } of items) broken.add(verse.id)
    player.start(items)
    await settle()
    expect(player.state).toBe('failed')
    expect(audio.paused).toBe(true)
    broken.clear()
    player.play()
    await settle()
    expect([playing(), player.state]).toEqual(['a', 'playing'])
  })

  test('follows a pause made by the phone', async () => {
    player.start(items)
    await settle()
    audio.pause()
    expect(player.state).toBe('paused')
    player.play()
    expect([player.state, audio.paused, playing()]).toEqual(['playing', false, 'a'])
  })

  test('stays paused if the sound arrives after a pause', async () => {
    player.start(items)
    player.pause()
    await settle()
    expect([player.state, audio.paused, playing()]).toEqual(['paused', true, 'a'])
  })

  test('uses a new pause setting from the next verse', async () => {
    player.start(items)
    await settle()
    const before = audio.src
    player.configure({ ...options, pause: 'half' })
    await settle()
    expect(audio.src).toBe(before)
    expect(revoked).not.toContain(before)
    audio.end()
    expect(audio.src).toMatch(/^blob:b\/half/)
  })

  test('goes back to the start of a verse, then to the one before', async () => {
    player.start(items, 1)
    await settle()
    audio.currentTime = 4
    player.previous()
    await settle()
    expect(playing()).toBe('b')
    audio.currentTime = 1
    player.previous()
    await settle()
    expect(playing()).toBe('a')
  })

  test('reports each verse as it begins, and the end', async () => {
    const places: (string | undefined)[] = []
    player.start(items.slice(0, 2), 1, (item) => places.push(item?.verse.id))
    await settle()
    player.previous()
    await settle()
    audio.end()
    await settle()
    audio.end()
    expect(places).toEqual(['b', 'a', 'b', undefined])
  })

  test('the sleep timer lets the verse finish, then remembers the next one', async () => {
    const places: (string | undefined)[] = []
    player.configure({ ...options, repeats: 3 })
    player.start(items, 0, (item) => places.push(item?.verse.id))
    player.sleepAfter(15)
    await settle()
    audio.end()
    expect(player.round).toBe(2)
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 15 * 60_000)
    expect(player.state).toBe('playing')
    audio.end()
    vi.mocked(Date.now).mockRestore()
    expect(player.state).toBe('asleep')
    expect(places.at(-1)).toBe('b')
    expect(player.sleepAt).toBeUndefined()
  })

  test('lets go of every track except the one playing and the next two', async () => {
    player.start(items)
    for (let i = 0; i < 4; i++) {
      await settle()
      audio.end()
    }
    await settle()
    player.stop()
    audio.src = ''
    await settle()
    expect(new Set(revoked).size).toBeGreaterThanOrEqual(made.length - 1)
  })
})

describe('spoken meanings', () => {
  const settle = () => new Promise((done) => setTimeout(done))
  const { items } = buildCatalog(['a', 'b'].map((id) => verse(id)), [])

  test('have room at the end of a verse', () => {
    const lines = [{ line: 0, seconds: 5 }]
    const [plain, spoken] = [layOut(lines, 'none'), layOut(lines, 'none', true)]
    expect(spoken.slice(0, -1)).toEqual(plain)
    expect(spoken.at(-1)).toMatchObject({ kind: 'meaning', start: plain.at(-1)!.end })
  })

  test.each([['one verse a track', false], ['long tracks', true]])('are read after the last hearing, and the sound never stops (%s)', async (_, long) => {
    const audio = new FakeAudio()
    let ends = 0
    audio.addEventListener('ended', () => ends++)
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:silence')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const cues = (pause: 'none', meaning: boolean) => layOut([{ line: 0, seconds: 5 }], pause, meaning)
    const player = new Player(audio as unknown as HTMLAudioElement,
      async (item, pause, meaning) => ({ url: `blob:${item.verse.id}`, cues: cues(pause as 'none', meaning) }),
      async (asked, pause, meaning) => ({ url: 'blob:long', ...joinVerses(asked.map((_, index) => ({ index, length: 10.2 * 24000, cues: cues(pause as 'none', meaning) }))) }),
      () => long)
    const told: string[] = []
    let hushed = 0
    let finish = () => {}
    player.configure({ speed: 1, repeats: 2, pause: 'none', loop: false })
    player.readMeanings({ tell: (id, done) => {
      told.push(id)
      finish = done
      return () => hushed++
    } })
    player.start(items)
    await settle()
    const tick = (seconds: number) => {
      for (let i = 0; i < seconds * 4 && !audio.paused; i++) {
        audio.currentTime += 0.25
        audio.dispatchEvent(new Event('timeupdate'))
      }
    }
    tick(6)
    expect([player.round, told]).toEqual([1, []])
    tick(0.25)
    expect([player.round, audio.currentTime, told]).toEqual([2, 0, []])
    tick(30) // Longer than the room for it.
    expect([told, player.index, player.state, audio.paused, ends, hushed]).toEqual([['a'], 0, 'playing', false, 0, 0])
    player.pause()
    expect(hushed).toBe(1)
    finish() // Too late: it was stopped.
    expect(player.index).toBe(0)
    player.play()
    tick(0.25)
    expect(told).toEqual(['a', 'a'])
    finish()
    await settle()
    expect([player.index, player.round, player.cue!.kind]).toEqual([1, 1, 'line'])
    tick(12.75)
    expect([told.at(-1), player.round]).toEqual(['b', 2])
    player.previous()
    expect(hushed).toBe(2)
    await settle()
    tick(6)
    player.readMeanings(undefined)
    tick(10)
    expect(player.state).toBe('finished')
    expect(told).toHaveLength(3)
  })

  test('are cut into pieces at the ends of sentences, with names that a voice can say', () => {
    const long = 'He is the source of the world. '.repeat(12)
    expect(piecesOf(long).every((piece) => piece.length <= 180 && piece.endsWith('.'))).toBe(true)
    expect(piecesOf(long).join(' ')).toBe(long.trim())
    expect(piecesOf('वह सबका स्वामी है। वह शान्त है।')).toHaveLength(1)
    expect(piecesOf('No full stop')).toEqual(['No full stop'])
    expect(forEnglishVoice('Śrī Kṛṣṇa, Viṣṇu and Saṃkarṣaṇa')).toBe('Shri Krishna, Vishnu and Samkarshana')
  })

  test('use a voice of the right language, on the device if possible', () => {
    const voice = (lang: string, localService: boolean, isDefault = false) => ({ lang, localService, default: isDefault })
    const voices = [voice('en-US', false), voice('en-IN', true), voice('hi_IN', false)]
    expect(voiceFor(voices, 'en')).toBe(voices[1])
    expect(voiceFor(voices, 'hi')).toBe(voices[2])
    expect(voiceFor(voices, 'or')).toBeUndefined()
  })

  describe('with the voice of the device', () => {
    class Utterance {
      lang = ''
      onstart?: () => void
      onend?: () => void
      onerror?: () => void
      constructor(public text: string) {}
    }
    let said: Utterance[]
    let done: ReturnType<typeof vi.fn<() => void>>
    const screen = Object.assign(new EventTarget(), { hidden: false })
    const speech = { getVoices: () => [{ lang: 'en-GB', default: true, localService: true }], cancel: vi.fn(), speak: (words: Utterance) => void said.push(words) }
    const tell = (lang = 'en') =>
      new Teller(speech as unknown as SpeechSynthesis, async () => ({ text: `${'A long sentence. '.repeat(11)}The end.`, lang })).tell('a', done)

    beforeEach(() => {
      vi.useFakeTimers()
      vi.stubGlobal('SpeechSynthesisUtterance', Utterance)
      vi.stubGlobal('document', screen)
      screen.hidden = false
      said = []
      done = vi.fn<() => void>()
      return () => {
        vi.useRealTimers()
        vi.unstubAllGlobals()
      }
    })

    test('the pieces follow each other, and then it is done once', async () => {
      tell()
      await vi.advanceTimersByTimeAsync(0)
      for (let i = 0; i < said.length && i < 9; i++) {
        said[i]!.onstart!()
        said[i]!.onend!()
      }
      await vi.advanceTimersByTimeAsync(100_000)
      expect(said).toHaveLength(2)
      expect(done).toHaveBeenCalledTimes(1)
    })

    test('a voice that never begins, never ends or is missing does not hold up the chanting', async () => {
      tell()
      await vi.advanceTimersByTimeAsync(5000)
      expect(done).toHaveBeenCalledTimes(1)
      tell()
      await vi.advanceTimersByTimeAsync(0)
      said.at(-1)!.onstart!()
      await vi.advanceTimersByTimeAsync(60_000)
      expect(done).toHaveBeenCalledTimes(2)
      const before = said.length
      tell('or')
      await vi.advanceTimersByTimeAsync(0)
      expect([done.mock.calls.length, said.length]).toEqual([3, before])
    })

    test('it gives way when the screen of a phone goes off, and does not begin while it is off', async () => {
      tell()
      await vi.advanceTimersByTimeAsync(0)
      said[0]!.onstart!()
      screen.hidden = true
      screen.dispatchEvent(new Event('visibilitychange'))
      expect(done).toHaveBeenCalledTimes(1)
      const before = said.length
      tell()
      await vi.advanceTimersByTimeAsync(0)
      expect([done.mock.calls.length, said.length]).toEqual([2, before])
    })

    test('when it is stopped, nothing more is heard', async () => {
      const stop = tell()
      await vi.advanceTimersByTimeAsync(0)
      stop()
      said[0]!.onend!()
      await vi.advanceTimersByTimeAsync(100_000)
      expect([done.mock.calls.length, said.length]).toEqual([0, 1])
    })
  })
})

describe('drone', () => {
  test('repeats without a jump, is soft, and is tuned to the voice', () => {
    const rate = 12000
    const round = droneRound(rate)
    const steps = round.map((sample, i) => Math.abs(sample - round[(i + 1) % round.length]!))
    expect(steps.at(-1)!).toBeLessThanOrEqual(steps.slice(0, -1).reduce((most, step) => Math.max(most, step)))
    expect(round.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0)).toBeLessThan(0.15)
    /** How strong one pitch is in the sound. */
    const strength = (pitch: number) => {
      let [a, b] = [0, 0]
      round.forEach((sample, i) => {
        a += sample * Math.cos((2 * Math.PI * pitch * i) / rate)
        b += sample * Math.sin((2 * Math.PI * pitch * i) / rate)
      })
      return Math.hypot(a, b)
    }
    for (const pitch of [SA, SA * 0.75, SA / 2]) {
      expect(strength(pitch)).toBeGreaterThan(8 * strength(pitch * 1.06))
      expect(strength(pitch)).toBeGreaterThan(8 * strength(pitch / 1.06))
    }
  })

  test('sounds only while the chanting does', () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x')
    const sound = new FakeAudio()
    const drone = new Drone(sound as unknown as HTMLAudioElement)
    const player = new Player(new FakeAudio() as unknown as HTMLAudioElement, () => new Promise(() => {}))
    const { items } = buildCatalog([verse('a')], [])
    player.accompany(drone)
    expect(sound.paused).toBe(true)
    player.start(items)
    expect([sound.paused, sound.loop]).toEqual([false, true])
    player.pause()
    expect(sound.paused).toBe(true)
    player.play()
    expect(sound.paused).toBe(false)
    player.accompany(undefined)
    expect(sound.paused).toBe(true)
    player.accompany(drone)
    expect(sound.paused).toBe(false)
    player.stop()
    expect(sound.paused).toBe(true)
  })
})

/** On an iPhone or iPad several verses share one track, and iOS must never see it end. */
describe('player with long tracks', () => {
  const settle = () => new Promise((done) => setTimeout(done))
  const { items } = buildCatalog(['a', 'b', 'c', 'd', 'e'].map((id) => verse(id)), [])
  const options = { speed: 1, repeats: 1, pause: 'none' as const, loop: false }
  /** Each verse lasts ten seconds here, with its line in the first five. */
  const LENGTH = 10
  let audio: FakeAudio
  let broken: Set<string>
  let made: string[]
  let places: (string | undefined)[]
  let player: Player
  let ends: number
  /** Whether each track was asked for with room for a meaning. */
  let rooms: boolean[]

  beforeEach(() => {
    audio = new FakeAudio()
    ends = 0
    audio.addEventListener('ended', () => ends++)
    broken = new Set()
    made = []
    places = []
    rooms = []
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:silence')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const never = () => Promise.reject(new Error('one verse was asked for'))
    player = new Player(audio as unknown as HTMLAudioElement, never, async (asked, pause, meaning) => {
      rooms.push(meaning)
      // Three verses at most, so that five verses need two tracks.
      const names = asked.map(({ verse }) => verse.id)
      const verses = names.flatMap((id, index) => (broken.has(id) ? [] : [{ index, length: LENGTH * 24000, cues: [
        { kind: 'line' as const, line: 0, start: 0, end: 5, words: [0, 2] }, { kind: 'gap' as const, start: 5, end: meaning ? 6 : LENGTH },
        ...(meaning ? [{ kind: 'meaning' as const, start: 6, end: LENGTH }] : []),
      ] }]))
      if (!verses.length) throw new Error('no connection')
      const url = `blob:${names.join('')}/${pause}/${made.length}`
      made.push(url)
      return { url, ...joinVerses(verses) }
    }, () => true)
  })

  const start = (list = items, from = 0) => player.start(list, from, (item) => places.push(item?.verse.id))
  /** Lets the sound run on to a moment, looked at four times a second as a phone does with its screen off. */
  const runTo = (time: number) => {
    const { src } = audio
    for (let at = audio.currentTime; at < time && audio.src === src && !audio.paused; at += 0.25) {
      if (audio.currentTime > at) break
      audio.currentTime = at
      audio.dispatchEvent(new Event('timeupdate'))
      if (audio.currentTime < at) break
    }
  }
  const track = () => audio.src.replace('blob:', '').split('/')[0]
  /** A list longer than one track holds. */
  const longVerse = (id: string): PlayerItem => {
    const { items: [item] } = buildCatalog([verse(id)], [])
    return { ...item!, lines: [{ line: 0, source: { kind: 'own', seconds: 100, load: async () => new Float32Array(1) } }] }
  }
  const longList = ['a', 'b', 'c', 'd', 'e'].map(longVerse)

  test('goes from verse to verse without touching the sound', async () => {
    start()
    await settle()
    const { src } = audio
    expect(track()).toBe('abcde')
    runTo(9.9)
    expect([player.index, chanting.lines.length]).toEqual([0, 2])
    runTo(12.5)
    expect([player.index, player.word, audio.src]).toEqual([1, 1, src])
    expect(chanting.line).toBe(items[1]!.verse.lines[0])
    runTo(60)
    expect(places).toEqual(['a', 'b', 'c', 'd', 'e', undefined])
    expect([player.state, ends, audio.paused]).toEqual(['finished', 0, true])
  })

  test('changes to the next track before the first one ends', async () => {
    start(longList)
    await settle()
    expect(track()).toBe('ab')
    runTo(20)
    expect(track()).toBe('cd')
    expect([player.index, player.state, audio.paused, ends]).toEqual([2, 'playing', false, 0])
    expect(audio.currentTime).toBe(0)
  })

  test('repeats each verse inside the track, and starts again without a new one', async () => {
    player.configure({ ...options, repeats: 2, loop: true })
    start(items.slice(0, 2))
    await settle()
    const { src } = audio
    runTo(LENGTH)
    expect([player.index, player.round, audio.currentTime]).toEqual([0, 2, 0])
    runTo(12)
    expect([player.index, player.round]).toEqual([1, 1])
    runTo(20)
    expect([player.index, player.round, audio.currentTime]).toEqual([1, 2, LENGTH])
    runTo(20)
    expect([player.index, player.round, audio.currentTime, audio.src === src, ends]).toEqual([0, 1, 0, true, 0])
  })

  test('counts the end even if the phone looked too late', async () => {
    start(longList)
    await settle()
    expect(audio.loop).toBe(true)
    runTo(19)
    audio.currentTime = 0.1 // The sound started over by itself.
    audio.dispatchEvent(new Event('timeupdate'))
    expect([player.index, track()]).toEqual([2, 'cd'])
  })

  test('next, previous and a tapped word move inside the track', async () => {
    start()
    await settle()
    const { src } = audio
    player.next()
    expect([player.index, audio.currentTime]).toEqual([1, 10])
    player.next()
    chanting.playFrom(items[2]!.verse.lines[0]!, 1)
    expect([audio.currentTime, player.word]).toEqual([22, 1])
    runTo(25)
    player.previous()
    expect([player.index, audio.currentTime]).toEqual([2, 20])
    player.previous()
    expect([player.index, audio.currentTime, audio.src]).toEqual([1, 10, src])
    audio.currentTime = 41 // Dragged on the lock screen.
    audio.dispatchEvent(new Event('timeupdate'))
    expect([player.index, player.round]).toEqual([4, 1])
  })

  test('starts in the middle, and goes back before the track', async () => {
    start(items, 3)
    await settle()
    expect([track(), player.index, audio.currentTime]).toEqual(['de', 3, 0])
    player.previous()
    await settle()
    expect([track(), player.index]).toEqual(['cde', 2])
  })

  test('passes over a verse that cannot be loaded, and says so', async () => {
    broken.add('a').add('c')
    start()
    await settle()
    expect([player.index, player.skipped]).toEqual([1, ['a', 'c']])
    player.next()
    expect(player.index).toBe(3)
  })

  test('gives up when nothing can be loaded, and can try again', async () => {
    for (const { verse } of items) broken.add(verse.id)
    start()
    await settle()
    expect([player.state, audio.paused]).toEqual(['failed', true])
    broken.clear()
    player.play()
    await settle()
    expect([player.state, player.index, track()]).toEqual(['playing', 0, 'abcde'])
  })

  test('uses a new pause setting from the next verse', async () => {
    start()
    await settle()
    const before = audio.src
    player.configure({ ...options, pause: 'half' })
    await settle()
    expect(audio.src).toBe(before)
    runTo(LENGTH)
    expect([audio.src, player.index]).toEqual(['blob:bcde/half/1', 1])
  })

  test('a refused sound is tried again where it was, and only the verse being heard is passed over', async () => {
    start()
    await settle()
    const { src } = audio
    vi.useFakeTimers()
    try {
      const refuse = async (meanwhile = () => {}) => {
        audio.paused = true
        audio.currentTime = 0 // A sound that failed has forgotten its place.
        audio.dispatchEvent(new Event('error'))
        meanwhile()
        await vi.advanceTimersByTimeAsync(400)
      }
      player.next()
      audio.currentTime = 13
      audio.dispatchEvent(new Event('timeupdate'))
      await refuse()
      expect([player.index, audio.src, audio.paused, audio.currentTime]).toEqual([1, src, false, 13])
      await refuse(() => player.next())
      expect([player.index, audio.src, audio.paused, audio.currentTime]).toEqual([2, src, false, 20])
      await refuse()
      await refuse()
      expect(player.index).toBe(2)
      await refuse()
      expect([player.index, audio.currentTime]).toEqual([3, 0])
      expect(player.skipped).toEqual(['c'])
      expect([track(), player.state]).toEqual(['de', 'playing'])
    } finally {
      vi.useRealTimers()
    }
  })

  test('uses a pause setting chosen while the sound was loading', async () => {
    start()
    player.configure({ ...options, pause: 'half' })
    await settle()
    runTo(LENGTH)
    expect(audio.src).toMatch(/^blob:bcde\/half/)
  })

  test('a new list never plays the old track', async () => {
    start()
    await settle()
    player.start(items.slice(2, 4))
    await settle()
    expect([track(), player.index, player.item!.verse.id]).toEqual(['cd', 0, 'c'])
  })

  test('the sleep timer stops after the verse', async () => {
    start()
    await settle()
    player.sleepAt = Date.now() - 1
    runTo(9)
    expect(player.state).toBe('playing')
    runTo(11)
    expect([player.state, places.at(-1), ends]).toEqual(['asleep', 'b', 0])
  })
})
