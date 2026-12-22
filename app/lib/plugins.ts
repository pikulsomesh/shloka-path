import type { Link, Panel, Plugin } from './plugin'

const found = import.meta.glob<Plugin>(['../*/plugin.ts', '!./plugin.ts'], { eager: true, import: 'default' })
const plugins = Object.values(found)
export const orderOf = ({ order }: Pick<Panel, 'order'>) => (typeof order === 'function' ? order() : order)

/** Lowest first. Call it while drawing, because an order can change with the day. */
export const inOrder = <T extends Pick<Panel, 'order'>>(panels: T[]): T[] => panels.toSorted((a, b) => orderOf(a) - orderOf(b))

export const pluginPages = plugins.flatMap((plugin) => plugin.pages ?? [])

const here = new Map(pluginPages.flatMap(({ route, component }) => (component ? [[route, component] as const] : [])))
/** The page at a route, once fetchPage has brought it. */
export const pageAt = (route: string) => here.get(route)
/** Nothing to wait for when the page is here already, or when no feature has it. */
export function fetchPage(route: string): Promise<unknown> | undefined {
  const load = here.has(route) ? undefined : pluginPages.find((page) => page.route === route)?.load
  return load?.().then((page) => here.set(route, page.default))
}

const idle = () => new Promise<unknown>((done) => ('requestIdleCallback' in window ? requestIdleCallback(done) : setTimeout(done, 200)))
/** Fetches every page while nothing else is going on, one after another, so that going there takes no time. */
export async function fetchPages(): Promise<void> {
  for (const { route } of pluginPages) {
    await idle()
    await fetchPage(route)
  }
}
export const todayPanels = plugins.flatMap((plugin) => plugin.today ?? [])
export const settingsPanels = plugins.flatMap((plugin) => plugin.settings ?? [])
export const bars = plugins.flatMap((plugin) => plugin.bar ?? [])
export const displayPanels = inOrder(plugins.flatMap((plugin) => plugin.display ?? []))
export const versePanels = inOrder(plugins.flatMap((plugin) => plugin.verse ?? []))
export const textPanels = inOrder(plugins.flatMap((plugin) => plugin.text ?? []))
export const namePanels = inOrder(plugins.flatMap((plugin) => plugin.name ?? []))

const links = inOrder(plugins.flatMap((plugin) => plugin.links ?? []))
export const linksOn = (page: Link['on']): Link[] => links.filter(({ on }) => on === page)
