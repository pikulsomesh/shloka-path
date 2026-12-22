import type { Component } from 'svelte'
import type { Name, Verse } from '../../content/types'
import type { Text } from './text'

/**
 * How a feature joins the app. Put this in app/<feature>/plugin.ts:
 *
 *   export default { pages: [{ route: 'listen', load: () => import('./Listen.svelte'), nav: { label: 'Listen', order: 30 } }] } satisfies Plugin
 *
 * Nothing else has to change. Lower orders come first: Home 10, Read 20, Listen 30, Practise 40,
 * and nothing more. The menu is full, so link a new page from Settings or from the page it belongs to.
 */
export interface Plugin {
  pages?: PluginPage[]
  /** Blocks on Home, the page at #/today. They take no props. */
  today?: Panel[]
  /** Blocks on the Settings page. They take no props. */
  settings?: SettingsPanel[]
  /** A small bar above the menu, such as what is playing. It takes no props and shows nothing when it has nothing to say. */
  bar?: Bar
  /** Choices in the panel of a reading page and in Settings, under "More choices". They take no props. */
  display?: Panel[]
  /** Something in every verse on Read. The page holds more than a hundred verses, so draw little until it is tapped. */
  verse?: VersePanel[]
  /** One line under the title of a text on Read. Draw nothing for a text you have nothing on. */
  text?: TextPanel[]
  /** Something for one of the thousand names, where a tapped word is explained and on the name's own page. */
  name?: NamePanel[]
  /** Lines under "More to read", "More to practise" and "More for Ekadashi". */
  links?: Link[]
}

export interface VersePanel {
  /** `page` is true on the verse's own page, where there is room for more than in Read. */
  component: Component<{ verse: Verse; page?: boolean }>
  /** At the right of the title row, or under the text. */
  place: 'title' | 'below'
  order: number
}

export interface TextPanel {
  component: Component<{ text: Text }>
  order: number
}

export interface NamePanel {
  component: Component<{ name: Name }>
  order: number
}

export interface Link {
  on: 'read' | 'practise' | 'ekadashi'
  label: string
  /** One short line on what it is. Read and Practise have no room for it, so the label must be clear alone. */
  about: string
  href: string
  order: number
}

type PageComponent = Component<{ rest: string[] }>

export interface PluginPage {
  /** The page opens at #/<route>. */
  route: string
  /** Fetches the page when somebody goes there: () => import('./Listen.svelte'). It gets what follows the route:
      #/listen/vsn-names-7 gives rest = ["vsn-names-7"]. */
  load?: () => Promise<{ default: PageComponent }>
  /** The page itself, for one that has to come with the app. Every visitor then downloads it before the first page is drawn. */
  component?: PageComponent
  /** Leave out for pages that are opened from elsewhere. */
  nav?: { label: string; order: number; /** Lines of a 24 by 24 drawing. */ icon: string }
  /** For a page without a menu entry: the page whose entry lights up instead. */
  parent?: string
  /** The ids of texts whose words must be here before the page is drawn, besides the text that its address names. */
  needs?: (rest: string[]) => string[]
  /** Hides the app name and the menu, for pages such as the full reading. The page needs its own way out. */
  quiet?: (rest: string[]) => boolean
}

export interface Panel {
  component: Component
  /** Lowest first. A function can move a block, such as to the top of Home on a certain day. */
  order: number | (() => number)
}

/** The parts of Settings, besides the choices about reading, which come first. */
export type SettingsPart = 'sound' | 'device' | 'data'

export interface SettingsPanel extends Panel {
  part: SettingsPart
}

export interface Bar {
  component: Component
  /** Pages that show the same thing already. */
  hideOn: string[]
}
