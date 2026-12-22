import type { Plugin } from '../lib/plugin'
import CitySetting from './CitySetting.svelte'
import { CLOSING } from './saved'

export default {
  pages: [{ route: 'ekadashi', load: () => import('./Ekadashi.svelte'), parent: 'read', quiet: ([first]) => first === 'read', needs: ([first]) => (first === 'read' ? CLOSING : []) }],
  settings: [{ component: CitySetting, order: 5 }],
} satisfies Plugin
