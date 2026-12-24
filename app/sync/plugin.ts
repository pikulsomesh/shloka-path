import type { Plugin } from '../lib/plugin'
import { syncing } from './sync.svelte'

syncing.start()

// Signing in, and all about the account, is in AccountButton.svelte, at the top of every page.
export default {} satisfies Plugin
