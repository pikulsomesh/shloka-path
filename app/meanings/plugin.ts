import type { Plugin } from '../lib/plugin'
import MeaningChoice from './MeaningChoice.svelte'
import { followChoice } from './translations.svelte'

followChoice()

export default { display: [{ component: MeaningChoice, order: 10 }] } satisfies Plugin
