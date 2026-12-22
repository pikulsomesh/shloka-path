import { METRES } from '../lib/metre'
import { texts } from '../lib/text'
import { inText } from '../lib/titles'
import { canChant } from '../device-voice/can-chant'
import { deviceVoice } from '../device-voice/device-voice.svelte'
import { inDeviceVoice } from '../device-voice/lines'
import { voices, voiceSamples } from '../voice/voices.svelte'
import { buildCatalog, type Clip, type PlayerItem, type PlayerVerse, type Timings } from './catalog'
import { t } from '../lib/labels'

const opening = (printed: string) => {
  const words = printed.split(' ')
  return words.length > 3 ? `${words.slice(0, 3).join(' ')}…` : printed
}

const verses: PlayerVerse[] = texts.flatMap((text) =>
  text.sections.flatMap((section) =>
    section.verses.map((verse) => ({
      id: verse.id,
      get label() { return verse.number ? t`Verse ${verse.number}` : opening(verse.lines[0]?.printed ?? section.title) },
      number: verse.number,
      text: { id: text.id, get title() { return text.title }, sanskrit: canChant(`text/${text.id}`, text.language) },
      sectionId: section.id,
      get section() { return inText(text, section.title) },
      quarter: METRES[verse.metre],
      metre: verse.metre,
      lines: verse.lines,
      audioReview: verse.review.audio,
    })),
  ),
)

/** Where a new learner starts: the thousand names, not the prayers before them. */
export const firstVerse = texts.flatMap((text) => text.verses).find((verse) => verse.section === 'names')?.id

/** The list of clips is absent until the first chanting has been made. */
const lists = import.meta.glob<{ clips: Clip[] }>('../../content/audio/clips.json', { eager: true, import: 'default' })
const clips = Object.values(lists).flatMap((list) => list.clips)

/** Word times are kept apart from the clips, because they are worked out later. */
const times = import.meta.glob<{ lines: Timings }>('../../content/audio/timings.json', { eager: true, import: 'default' })
const timings: Timings = Object.assign({}, ...Object.values(times).map(({ lines }) => lines))

export const catalog = buildCatalog(verses, clips, timings)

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
