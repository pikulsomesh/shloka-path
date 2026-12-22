import type { Plugin } from '../lib/plugin'
import NamePage from './NamePage.svelte'
import VerseMeaning from './VerseMeaning.svelte'

export default {
  pages: [{ route: 'name', component: NamePage, parent: 'read' }],
  verse: [{ component: VerseMeaning, place: 'below', order: 10 }],
} satisfies Plugin
