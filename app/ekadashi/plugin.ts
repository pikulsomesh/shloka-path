import type { Plugin } from '../lib/plugin'
import { breaksOn, today } from './calendar'
import Ekadashi from './Ekadashi.svelte'
import EkadashiCountdown from './EkadashiCountdown.svelte'

export default {
  pages: [{ route: 'ekadashi', component: Ekadashi, nav: { label: 'Ekadashi', order: 50, icon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z' }, quiet: ([first]) => first === 'read' }],
  // The time to break a fast comes first on the day itself.
  today: [{ component: EkadashiCountdown, order: () => (breaksOn(today()).length > 0 ? -10 : 20) }],
} satisfies Plugin
