import type { Plugin } from '../lib/plugin'
import Ekadashi from './Ekadashi.svelte'
import { isSoon, today, upcoming } from './calendar'
import EkadashiCountdown from './EkadashiCountdown.svelte'

const day = today()
const next = upcoming(day)[0]

export default {
  pages: [{ route: 'ekadashi', component: Ekadashi, nav: { label: 'Ekadashi', order: 40 } }],
  // First on the page when it is today or tomorrow.
  today: [{ component: EkadashiCountdown, order: next && isSoon(next, day) ? -10 : 20 }],
} satisfies Plugin
