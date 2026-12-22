import type { Plugin } from '../lib/plugin'
import SecondScript from '../lib/SecondScript.svelte'
import VerseList from './VerseList.svelte'
import VersePage from './VersePage.svelte'

export default {
  pages: [
    { route: 'verse', component: VersePage, parent: 'read' },
    { route: 'list', component: VerseList, parent: 'read' },
  ],
  display: [{ component: SecondScript, order: 10 }],
} satisfies Plugin
