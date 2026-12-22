import { storySource } from '../meanings/sources'
import { translate } from '../meanings/translations.svelte'
import type { Story } from './stories'

/** The title in the chosen language, for places that take plain text. */
export const titleOf = ({ id, title }: Story): string => translate(storySource(id, 'title'), title) ?? title
