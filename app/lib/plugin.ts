import type { Component } from 'svelte'

/**
 * How a feature joins the app. Put this in app/<feature>/plugin.ts:
 *
 *   export default { pages: [{ route: 'listen', component: Listen, nav: { label: 'Listen', order: 30 } }] } satisfies Plugin
 *
 * Nothing else has to change. Lower orders come first. Today is 10, Read is 20 and Settings is 90.
 */
export interface Plugin {
  pages?: PluginPage[]
  /** Blocks on the Today screen. They take no props. */
  today?: Panel[]
  /** Blocks on the Settings page. They take no props. */
  settings?: Panel[]
}

export interface PluginPage {
  /** The page opens at #/<route>. */
  route: string
  /** Gets what follows the route: #/listen/vsn-names-7 gives rest = ["vsn-names-7"]. */
  component: Component<{ rest: string[] }>
  /** Leave out for pages that are opened from elsewhere. */
  nav?: { label: string; order: number }
}

export interface Panel {
  component: Component
  order: number
}
