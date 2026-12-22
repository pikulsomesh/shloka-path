import type { Plugin } from '../lib/plugin'

export default { pages: [{ route: 'voice', load: () => import('./VoicePage.svelte'), parent: 'read' }] } satisfies Plugin
