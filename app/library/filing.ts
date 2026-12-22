import type { Kind } from '../../content/types'

/** The kinds a reader can choose between, in the order they are listed. A kind without books is not shown. */
// labels
export const kinds = {
  names: 'Thousand names and name lists',
  stotrams: 'Stotrams',
  suktams: 'Suktams',
  upanishads: 'Upanishads',
  gita: 'Gītā',
  puranas: 'Purāṇas',
  epics: 'Rāmāyaṇa and Mahābhārata',
  songs: 'Songs',
  prayers: 'Daily prayers',
} as const
export type LibraryKind = keyof typeof kinds

// labels
export const deities = {
  vishnu: 'Viṣṇu, Kṛṣṇa and Rāma',
  shiva: 'Śiva',
  devi: 'The Goddess',
  ganesha: 'Gaṇeśa',
  hanuman: 'Hanumān',
  karttikeya: 'Kārttikeya (Murugan)',
  surya: 'The Sun and the planets',
} as const
export type Deity = keyof typeof deities

/** One entry of content/library.json, under "text/<id>", "book/<id>" or "book/<id>/<division>". */
export interface Filing {
  kind: LibraryKind
  deity?: Deity
  /** One line on what it is. A long book says it in its own book.json. */
  about?: string
  /** For a long book: whether its verses have meanings in English. */
  meanings?: 'all' | 'some'
  /** True for the few that suit somebody who has just arrived, in the order of the file. */
  first?: true
}

/** Where a text stands until it has its own line in content/library.json. */
export const kindOf: Record<Kind, LibraryKind> = {
  names: 'names',
  scripture: 'puranas',
  venkatesha: 'stotrams',
  hymns: 'stotrams',
  prayers: 'prayers',
}
