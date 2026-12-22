import type { Plugin } from '../lib/plugin'
import AboutLink from './AboutLink.svelte'

export default {
  pages: [{ route: 'about', load: () => import('./About.svelte'), parent: 'read' }, { route: 'about-app', load: () => import('./AboutApp.svelte') }],
  text: [{ component: AboutLink, order: 10 }],
} satisfies Plugin
