import { createSubscriber } from 'svelte/reactivity'
import { METRES } from '../lib/metre'
import { openingOf } from '../lib/chapters'
import { texts } from '../lib/text'
import { inText } from '../lib/titles'
import { canChant } from '../device-voice/can-chant'
import { deviceVoice } from '../device-voice/device-voice.svelte'
import { inDeviceVoice } from '../device-voice/lines'
import { voices, voiceSamples } from '../voice/voices.svelte'
import { buildCatalog, clipsOf, type FindTimes, type PlayerItem, type PlayerVerse } from './catalog'
import type { ClipList, ClipTimes } from './clips'
import { t } from '../lib/labels'

const opening = (printed: string) => {
  const words = printed.split(' ')
  return words.length > 3 ? `${words.slice(0, 3).join(' ')}…` : printed
}

const verses: PlayerVerse[] = texts.flatMap((text) =>
  text.sections.flatMap((section) =>
    section.verses.map((verse) => ({
      id: verse.id,
      get label() { return verse.number ? t`Verse ${verse.number}` : opening(openingOf(verse) ?? section.title) },
      number: verse.number,
      text: { id: text.id, get title() { return text.title }, sanskrit: canChant(`text/${text.id}`, text.language) },
      sectionId: section.id,
      get section() { return inText(text, section.title) },
      quarter: METRES[verse.metre],
      metre: verse.metre,
      get lines() { return verse.lines },
      audioReview: verse.review.audio,
    })),
  ),
)

/** Where a new learner starts: the thousand names, not the prayers before them. */
export const firstVerse = texts.flatMap((text) => text.verses).find((verse) => verse.section === 'names')?.id

/** The list of clips is absent until the first chanting has been made. tools/clips.ts makes these parts of it. */
const lists = import.meta.glob<Record<string, ClipList>>('../../content/audio/clips.json', { eager: true, import: 'default', query: '?texts' })
const clips = Object.values(lists).flatMap((list) => Object.values(list).flatMap(clipsOf))

/** When the words start. It is fetched after the start, because the app can chant without it: a line then lights up whole. */
const timeFiles = import.meta.glob<Record<string, ClipTimes>>('../../content/audio/clips.json', { import: 'default', query: '?times' })
const times = new Map<string, number[]>()
let arrived = () => {}
const follow = createSubscriber((update) => {
  arrived = update
  return () => (arrived = () => {})
})
export async function loadTimes(): Promise<void> {
  for (const load of Object.values(timeFiles)) {
    for (const work of Object.values(await load())) for (const [clip, known] of Object.entries(work)) times.set(clip, known)
  }
  arrived()
}
void loadTimes().catch(() => {})

export const findTimes: FindTimes = (clip) => {
  follow()
  const known = times.get(clip)
  return known && { words: known.slice(1), half: known[0] || undefined }
}

export const catalog = buildCatalog(verses, clips, findTimes)

/** The verse in the voice the listener chose, if that voice has recorded it. Otherwise lines with no clip are made on this device, if that is on. */
export function inChosenVoice(item: PlayerItem): PlayerItem {
  const voice = voices.chosen ? voices.find(voices.chosen) : undefined
  const take = voice && voices.take(voice.id, item.verse.id)
  if (!take || take.lines.length !== item.verse.lines.length) return inDeviceVoice(item)
  return {
    verse: item.verse,
    voice: voice.name,
    lines: take.lines.map(({ from, to }, line) => ({
      line,
      source: { kind: 'own', seconds: to - from, load: () => voiceSamples(voice.id, item.verse.id, line) },
    })),
  }
}

/** The verse, if any of it can be heard as real chanting. */
export function recordedVerse(id: string): PlayerItem | undefined {
  const known = catalog.items.find((item) => item.verse.id === id)
  const item = known && inChosenVoice(known)
  return item && (item.voice || !catalog.placeholder || item.lines[0]?.source.kind === 'made') && item.lines.length > 0 ? item : undefined
}

/** The verse, if the computer voice on this device could chant it once it has been downloaded. */
export function couldBeMade(id: string): PlayerVerse | undefined {
  const verse = deviceVoice.possible ? catalog.items.find((item) => item.verse.id === id)?.verse : undefined
  return verse?.text.sanskrit ? verse : undefined
}
