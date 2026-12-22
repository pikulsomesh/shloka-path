import type { Plugin } from '../lib/plugin'
import DevicePanel from './DevicePanel.svelte'

export default {
  pages: [{ route: 'devices', load: () => import('./DevicePage.svelte'), parent: 'settings' }],
  settings: [{ component: DevicePanel, order: 60 }],
} satisfies Plugin
