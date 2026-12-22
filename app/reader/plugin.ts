import type { Plugin } from '../lib/plugin'
import SecondScript from '../lib/SecondScript.svelte'
import VersePage from './VersePage.svelte'

export default {
  pages: [{ route: 'verse', component: VersePage, parent: 'read' }],
  display: [{ component: SecondScript, order: 10 }],
} satisfies Plugin
