import type { Link, Panel, Plugin } from './plugin'

const found = import.meta.glob<Plugin>(['../*/plugin.ts', '!./plugin.ts'], { eager: true, import: 'default' })
const plugins = Object.values(found)
export const orderOf = ({ order }: Pick<Panel, 'order'>) => (typeof order === 'function' ? order() : order)

/** Lowest first. Call it while drawing, because an order can change with the day. */
export const inOrder = <T extends Pick<Panel, 'order'>>(panels: T[]): T[] => panels.toSorted((a, b) => orderOf(a) - orderOf(b))

export const pluginPages = plugins.flatMap((plugin) => plugin.pages ?? [])
export const todayPanels = plugins.flatMap((plugin) => plugin.today ?? [])
export const settingsPanels = plugins.flatMap((plugin) => plugin.settings ?? [])
export const bars = plugins.flatMap((plugin) => plugin.bar ?? [])
export const displayPanels = inOrder(plugins.flatMap((plugin) => plugin.display ?? []))
export const versePanels = inOrder(plugins.flatMap((plugin) => plugin.verse ?? []))
export const textPanels = inOrder(plugins.flatMap((plugin) => plugin.text ?? []))
export const namePanels = inOrder(plugins.flatMap((plugin) => plugin.name ?? []))

const links = inOrder(plugins.flatMap((plugin) => plugin.links ?? []))
export const linksOn = (page: Link['on']): Link[] => links.filter(({ on }) => on === page)
