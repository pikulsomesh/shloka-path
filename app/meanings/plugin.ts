import type { Plugin } from '../lib/plugin'
import DepthChoice from './DepthChoice.svelte'
import MeaningChoice from './MeaningChoice.svelte'
import NamePage from './NamePage.svelte'
import { followChoice } from './translations.svelte'
import VerseMeaning from './VerseMeaning.svelte'

followChoice()

export default {
  pages: [{ route: 'name', component: NamePage, parent: 'read' }],
  verse: [{ component: VerseMeaning, place: 'below', order: 10 }],
  display: [{ component: MeaningChoice, order: 10 }, { component: DepthChoice, order: 11 }],
} satisfies Plugin
