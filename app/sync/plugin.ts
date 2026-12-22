import type { Plugin } from '../lib/plugin'
import { syncEnabled } from './config'
import SyncPanel from './SyncPanel.svelte'
import { syncing } from './sync.svelte'

syncing.start()

export default { settings: syncEnabled ? [{ component: SyncPanel, order: 70 }] : [] } satisfies Plugin
