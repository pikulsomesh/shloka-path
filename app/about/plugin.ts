import type { Plugin } from '../lib/plugin'
import About from './About.svelte'
import AboutLink from './AboutLink.svelte'

export default {
  pages: [{ route: 'about', component: About, parent: 'read' }],
  text: [{ component: AboutLink, order: 10 }],
} satisfies Plugin
