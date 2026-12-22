import type { Plugin } from '../lib/plugin'
import OfflinePanel from './OfflinePanel.svelte'

export default { settings: [{ component: OfflinePanel, part: 'sound', order: 95 }] } satisfies Plugin
