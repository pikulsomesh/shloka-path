import type { Plugin } from '../lib/plugin'

export default {
  pages: [{ route: 'ekadashi-day', load: () => import('./Guide.svelte'), parent: 'read' }],
  links: [{ on: 'ekadashi', label: 'Guide for the day', about: 'From the evening before to breaking the fast', href: '#/ekadashi-day', order: 10 }],
} satisfies Plugin
