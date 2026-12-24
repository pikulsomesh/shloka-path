import './came-from' // Has to watch the addresses before the reading, which is fetched, is opened.
import type { Plugin } from '../lib/plugin'
import CitySetting from './CitySetting.svelte'
import { CLOSING } from './saved'

export default {
  pages: [{ route: 'ekadashi', load: () => import('./Ekadashi.svelte'), parent: 'read', quiet: ([first]) => first === 'read', needs: ([first]) => (first === 'read' ? CLOSING : []) }],
  settings: [{ component: CitySetting, part: 'device', order: 5 }],
} satisfies Plugin
