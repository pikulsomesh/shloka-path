import type { Plugin } from '../lib/plugin'
import Review from './Review.svelte'
import SettingsLink from './SettingsLink.svelte'

export default {
  pages: [{ route: 'review', component: Review }],
  settings: [{ component: SettingsLink, order: 85 }],
} satisfies Plugin
