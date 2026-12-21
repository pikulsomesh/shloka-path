import type { Plugin } from '../lib/plugin'
import Ekadashi from './Ekadashi.svelte'
import EkadashiCountdown from './EkadashiCountdown.svelte'

export default {
  pages: [{ route: 'ekadashi', component: Ekadashi, nav: { label: 'Ekadashi', order: 40 } }],
  today: [{ component: EkadashiCountdown, order: 20 }],
} satisfies Plugin
