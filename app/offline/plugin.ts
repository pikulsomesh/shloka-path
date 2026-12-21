import type { Plugin } from '../lib/plugin'
import OfflinePanel from './OfflinePanel.svelte'

export default { settings: [{ component: OfflinePanel, order: 80 }] } satisfies Plugin
