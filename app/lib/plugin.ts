import type { Component } from 'svelte'

/**
 * How a feature joins the app. Put this in app/<feature>/plugin.ts:
 *
 *   export default { pages: [{ route: 'listen', component: Listen, nav: { label: 'Listen', order: 30 } }] } satisfies Plugin
 *
 * Nothing else has to change. Lower orders come first: Today 10, Read 20, Listen 30, Practise 40,
 * Ekadashi 50. The menu is full at five, so link a new page from Settings or from the page it belongs to.
 */
export interface Plugin {
  pages?: PluginPage[]
  /** Blocks on the Today screen. They take no props. */
  today?: Panel[]
  /** Blocks on the Settings page. They take no props. */
  settings?: Panel[]
  /** A small bar above the menu, such as what is playing. It takes no props and shows nothing when it has nothing to say. */
  bar?: Bar
}

export interface PluginPage {
  /** The page opens at #/<route>. */
  route: string
  /** Gets what follows the route: #/listen/vsn-names-7 gives rest = ["vsn-names-7"]. */
  component: Component<{ rest: string[] }>
  /** Leave out for pages that are opened from elsewhere. */
  nav?: { label: string; order: number; /** Lines of a 24 by 24 drawing. */ icon: string }
  /** For a page without a menu entry: the page whose entry lights up instead. */
  parent?: string
  /** Hides the app name and the menu, for pages such as the full reading. The page needs its own way out. */
  quiet?: (rest: string[]) => boolean
}

export interface Panel {
  component: Component
  /** Lowest first. A function can move a block, such as Ekadashi to the top of Today on the day itself. */
  order: number | (() => number)
}

export interface Bar {
  component: Component
  /** Pages that show the same thing already. */
  hideOn: string[]
}
