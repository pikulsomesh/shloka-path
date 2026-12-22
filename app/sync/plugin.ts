import type { Plugin } from '../lib/plugin'
import { syncEnabled } from './config'
import Sync from './Sync.svelte'
import { syncing } from './sync.svelte'

syncing.start()

export default { settings: syncEnabled ? [{ component: Sync, order: 70 }] : [] } satisfies Plugin
