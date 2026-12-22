import type { Plugin } from '../lib/plugin'
import Guide from './Guide.svelte'

export default {
  pages: [{ route: 'ekadashi-day', component: Guide, parent: 'ekadashi' }],
  links: [{ on: 'ekadashi', label: 'Guide for the day', about: 'From the evening before to breaking the fast', href: '#/ekadashi-day', order: 10 }],
} satisfies Plugin
