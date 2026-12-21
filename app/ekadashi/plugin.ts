import type { Plugin } from '../lib/plugin'
import Ekadashi from './Ekadashi.svelte'
import EkadashiCountdown from './EkadashiCountdown.svelte'

export default {
  pages: [{ route: 'ekadashi', component: Ekadashi, nav: { label: 'Ekadashi', order: 50, icon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z' }, quiet: ([first]) => first === 'read' }],
  today: [{ component: EkadashiCountdown, order: 20 }],
} satisfies Plugin
