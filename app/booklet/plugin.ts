import type { Plugin } from '../lib/plugin'
import Booklet from './Booklet.svelte'

export default {
  pages: [{ route: 'print', component: Booklet, parent: 'read' }],
} satisfies Plugin
