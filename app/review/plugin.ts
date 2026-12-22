import type { Plugin } from '../lib/plugin'
import SettingsLink from './SettingsLink.svelte'

export default {
  pages: [{ route: 'review', load: () => import('./Review.svelte') }],
  settings: [{ component: SettingsLink, order: 85 }],
} satisfies Plugin
