import type { Plugin } from '../lib/plugin'
import Booklet from './Booklet.svelte'

export default {
  pages: [{ route: 'print', component: Booklet, parent: 'read' }],
  links: [{ on: 'read', label: 'Print or save as PDF', about: 'A copy on paper, in your script', href: '#/print', order: 40 }],
} satisfies Plugin
