import type { Panel, Plugin } from './plugin'

const found = import.meta.glob<Plugin>(['../*/plugin.ts', '!./plugin.ts'], { eager: true, import: 'default' })
const plugins = Object.values(found)
const sorted = (panels: Panel[]) => panels.sort((a, b) => a.order - b.order)

export const pluginPages = plugins.flatMap((plugin) => plugin.pages ?? [])
export const todayPanels = sorted(plugins.flatMap((plugin) => plugin.today ?? []))
export const settingsPanels = sorted(plugins.flatMap((plugin) => plugin.settings ?? []))
