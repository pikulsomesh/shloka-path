import type { Plugin } from '../lib/plugin'
import OwnLink from './OwnLink.svelte'
import OwnPage from './OwnPage.svelte'

export default {
  pages: [{ route: 'my-verses', component: OwnPage }],
  settings: [{ component: OwnLink, order: 60 }],
} satisfies Plugin
