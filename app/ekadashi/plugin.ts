import type { Plugin } from '../lib/plugin'
import CitySetting from './CitySetting.svelte'
import Ekadashi from './Ekadashi.svelte'

export default {
  pages: [{ route: 'ekadashi', component: Ekadashi, parent: 'read', quiet: ([first]) => first === 'read' }],
  settings: [{ component: CitySetting, order: 5 }],
} satisfies Plugin
