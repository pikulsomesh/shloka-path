import type { Plugin } from '../lib/plugin'
import SecondScript from '../lib/SecondScript.svelte'

export default {
  pages: [
    { route: 'verse', load: () => import('./VersePage.svelte'), parent: 'read' },
    { route: 'list', load: () => import('./VerseList.svelte'), parent: 'read' },
  ],
  display: [{ component: SecondScript, order: 10 }],
} satisfies Plugin
