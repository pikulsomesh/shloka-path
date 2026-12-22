import type { Component } from 'svelte'
import type { Name, Verse } from '../../content/types'
import type { Text } from './text'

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
  /** Choices in the "Aa" panel and in Settings. They take no props. */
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
