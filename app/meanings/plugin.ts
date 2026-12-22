import type { Plugin } from '../lib/plugin'
import DepthChoice from './DepthChoice.svelte'
import LanguageOffer from './LanguageOffer.svelte'
import NamePage from './NamePage.svelte'
import { followChoice } from './translations.svelte'
import VerseMeaning from './VerseMeaning.svelte'

followChoice()

export default {
  pages: [{ route: 'name', component: NamePage, parent: 'read' }],
  today: [{ component: LanguageOffer, order: 5 }],
  verse: [{ component: VerseMeaning, place: 'below', order: 10 }],
  display: [{ component: DepthChoice, order: 11 }],
} satisfies Plugin
