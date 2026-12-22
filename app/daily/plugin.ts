import type { Plugin } from '../lib/plugin'
import NameOfDay from './NameOfDay.svelte'

export default { today: [{ component: NameOfDay, order: 40 }] } satisfies Plugin
