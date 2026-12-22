import type { Plugin } from '../lib/plugin'
import VoicePage from './VoicePage.svelte'

export default { pages: [{ route: 'voice', component: VoicePage, parent: 'read' }] } satisfies Plugin
