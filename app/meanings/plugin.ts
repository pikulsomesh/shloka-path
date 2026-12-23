import type { Plugin } from '../lib/plugin'
import DepthChoice from './DepthChoice.svelte'
import { followChoice } from './translations.svelte'
import VerseMeaning from './VerseMeaning.svelte'

followChoice()

export default {
  pages: [{ route: 'name', load: () => import('./NamePage.svelte'), parent: 'read', needs: ([text = '']) => [text] }],
  verse: [{ component: VerseMeaning, place: 'below', order: 10 }],
  display: [{ component: DepthChoice, order: 11 }],
} satisfies Plugin
