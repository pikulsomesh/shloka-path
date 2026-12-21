import type { Plugin } from '../lib/plugin'
import Ekadashi from './Ekadashi.svelte'
import { isSoon, today, upcoming } from './calendar'
import EkadashiCountdown from './EkadashiCountdown.svelte'

const day = today()
const next = upcoming(day)[0]

export default {
  pages: [{ route: 'ekadashi', component: Ekadashi, nav: { label: 'Ekadashi', order: 50, icon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z' }, quiet: ([first]) => first === 'read' }],
  // First on the page when it is today or tomorrow.
  today: [{ component: EkadashiCountdown, order: next && isSoon(next, day) ? -10 : 20 }],
} satisfies Plugin
