import { texts } from '../lib/text'
import { progress } from '../progress/progress.svelte'
import { currentVow, describe, standing } from './vow'
import { t } from '../lib/labels'

/** The vow being kept, for the page and for Today. */
class Keeping {
  vow = $derived(currentVow(progress.saved.events))
  text = $derived(texts.find(({ id }) => id === this.vow?.text))
  standing = $derived(this.vow && this.text ? standing(this.vow, progress.saved.events, this.text.verses, progress.today) : undefined)
  /** What to read next, such as "Verses 43 to 57". */
  part = $derived(this.vow?.way === 'parts' && this.standing?.next && this.text ? describe(this.standing.next, this.text) : '')
  /** The full reading of the Sahasranama has a page of its own. */
  href = $derived(this.vow?.way === 'readings' && this.vow.text === 'vsn' ? '#/ekadashi/read' : '#/vow/read')
}

export const keeping = new Keeping()

/** "Part 5 of 14", or "Reading 5 of 41". */
export const step = (way: 'parts' | 'readings', number: number, total: number): string =>
  way === 'parts' ? t`Part ${number} of ${total}` : t`Reading ${number} of ${total}`
