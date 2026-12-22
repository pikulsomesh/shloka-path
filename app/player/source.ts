import { texts } from '../lib/text'
import { inText } from '../lib/titles'
import { buildCatalog, type Clip, type PlayerItem, type PlayerVerse } from './catalog'

const opening = (printed: string) => {
  const words = printed.split(' ')
  return words.length > 3 ? `${words.slice(0, 3).join(' ')}…` : printed
}

const verses: PlayerVerse[] = texts.flatMap((text) =>
  text.sections.flatMap((section) =>
    section.verses.map((verse) => ({
      id: verse.id,
      label: verse.number ? `Verse ${verse.number}` : opening(verse.lines[0]?.printed ?? section.title),
      number: verse.number,
<<<<<<< HEAD
      text: { id: text.id, title: text.title },
      section: section.title,
=======
      section: inText(text, section.title),
>>>>>>> origin/claude/project-thread-tytn0b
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

export const catalog = buildCatalog(verses, clips)

/** The verse, if any of it can be heard as real chanting. */
export const recordedVerse = (id: string): PlayerItem | undefined =>
  catalog.placeholder ? undefined : catalog.items.find((item) => item.verse.id === id && item.lines.length > 0)
