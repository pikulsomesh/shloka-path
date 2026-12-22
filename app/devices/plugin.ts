import type { Plugin } from '../lib/plugin'
import DevicePage from './DevicePage.svelte'
import DevicePanel from './DevicePanel.svelte'

export default {
  pages: [{ route: 'devices', component: DevicePage, parent: 'settings' }],
  settings: [{ component: DevicePanel, order: 60 }],
} satisfies Plugin
