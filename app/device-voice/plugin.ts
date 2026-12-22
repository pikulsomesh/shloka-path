import type { Plugin } from '../lib/plugin'
import { goOn } from './offer'
import ProMode from './ProMode.svelte'
import VoicePanel from './VoicePanel.svelte'

goOn()

export default {
  settings: [{ component: ProMode, part: 'sound', order: 89 }, { component: VoicePanel, part: 'sound', order: 90 }],
} satisfies Plugin
